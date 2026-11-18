import { create } from 'zustand'
import {
  AppSettings,
  DrawTool,
  Note,
  Notebook,
  Page,
  PageObject,
  PenPreset,
  Stroke,
  ToolMode
} from '../model/types'
import { createDefaultNote, createDefaultPage } from '../model/schema'
import { HistoryStack, Command } from './history'
import { storageService } from '../services/storage'

export interface AppState {
  // Navigation & tabs
  notes: any[];
  activeNoteId: string | null;
  activeNote: Note | null;
  openTabs: string[];
  activePageIndex: number;
  notebooks: Notebook[];
  selectedNotebookId: string | null;
  selectedTag: string | null;
  sidebarOpen: boolean;
  rightPanelOpen: boolean;
  rightPanelTab: 'properties' | 'annotations' | 'pdf';
  searchQuery: string;
  isTrashView: boolean;

  // Tool states
  mode: ToolMode;
  drawTool: DrawTool;
  color: string;
  brushSize: number;
  opacity: number;
  stabilization: number; // 0..100
  clickLockEnabled: boolean;
  isClickLockDrawing: boolean;
  shapeSnapping: boolean;

  // Presets (1-9)
  presets: PenPreset[];
  activePresetIndex: number | null;

  // Selection
  selectedObjectIds: string[];

  // Viewport
  zoom: number;
  panX: number;
  panY: number;

  // App settings & dialogs
  settings: AppSettings;
  settingsOpen: boolean;
  shortcutsOpen: boolean;
  onboardingOpen: boolean;
  snipActive: boolean;
  snipImage: string | null;

  // Premium features
  zoomWindowOpen: boolean;
  zoomWindowTarget: { x: number; y: number };
  replayActive: boolean;
  presentationActive: boolean;
  commandPaletteOpen: boolean;
  screenAnnotateOpen: boolean;
  smartActionBar: { open: boolean; x: number; y: number; objectId?: string; alternatives?: string[] } | null;
  radialMenu: { open: boolean; x: number; y: number } | null;
  rulerOpen: boolean;

  // Status message
  statusMessage: string;

  // History per note
  history: HistoryStack;

