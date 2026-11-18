import { Note, AppSettings, Notebook } from '../model/types'
import { createDefaultNote, CURRENT_SCHEMA_VERSION, migrateNote } from '../model/schema'

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  invertDarkPage: false,
  stabilization: 40,
  shapeSnapping: true,
  shapeSnapDelay: 600,
  pressureSimulation: true,
  clickLock: false,
  cursorStyle: 'brush-circle',
  twoFingerScroll: 'pan',
  pinchGesture: 'zoom',
  threeFingerSwipe: 'undo-redo',
  autosaveInterval: 3000,
  defaultNotebookId: null,
  snipHotkey: 'Ctrl+Shift+S',
  snipDelay: 0,
  copyResolution: 2,
  fontFamily: 'Inter, sans-serif',
  fontSize: 16,
  onboardingCompleted: false
}

export class ClientStorage {
  private memoryNotes = new Map<string, Note>()
  private memorySettings: AppSettings = { ...DEFAULT_SETTINGS }
  private memoryNotebooks: Notebook[] = [
    { id: 'nb-general', name: 'General', createdAt: new Date().toISOString() },
    { id: 'nb-work', name: 'Work', createdAt: new Date().toISOString() },
    { id: 'nb-ideas', name: 'Ideas', createdAt: new Date().toISOString() }
  ]

  async isElectron(): Promise<boolean> {
    return typeof window !== 'undefined' && !!window.inkpad
  }

  async loadSettings(): Promise<AppSettings> {
    if (await this.isElectron()) {
      try {
        const s = await window.inkpad.storage.loadSettings()
        if (s) return { ...DEFAULT_SETTINGS, ...s }
      } catch (e) {
        console.error('Error loading settings from electron', e)
      }
    }
    const local = localStorage.getItem('inkpad_settings')
    if (local) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(local) }
      } catch {}
    }
    return this.memorySettings
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    this.memorySettings = settings
    localStorage.setItem('inkpad_settings', JSON.stringify(settings))
    if (await this.isElectron()) {
      try {
        await window.inkpad.storage.saveSettings(settings)
      } catch (e) {
        console.error('Error saving settings to electron', e)
      }
    }
  }

  async listNotes(): Promise<any[]> {
    if (await this.isElectron()) {
      try {
        return await window.inkpad.storage.listNotes()
      } catch (e) {
        console.error('Error listing notes from electron', e)
      }
    }
    // Fallback to localStorage / memory
    const keys = Object.keys(localStorage).filter(k => k.startsWith('inkpad_note_'))
    const list: any[] = []
    for (const k of keys) {
      try {
        const note = JSON.parse(localStorage.getItem(k)!)
        list.push({
          id: note.id,
          title: note.title,
          notebookId: note.notebookId,
          tags: note.tags || [],
          pinned: !!note.pinned,
          mode: note.mode,
          createdAt: note.createdAt,
          updatedAt: note.updatedAt,
          deletedAt: note.deletedAt,
          pageCount: note.pages?.length || 1
        })
      } catch {}
    }
    return list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }

  async loadNote(id: string): Promise<Note | null> {
    if (await this.isElectron()) {
      try {
        const raw = await window.inkpad.storage.loadNote(id)
        if (raw) return migrateNote(raw)
      } catch (e) {
        console.error('Error loading note from electron', e)
      }
    }
    const local = localStorage.getItem(`inkpad_note_${id}`)
    if (local) {
      try {
        return migrateNote(JSON.parse(local))
      } catch {}
    }
    return this.memoryNotes.get(id) || null
  }

  async saveNote(note: Note): Promise<boolean> {
    note.updatedAt = new Date().toISOString()
    this.memoryNotes.set(note.id, note)
    localStorage.setItem(`inkpad_note_${note.id}`, JSON.stringify(note))

    if (await this.isElectron()) {
      try {
        const res = await window.inkpad.storage.saveNote(note)
        return res.success
      } catch (e) {
        console.error('Error saving note to electron', e)
        return false
      }
    }
    return true
  }

  async deleteNote(id: string, permanent: boolean = false): Promise<boolean> {
    if (permanent) {
      this.memoryNotes.delete(id)
      localStorage.removeItem(`inkpad_note_${id}`)
    } else {
      const note = await this.loadNote(id)
      if (note) {
        note.deletedAt = new Date().toISOString()
        await this.saveNote(note)
        return true
      }
    }

    if (await this.isElectron()) {
      return await window.inkpad.storage.deleteNote(id, permanent)
    }
    return true
  }

  async restoreNote(id: string): Promise<boolean> {
    const note = await this.loadNote(id)
    if (note && note.deletedAt) {
      note.deletedAt = null
      await this.saveNote(note)
      if (await this.isElectron()) {
        await window.inkpad.storage.restoreNote(id)
      }
      return true
    }
    return false
  }

  async saveAsset(noteId: string, dataUrl: string, ext: string = 'png'): Promise<{ assetId: string; filePath?: string }> {
    if (await this.isElectron()) {
      return await window.inkpad.storage.saveAsset(noteId, dataUrl, ext)
    }
    const assetId = `asset_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    return { assetId }
  }

  async checkCrashRecovery(): Promise<boolean> {
    if (await this.isElectron()) {
      return await window.inkpad.storage.checkCrashRecovery()
    }
    return false
  }

  getNotebooks(): Notebook[] {
    const local = localStorage.getItem('inkpad_notebooks')
    if (local) {
      try {
        return JSON.parse(local)
      } catch {}
    }
    return this.memoryNotebooks
  }

  saveNotebooks(notebooks: Notebook[]) {
    this.memoryNotebooks = notebooks
    localStorage.setItem('inkpad_notebooks', JSON.stringify(notebooks))
  }
}

export const storageService = new ClientStorage()
