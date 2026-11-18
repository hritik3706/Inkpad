import { Note, Page } from './types'

export const CURRENT_SCHEMA_VERSION = 1

export function createDefaultPage(id?: string): Page {
  return {
    id: id || `page-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    size: { width: 1200, height: 1600 },
    background: { type: 'blank', color: '#ffffff' },
    textDoc: null,
    objects: [],
    viewport: { x: 0, y: 0, zoom: 1 }
  }
}

export function createDefaultNote(title: string = 'Untitled Note', mode: 'document' | 'canvas' = 'document'): Note {
  const now = new Date().toISOString()
  return {
    id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    title,
    notebookId: null,
    tags: [],
    pinned: false,
    mode,
    pages: [createDefaultPage()],
    createdAt: now,
    updatedAt: now,
    deletedAt: null
  }
}

export function migrateNote(data: any): Note {
  if (!data || typeof data !== 'object') {
    return createDefaultNote()
  }

  const version = data.schemaVersion || 0

  if (version < 1) {
    data.schemaVersion = 1
    data.pinned = !!data.pinned
    data.tags = Array.isArray(data.tags) ? data.tags : []
    data.deletedAt = data.deletedAt || null
    if (!data.pages || !Array.isArray(data.pages) || data.pages.length === 0) {
      data.pages = [createDefaultPage()]
    }
  }

  return data as Note
}