  // Actions
  init: () => Promise<void>;
  setMode: (mode: ToolMode) => void;
  setDrawTool: (tool: DrawTool) => void;
  setColor: (color: string) => void;
  setBrushSize: (size: number) => void;
  setOpacity: (opacity: number) => void;
  setStabilization: (stab: number) => void;
  toggleClickLock: () => void;
  setIsClickLockDrawing: (drawing: boolean) => void;
  setShapeSnapping: (enabled: boolean) => void;
  applyPreset: (index: number) => void;
  updatePreset: (index: number, preset: Partial<PenPreset>) => void;
  setZoomWindowOpen: (open: boolean) => void;
  setZoomWindowTarget: (x: number, y: number) => void;
  setReplayActive: (active: boolean) => void;
  setPresentationActive: (active: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setScreenAnnotateOpen: (open: boolean) => void;
  setSmartActionBar: (bar: any) => void;
  setRadialMenu: (menu: any) => void;
  setRulerOpen: (open: boolean) => void;

  // Note management
  loadNotesList: () => Promise<void>;
  createNote: (mode?: 'document' | 'canvas', title?: string) => Promise<Note>;
  openNote: (id: string) => Promise<void>;
  closeTab: (id: string) => void;
  saveActiveNote: () => Promise<void>;
  updateActiveNoteTitle: (title: string) => void;
  togglePinNote: (id: string) => Promise<void>;
  deleteNote: (id: string, permanent?: boolean) => Promise<void>;
  restoreNote: (id: string) => Promise<void>;
  addTagToActiveNote: (tag: string) => void;
  removeTagFromActiveNote: (tag: string) => void;
  setNotebookForActiveNote: (notebookId: string | null) => void;

  // Page management
  addPage: () => void;
  deletePage: (index: number) => void;
  setActivePageIndex: (index: number) => void;
  updatePageBackground: (pageIndex: number, bg: any) => void;

  // Object management
  addObject: (obj: PageObject) => void;
  updateObject: (id: string, updates: Partial<PageObject>) => void;
  deleteSelectedObjects: () => void;
  reorderObject: (id: string, direction: 'forward' | 'backward' | 'front' | 'back') => void;
  selectObjects: (ids: string[]) => void;
  clearSelection: () => void;

  // Viewport
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetZoom: () => void;
  fitToPage: () => void;

  // UI toggles
  setSidebarOpen: (open: boolean) => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightPanelTab: (tab: 'properties' | 'annotations' | 'pdf') => void;
  setSearchQuery: (query: string) => void;
  setIsTrashView: (isTrash: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  setOnboardingOpen: (open: boolean) => void;
  setSnipActive: (active: boolean, image?: string | null) => void;
  setStatusMessage: (msg: string) => void;

  // History commands
  executeCommand: (command: Command) => void;
  undo: () => void;
  redo: () => void;
}

const DEFAULT_PRESETS: PenPreset[] = [
  { id: '1', name: 'Black Pen', tool: 'pen', color: '#0f172a', width: 2.5, opacity: 1, smoothing: 40 },
  { id: '2', name: 'Blue Pen', tool: 'pen', color: '#2563eb', width: 2.5, opacity: 1, smoothing: 40 },
  { id: '3', name: 'Red Pen', tool: 'pen', color: '#dc2626', width: 2.5, opacity: 1, smoothing: 40 },
  { id: '4', name: 'Green Pen', tool: 'pen', color: '#16a34a', width: 2.5, opacity: 1, smoothing: 40 },
  { id: '5', name: 'Fountain Pen', tool: 'fountain', color: '#0f172a', width: 3.5, opacity: 1, smoothing: 50 },
  { id: '6', name: 'Yellow Highlighter', tool: 'highlighter', color: '#facc15', width: 18, opacity: 0.45, smoothing: 30 },
  { id: '7', name: 'Green Highlighter', tool: 'highlighter', color: '#4ade80', width: 18, opacity: 0.45, smoothing: 30 },
  { id: '8', name: 'Pink Highlighter', tool: 'highlighter', color: '#f472b6', width: 18, opacity: 0.45, smoothing: 30 },
  { id: '9', name: 'Cyan Highlighter', tool: 'highlighter', color: '#38bdf8', width: 18, opacity: 0.45, smoothing: 30 }
]

export const useAppStore = create<AppState>((set, get) => {
  const history = new HistoryStack(500)

  return {
    notes: [],
    activeNoteId: null,
    activeNote: null,
    openTabs: [],
    activePageIndex: 0,
    notebooks: [],
    selectedNotebookId: null,
    selectedTag: null,
    sidebarOpen: true,
    rightPanelOpen: false,
    rightPanelTab: 'properties',
    searchQuery: '',
    isTrashView: false,

    mode: 'draw',
    drawTool: 'pen',
    color: '#0f172a',
    brushSize: 3,
    opacity: 1,
    stabilization: 40,
    clickLockEnabled: false,
    isClickLockDrawing: false,
    shapeSnapping: true,

    presets: DEFAULT_PRESETS,
    activePresetIndex: 0,

    selectedObjectIds: [],

    zoom: 1,
    panX: 0,
    panY: 0,

    settings: {} as AppSettings,
    settingsOpen: false,
    shortcutsOpen: false,
    onboardingOpen: false,
    snipActive: false,
    snipImage: null,
    zoomWindowOpen: false,
    zoomWindowTarget: { x: 100, y: 100 },
    replayActive: false,
    presentationActive: false,
    commandPaletteOpen: false,
    screenAnnotateOpen: false,
    smartActionBar: null,
    radialMenu: null,
    rulerOpen: false,
    statusMessage: 'Ready',

    history,

    init: async () => {
      const settings = await storageService.loadSettings()
      const notebooks = storageService.getNotebooks()
      const notes = await storageService.listNotes()

      set({
        settings,
        notebooks,
        notes,
        stabilization: settings.stabilization ?? 40,
        shapeSnapping: settings.shapeSnapping ?? true,
        clickLockEnabled: settings.clickLock ?? false,
        onboardingOpen: !settings.onboardingCompleted
      })

      // Load active or first note
      const nonDeleted = notes.filter(n => !n.deletedAt)
      if (nonDeleted.length > 0) {
        await get().openNote(nonDeleted[0].id)
      } else {
        await get().createNote('document', 'Welcome to InkPad')
      }
    },

    setMode: (mode) => set({ mode, statusMessage: `Mode: ${mode.toUpperCase()}` }),
    setDrawTool: (drawTool) => set({ drawTool, mode: 'draw', statusMessage: `Tool: ${drawTool}` }),
    setColor: (color) => set({ color }),
    setBrushSize: (brushSize) => set({ brushSize }),
    setOpacity: (opacity) => set({ opacity }),
    setStabilization: (stabilization) => set({ stabilization }),
    toggleClickLock: () => {
      const next = !get().clickLockEnabled
      set({
        clickLockEnabled: next,
        isClickLockDrawing: false,
        statusMessage: next ? 'Click-lock ENABLED: Click to start, click to finish' : 'Click-lock DISABLED'
      })
    },
    setIsClickLockDrawing: (isClickLockDrawing) => {
      set({
        isClickLockDrawing,
        statusMessage: isClickLockDrawing ? 'Drawing: click again or press Enter to finish (Esc to cancel)' : 'Ready'
      })
    },
    setShapeSnapping: (shapeSnapping) => set({ shapeSnapping }),

    applyPreset: (index) => {
      const preset = get().presets[index]
      if (preset) {
        set({
          activePresetIndex: index,
          drawTool: preset.tool,
          color: preset.color,
          brushSize: preset.width,
          opacity: preset.opacity,
          stabilization: preset.smoothing,
          statusMessage: `Preset ${index + 1}: ${preset.name}`
        })
      }
    },

    updatePreset: (index, updates) => {
      const presets = [...get().presets]
      if (presets[index]) {
        presets[index] = { ...presets[index], ...updates }
        set({ presets })
      }
    },

    setZoomWindowOpen: (zoomWindowOpen) => set({ zoomWindowOpen }),
    setZoomWindowTarget: (x, y) => set({ zoomWindowTarget: { x, y } }),
    setReplayActive: (replayActive) => set({ replayActive }),
    setPresentationActive: (presentationActive) => set({ presentationActive }),
    setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
    setScreenAnnotateOpen: (screenAnnotateOpen) => set({ screenAnnotateOpen }),
    setSmartActionBar: (smartActionBar) => set({ smartActionBar }),
    setRadialMenu: (radialMenu) => set({ radialMenu }),
    setRulerOpen: (rulerOpen) => set({ rulerOpen }),

    loadNotesList: async () => {
      const notes = await storageService.listNotes()
      set({ notes })
    },

    createNote: async (mode = 'document', title = 'Untitled Note') => {
      const newNote = createDefaultNote(title, mode)
      await storageService.saveNote(newNote)
      await get().loadNotesList()
      await get().openNote(newNote.id)
      return newNote
    },

    openNote: async (id: string) => {
      // Save current note before switching
      if (get().activeNote) {
        await get().saveActiveNote()
      }

      const note = await storageService.loadNote(id)
      if (note) {
        const openTabs = get().openTabs.includes(id) ? get().openTabs : [...get().openTabs, id]
        get().history.clear()
        set({
          activeNoteId: id,
          activeNote: note,
          openTabs,
          activePageIndex: 0,
          selectedObjectIds: [],
          statusMessage: `Opened: ${note.title}`
        })
      }
    },

    closeTab: (id: string) => {
      const { openTabs, activeNoteId } = get()
      const newTabs = openTabs.filter(t => t !== id)
      if (activeNoteId === id) {
        const nextId = newTabs[newTabs.length - 1] || null
        if (nextId) {
          get().openNote(nextId)
        } else {
          set({ activeNoteId: null, activeNote: null, openTabs: [] })
        }
      } else {
        set({ openTabs: newTabs })
      }
    },

    saveActiveNote: async () => {
      const { activeNote } = get()
      if (activeNote) {
        await storageService.saveNote(activeNote)
        await get().loadNotesList()
      }
    },

    updateActiveNoteTitle: (title: string) => {
      const { activeNote } = get()
      if (activeNote) {
        const updated = { ...activeNote, title }
        set({ activeNote: updated })
      }
    },

    togglePinNote: async (id: string) => {
      const note = await storageService.loadNote(id)
      if (note) {
        note.pinned = !note.pinned
        await storageService.saveNote(note)
        if (get().activeNoteId === id) {
          set({ activeNote: note })
        }
        await get().loadNotesList()
      }
    },

    deleteNote: async (id: string, permanent = false) => {
      await storageService.deleteNote(id, permanent)
      if (get().activeNoteId === id) {
        get().closeTab(id)
      }
      await get().loadNotesList()
    },

    restoreNote: async (id: string) => {
      await storageService.restoreNote(id)
      await get().loadNotesList()
    },

    addTagToActiveNote: (tag: string) => {
      const { activeNote } = get()
      if (activeNote && !activeNote.tags.includes(tag)) {
        const updated = { ...activeNote, tags: [...activeNote.tags, tag] }
        set({ activeNote: updated })
        storageService.saveNote(updated)
      }
    },

    removeTagFromActiveNote: (tag: string) => {
      const { activeNote } = get()
      if (activeNote) {
        const updated = { ...activeNote, tags: activeNote.tags.filter(t => t !== tag) }
        set({ activeNote: updated })
        storageService.saveNote(updated)
      }
    },

    setNotebookForActiveNote: (notebookId: string | null) => {
      const { activeNote } = get()
      if (activeNote) {
        const updated = { ...activeNote, notebookId }
        set({ activeNote: updated })
        storageService.saveNote(updated)
      }
    },

    addPage: () => {
      const { activeNote } = get()
      if (!activeNote) return
      const newPage = createDefaultPage()
      const updated = {
        ...activeNote,
        pages: [...activeNote.pages, newPage]
      }
      set({ activeNote: updated, activePageIndex: updated.pages.length - 1 })
      storageService.saveNote(updated)
    },

    deletePage: (index: number) => {
      const { activeNote, activePageIndex } = get()
      if (!activeNote || activeNote.pages.length <= 1) return
      const pages = activeNote.pages.filter((_, idx) => idx !== index)
      const newIndex = Math.min(activePageIndex, pages.length - 1)
      const updated = { ...activeNote, pages }
      set({ activeNote: updated, activePageIndex: newIndex })
      storageService.saveNote(updated)
    },

    setActivePageIndex: (activePageIndex) => set({ activePageIndex, selectedObjectIds: [] }),

    updatePageBackground: (pageIndex, background) => {
      const { activeNote } = get()
      if (!activeNote || !activeNote.pages[pageIndex]) return
      const pages = [...activeNote.pages]
      pages[pageIndex] = { ...pages[pageIndex], background }
      const updated = { ...activeNote, pages }
      set({ activeNote: updated })
      storageService.saveNote(updated)
    },

    addObject: (obj: PageObject) => {
      const { activeNote, activePageIndex, executeCommand } = get()
      if (!activeNote) return

      const page = activeNote.pages[activePageIndex]
      if (!page) return

      const command: Command = {
        description: `Add ${obj.kind}`,
        apply: () => {
          const currentNote = get().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: [...curPage.objects, obj]
          }
          set({ activeNote: { ...currentNote, pages } })
        },
        revert: () => {
          const currentNote = get().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: curPage.objects.filter(o => o.id !== obj.id)
          }
          set({ activeNote: { ...currentNote, pages } })
        }
      }

      executeCommand(command)
    },

    updateObject: (id: string, updates: Partial<PageObject>) => {
      const { activeNote, activePageIndex, executeCommand } = get()
      if (!activeNote) return
      const page = activeNote.pages[activePageIndex]
      const oldObj = page?.objects.find(o => o.id === id)
      if (!oldObj) return

      const command: Command = {
        description: `Update object ${id}`,
        apply: () => {
          const currentNote = get().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: curPage.objects.map(o => (o.id === id ? ({ ...o, ...updates } as PageObject) : o))
          }
          set({ activeNote: { ...currentNote, pages } })
        },
        revert: () => {
          const currentNote = get().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: curPage.objects.map(o => (o.id === id ? oldObj : o))
          }
          set({ activeNote: { ...currentNote, pages } })
        }
      }

      executeCommand(command)
    },

