import { describe, it, expect } from 'vitest'
import { createDefaultNote, createDefaultPage, migrateNote, CURRENT_SCHEMA_VERSION } from '../src/model/schema'

describe('Schema & Migrations', () => {
  it('creates valid default note and page', () => {
    const note = createDefaultNote('My Test Note', 'document')
    expect(note.id).toBeDefined()
    expect(note.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(note.title).toBe('My Test Note')
    expect(note.pages.length).toBe(1)
    expect(note.pages[0].background.type).toBe('blank')
  })

  it('migrates legacy note with missing fields to current schema', () => {
    const legacy = {
      id: 'legacy-1',
      title: 'Legacy Note'
    }

    const migrated = migrateNote(legacy)
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(migrated.tags).toEqual([])
    expect(migrated.pinned).toBe(false)
    expect(migrated.pages.length).toBe(1)
  })
})
