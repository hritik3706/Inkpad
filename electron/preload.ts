import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Window controls
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized')
  },

  // Storage
  storage: {
    saveNote: (note: any) => ipcRenderer.invoke('storage:saveNote', note),
    loadNote: (id: string) => ipcRenderer.invoke('storage:loadNote', id),
    listNotes: () => ipcRenderer.invoke('storage:listNotes'),
    deleteNote: (id: string, permanent?: boolean) => ipcRenderer.invoke('storage:deleteNote', id, permanent),
    restoreNote: (id: string) => ipcRenderer.invoke('storage:restoreNote', id),
    saveAsset: (noteId: string, dataUrl: string, ext?: string) =>
      ipcRenderer.invoke('storage:saveAsset', noteId, dataUrl, ext),
    checkCrashRecovery: () => ipcRenderer.invoke('storage:checkCrashRecovery'),
    clearCrashLock: () => ipcRenderer.invoke('storage:clearCrashLock'),
    loadSettings: () => ipcRenderer.invoke('storage:loadSettings'),
    saveSettings: (settings: any) => ipcRenderer.invoke('storage:saveSettings', settings),
    getBaseDir: () => ipcRenderer.invoke('storage:getBaseDir')
  },

  // Clipboard
  clipboard: {
    writeImage: (dataUrl: string) => ipcRenderer.invoke('clipboard:writeImage', dataUrl),
    readImage: () => ipcRenderer.invoke('clipboard:readImage')
  },

  // Capture
  snip: {
    captureFull: () => ipcRenderer.invoke('snip:captureFull'),
    onTrigger: (callback: () => void) => {
      const listener = () => callback()
      ipcRenderer.on('snip:trigger', listener)
      return () => ipcRenderer.removeListener('snip:trigger', listener)
    },
    onOverlayTrigger: (callback: () => void) => {
      const listener = () => callback()
      ipcRenderer.on('overlay:trigger', listener)
      return () => ipcRenderer.removeListener('overlay:trigger', listener)
    }
  },

  // Dialogs
  dialog: {
    saveFile: (options: { defaultName: string; data: string | Uint8Array; filters?: any[] }) =>
      ipcRenderer.invoke('dialog:saveFile', options),
    openFile: (options: { filters?: any[] }) =>
      ipcRenderer.invoke('dialog:openFile', options)
  }
}

contextBridge.exposeInMainWorld('inkpad', api)

export type InkpadAPI = typeof api