    deleteSelectedObjects: () => {
      const { activeNote, activePageIndex, selectedObjectIds, executeCommand } = get()
      if (!activeNote || selectedObjectIds.length === 0) return

      const page = activeNote.pages[activePageIndex]
      const toDelete = page.objects.filter(o => selectedObjectIds.includes(o.id))

      const command: Command = {
        description: `Delete ${selectedObjectIds.length} objects`,
        apply: () => {
          const currentNote = get().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: curPage.objects.filter(o => !selectedObjectIds.includes(o.id))
          }
          set({ activeNote: { ...currentNote, pages }, selectedObjectIds: [] })
        },
        revert: () => {
          const currentNote = get().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: [...curPage.objects, ...toDelete]
          }
          set({ activeNote: { ...currentNote, pages }, selectedObjectIds })
        }
      }

      executeCommand(command)
    },

    reorderObject: (id, direction) => {
      const { activeNote, activePageIndex } = get()
      if (!activeNote) return
      const pages = [...activeNote.pages]
      const page = pages[activePageIndex]
      const index = page.objects.findIndex(o => o.id === id)
      if (index === -1) return

      const objs = [...page.objects]
      const [item] = objs.splice(index, 1)

      if (direction === 'forward' && index < objs.length) {
        objs.splice(index + 1, 0, item)
      } else if (direction === 'backward' && index > 0) {
        objs.splice(index - 1, 0, item)
      } else if (direction === 'front') {
        objs.push(item)
      } else if (direction === 'back') {
        objs.unshift(item)
      } else {
        objs.splice(index, 0, item)
      }

      pages[activePageIndex] = { ...page, objects: objs }
      set({ activeNote: { ...activeNote, pages } })
    },

    selectObjects: (selectedObjectIds) => set({ selectedObjectIds }),
    clearSelection: () => set({ selectedObjectIds: [] }),

    setZoom: (zoom) => set({ zoom: Math.min(8, Math.max(0.1, zoom)) }),
    setPan: (panX, panY) => set({ panX, panY }),
    resetZoom: () => set({ zoom: 1, panX: 0, panY: 0 }),
    fitToPage: () => set({ zoom: 0.85, panX: 0, panY: 0 }),

    setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    setRightPanelOpen: (rightPanelOpen) => set({ rightPanelOpen }),
    setRightPanelTab: (rightPanelTab) => set({ rightPanelTab, rightPanelOpen: true }),
    setSearchQuery: (searchQuery) => set({ searchQuery }),
    setIsTrashView: (isTrashView) => set({ isTrashView }),
    setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
    setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
    setOnboardingOpen: (onboardingOpen) => set({ onboardingOpen }),
    setSnipActive: (snipActive, snipImage = null) => set({ snipActive, snipImage }),
    setStatusMessage: (statusMessage) => set({ statusMessage }),

    executeCommand: (command) => {
      get().history.execute(command)
    },

    undo: () => {
      get().history.undo()
    },

    redo: () => {
      get().history.redo()
    }
  }
})
