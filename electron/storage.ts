import { app } from 'electron'
import * as fs from 'fs'
import * as path from 'path'

export class StorageService {
  private baseDir: string
  private notesDir: string
  private assetsDir: string
  private backupsDir: string
  private quarantineDir: string
  private settingsFile: string
  private crashFlagFile: string

  constructor() {
    this.baseDir = path.join(app.getPath('userData'), 'InkPad')
    this.notesDir = path.join(this.baseDir, 'notes')
    this.assetsDir = path.join(this.baseDir, 'assets')
    this.backupsDir = path.join(this.baseDir, 'backups')
    this.quarantineDir = path.join(this.baseDir, 'quarantine')
    this.settingsFile = path.join(this.baseDir, 'settings.json')
    this.crashFlagFile = path.join(this.baseDir, '.running_lock')

    this.ensureDirs()
  }

  private ensureDirs() {
    [this.baseDir, this.notesDir, this.assetsDir, this.backupsDir, this.quarantineDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
      }
    })
  }

  checkCrashRecovery(): boolean {
    const crashed = fs.existsSync(this.crashFlagFile)
    // Create lock
    try {
      fs.writeFileSync(this.crashFlagFile, `${process.pid} ${new Date().toISOString()}`, 'utf-8')
    } catch {}
    return crashed
  }

  clearCrashLock() {
    try {
      if (fs.existsSync(this.crashFlagFile)) {
        fs.unlinkSync(this.crashFlagFile)
      }
    } catch {}
  }

  // Atomic write using temp file and rename
  private atomicWriteFile(filePath: string, data: string | Buffer) {
    const tempPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`
    fs.writeFileSync(tempPath, data)
    fs.renameSync(tempPath, filePath)
  }

  saveNote(note: any): { success: boolean; error?: string } {
    try {
      this.ensureDirs()
      const notePath = path.join(this.notesDir, `${note.id}.json`)
      const serialized = JSON.stringify(note, null, 2)

      // Rotate backup if note existed
      if (fs.existsSync(notePath)) {
        this.createBackup(note.id, notePath)
      }

      this.atomicWriteFile(notePath, serialized)
      return { success: true }
    } catch (err: any) {
      return { success: false, error: err.message }
    }
  }

  private createBackup(noteId: string, currentNotePath: string) {
    try {
      const noteBackupDir = path.join(this.backupsDir, noteId)
      if (!fs.existsSync(noteBackupDir)) {
        fs.mkdirSync(noteBackupDir, { recursive: true })
      }

      const backupFiles = fs.readdirSync(noteBackupDir).sort()
      // Keep max 10 backups
      while (backupFiles.length >= 10) {
        const oldest = backupFiles.shift()
        if (oldest) {
          fs.unlinkSync(path.join(noteBackupDir, oldest))
        }
      }

      const backupFilename = `backup_${Date.now()}.json`
      fs.copyFileSync(currentNotePath, path.join(noteBackupDir, backupFilename))
    } catch (e) {
      console.error('Failed to create rolling backup', e)
    }
  }

  loadNote(noteId: string): any {
    const notePath = path.join(this.notesDir, `${noteId}.json`)
    if (!fs.existsSync(notePath)) return null

    try {
      const content = fs.readFileSync(notePath, 'utf-8')
      return JSON.parse(content)
    } catch (err) {
      console.error(`Failed to parse note ${noteId}, quarantining...`, err)
      // Move to quarantine
      const quarantinePath = path.join(this.quarantineDir, `${noteId}_corrupt_${Date.now()}.json`)
      try {
        fs.renameSync(notePath, quarantinePath)
      } catch {}

      // Try restoring latest backup
      return this.restoreLatestBackup(noteId)
    }
  }

  private restoreLatestBackup(noteId: string): any {
    const noteBackupDir = path.join(this.backupsDir, noteId)
    if (!fs.existsSync(noteBackupDir)) return null

    const backups = fs.readdirSync(noteBackupDir).sort()
    if (backups.length === 0) return null

    const latest = backups[backups.length - 1]
    try {
      const content = fs.readFileSync(path.join(noteBackupDir, latest), 'utf-8')
      const note = JSON.parse(content)
      // Write restored note back
      this.saveNote(note)
      return note
    } catch {
      return null
    }
  }

  listNotes(): any[] {
    this.ensureDirs()
    const files = fs.readdirSync(this.notesDir).filter(f => f.endsWith('.json'))
    const notes: any[] = []

    for (const file of files) {
      try {
        const content = fs.readFileSync(path.join(this.notesDir, file), 'utf-8')
        const note = JSON.parse(content)
        notes.push({
          id: note.id,
          title: note.title,
          notebookId: note.notebookId,
          tags: note.tags,
          pinned: note.pinned,
          mode: note.mode,
          createdAt: note.createdAt,
          updatedAt: note.updatedAt,
          deletedAt: note.deletedAt,
          pageCount: note.pages?.length || 1
        })
      } catch (e) {
        console.error('Error reading note file', file, e)
      }
    }

    return notes.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }

  deleteNote(noteId: string, permanent: boolean = false): boolean {
    const notePath = path.join(this.notesDir, `${noteId}.json`)
    if (!fs.existsSync(notePath)) return false

    if (permanent) {
      fs.unlinkSync(notePath)
      return true
    }

    // Soft delete
    const note = this.loadNote(noteId)
    if (note) {
      note.deletedAt = new Date().toISOString()
      this.saveNote(note)
      return true
    }
    return false
  }

  restoreNote(noteId: string): boolean {
    const note = this.loadNote(noteId)
    if (note && note.deletedAt) {
      note.deletedAt = null
      this.saveNote(note)
      return true
    }
    return false
  }

  saveAsset(noteId: string, base64Data: string, ext: string = 'png'): { assetId: string; filePath: string } {
    const noteAssetsDir = path.join(this.assetsDir, noteId)
    if (!fs.existsSync(noteAssetsDir)) {
      fs.mkdirSync(noteAssetsDir, { recursive: true })
    }

    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    const filename = `${assetId}.${ext}`
    const fullPath = path.join(noteAssetsDir, filename)

    // Remove data:image/...;base64, prefix if present
    const cleanData = base64Data.replace(/^data:[^;]+;base64,/, '')
    const buffer = Buffer.from(cleanData, 'base64')

    this.atomicWriteFile(fullPath, buffer)
    return { assetId, filePath: fullPath }
  }

  loadSettings(): any {
    try {
      if (fs.existsSync(this.settingsFile)) {
        return JSON.parse(fs.readFileSync(this.settingsFile, 'utf-8'))
      }
    } catch {}
    return null
  }

  saveSettings(settings: any) {
    try {
      this.atomicWriteFile(this.settingsFile, JSON.stringify(settings, null, 2))
      return true
    } catch {
      return false
    }
  }

  getBaseDir(): string {
    return this.baseDir
  }
}
