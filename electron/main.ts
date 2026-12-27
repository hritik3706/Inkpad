import { app, BrowserWindow, ipcMain, clipboard, dialog, globalShortcut, nativeImage, session } from 'electron'
import { join } from 'path'
import * as fs from 'fs'
import { StorageService } from './storage'
import { openSnipOverlay } from './capture'

let mainWindow: BrowserWindow | null = null
let storage: StorageService

// Enforce single instance lock
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
}

function resolveAppIcon(): string | undefined {
  const candidates = [
    join(__dirname, '../../build/icon.png'),
    join(process.resourcesPath || '', 'build/icon.png')
  ]
  return candidates.find((p) => fs.existsSync(p))
}

function createWindow(): void {
  const iconPath = resolveAppIcon()
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 900,
    minHeight: 600,
    show: false,
    frame: false, // Custom title bar
    titleBarStyle: 'hidden',
    titleBarOverlay: false,
    backgroundColor: '#ffffff',
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: fs.existsSync(join(__dirname, '../preload/index.mjs'))
        ? join(__dirname, '../preload/index.mjs')
        : join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // Block all outgoing network requests (strictly offline)
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url
    if (
      url.startsWith('file:') ||
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith('devtools:') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('ws://localhost:')
    ) {
      callback({ cancel: false })
    } else {
      console.warn('Blocked network request:', url)
      callback({ cancel: true })
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  // Load dev server or production build
  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Register screen snip & screen annotate global shortcuts
  try {
    globalShortcut.register('CommandOrControl+Shift+S', async () => {
      if (mainWindow) {
        mainWindow.webContents.send('snip:trigger')
      }
    })

    globalShortcut.register('CommandOrControl+Shift+A', async () => {
      if (mainWindow) {
        mainWindow.webContents.send('overlay:trigger')
      }
    })
  } catch (err) {
    console.error('Failed to register global shortcuts', err)
  }
}

app.whenReady().then(() => {
  storage = new StorageService()

  // Window control IPC
  ipcMain.handle('window:minimize', () => mainWindow?.minimize())
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow?.maximize()
    }
  })
  ipcMain.handle('window:close', () => mainWindow?.close())
  ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false)

  // Storage IPC
  ipcMain.handle('storage:saveNote', (_, note) => storage.saveNote(note))
  ipcMain.handle('storage:loadNote', (_, id) => storage.loadNote(id))
  ipcMain.handle('storage:listNotes', () => storage.listNotes())
  ipcMain.handle('storage:deleteNote', (_, id, permanent) => storage.deleteNote(id, permanent))
  ipcMain.handle('storage:restoreNote', (_, id) => storage.restoreNote(id))
  ipcMain.handle('storage:saveAsset', (_, noteId, dataUrl, ext) => storage.saveAsset(noteId, dataUrl, ext))
  ipcMain.handle('storage:checkCrashRecovery', () => storage.checkCrashRecovery())
  ipcMain.handle('storage:clearCrashLock', () => storage.clearCrashLock())
  ipcMain.handle('storage:loadSettings', () => storage.loadSettings())
  ipcMain.handle('storage:saveSettings', (_, settings) => storage.saveSettings(settings))
  ipcMain.handle('storage:getBaseDir', () => storage.getBaseDir())

  // Clipboard IPC
  ipcMain.handle('clipboard:writeImage', (_, dataUrl: string) => {
    try {
      const img = nativeImage.createFromDataURL(dataUrl)
      clipboard.writeImage(img)
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('clipboard:readImage', () => {
    try {
      const img = clipboard.readImage()
      if (!img.isEmpty()) {
        return img.toDataURL()
      }
      return null
    } catch {
      return null
    }
  })

  // Screen capture
  ipcMain.handle('snip:captureFull', async () => {
    if (!mainWindow) return null
    return await openSnipOverlay(mainWindow)
  })

  // File dialogs & export
  ipcMain.handle('dialog:saveFile', async (_, { defaultName, data, filters }) => {
    if (!mainWindow) return { canceled: true }
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName,
      filters: filters || [{ name: 'All Files', extensions: ['*'] }]
    })

    if (!result.canceled && result.filePath) {
      if (typeof data === 'string' && data.startsWith('data:')) {
        const base64Data = data.replace(/^data:[^;]+;base64,/, '')
        fs.writeFileSync(result.filePath, Buffer.from(base64Data, 'base64'))
      } else if (typeof data === 'string') {
        fs.writeFileSync(result.filePath, data, 'utf-8')
      } else {
        fs.writeFileSync(result.filePath, Buffer.from(data))
      }
      return { canceled: false, filePath: result.filePath }
    }
    return { canceled: true }
  })

  ipcMain.handle('dialog:openFile', async (_, { filters }) => {
    if (!mainWindow) return null
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: filters || []
    })

    if (!result.canceled && result.filePaths.length > 0) {
      const filePath = result.filePaths[0]
      const buffer = fs.readFileSync(filePath)
      return {
        path: filePath,
        name: filePath.split(/[/\\]/).pop() || 'file',
        data: buffer.toString('base64')
      }
    }
    return null
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  storage?.clearCrashLock()
})

app.on('window-all-closed', () => {
  storage?.clearCrashLock()
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
