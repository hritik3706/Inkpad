import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Search,
  Book,
  Tag,
  Pin,
  Trash2,
  Plus,
  ChevronRight,
  ChevronDown,
  FileText,
  PenTool,
  Clock,
  RotateCcw,
  XCircle,
  FolderPlus
} from 'lucide-react'

export const Sidebar: React.FC = () => {
  const {
    sidebarOpen,
    notes,
    activeNoteId,
    openNote,
    createNote,
    togglePinNote,
    deleteNote,
    restoreNote,
    notebooks,
    selectedNotebookId,
    selectedTag,
    searchQuery,
    setSearchQuery,
    isTrashView,
    setIsTrashView
  } = useAppStore()

  const [notebooksExpanded, setNotebooksExpanded] = useState(true)
  const [tagsExpanded, setTagsExpanded] = useState(true)
  const [newNotebookInput, setNewNotebookInput] = useState('')
  const [isAddingNotebook, setIsAddingNotebook] = useState(false)

  if (!sidebarOpen) return null

  // Extract all unique tags
  const allTags = Array.from(new Set(notes.flatMap(n => n.tags || [])))

  // Filter notes
  const filteredNotes = notes.filter((note) => {
    // Trash view check
    if (isTrashView) {
      return !!note.deletedAt
    }
    if (note.deletedAt) return false

    // Search query check
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const titleMatch = note.title.toLowerCase().includes(q)
      const tagsMatch = (note.tags || []).some((t: string) => t.toLowerCase().includes(q))
      if (!titleMatch && !tagsMatch) return false
    }

    // Notebook filter
    if (selectedNotebookId && note.notebookId !== selectedNotebookId) {
      return false
    }

    // Tag filter
    if (selectedTag && !(note.tags || []).includes(selectedTag)) {
      return false
    }

    return true
  })

  const pinnedNotes = filteredNotes.filter(n => n.pinned)
  const regularNotes = filteredNotes.filter(n => !n.pinned)

  return (
    <aside className="w-64 h-full bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col select-none flex-shrink-0">
      {/* Top Search & New Note */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes (Ctrl+F)..."
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-blue-500"
          />
        </div>

        <button
          onClick={() => createNote('document')}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-md shadow-xs transition-colors"
        >
          <Plus size={15} />
          <span>New Note</span>
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-2 py-3 flex flex-col gap-4 text-xs">
        {/* Notebooks Section */}
        <div>
          <div
            onClick={() => setNotebooksExpanded(!notebooksExpanded)}
            className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold px-2 py-1 cursor-pointer hover:text-slate-900 dark:hover:text-slate-100"
          >
            <div className="flex items-center gap-1">
              {notebooksExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <Book size={14} />
              <span>Notebooks</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setIsAddingNotebook(true)
              }}
              className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
              title="Add Notebook"
            >
              <FolderPlus size={13} />
            </button>
          </div>

          {notebooksExpanded && (
            <div className="mt-1 flex flex-col gap-0.5 pl-4">
              <button
                onClick={() => {
                  useAppStore.setState({ selectedNotebookId: null, isTrashView: false })
                }}
                className={`w-full text-left px-2 py-1 rounded text-xs truncate transition-colors ${
                  !selectedNotebookId && !isTrashView
                    ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                All Notes
              </button>

              {notebooks.map((nb) => (
                <button
                  key={nb.id}
                  onClick={() => {
                    useAppStore.setState({ selectedNotebookId: nb.id, isTrashView: false })
                  }}
                  className={`w-full text-left px-2 py-1 rounded text-xs truncate transition-colors ${
                    selectedNotebookId === nb.id
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {nb.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tags Section */}
        {allTags.length > 0 && (
          <div>
            <div
              onClick={() => setTagsExpanded(!tagsExpanded)}
              className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold px-2 py-1 cursor-pointer hover:text-slate-700 dark:hover:text-slate-200"
            >
              {tagsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <Tag size={14} />
              <span>Tags</span>
            </div>

            {tagsExpanded && (
              <div className="mt-1 flex flex-wrap gap-1 pl-4">
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => {
                      const nextTag = selectedTag === tag ? null : tag
                      useAppStore.setState({ selectedTag: nextTag })
                    }}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                      selectedTag === tag
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pinned Notes */}
        {!isTrashView && pinnedNotes.length > 0 && (
          <div>
            <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold px-2 py-1">
              <Pin size={14} />
              <span>Pinned</span>
            </div>
            <div className="mt-1 flex flex-col gap-0.5">
              {pinnedNotes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => openNote(note.id)}
                  className={`group flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer transition-colors ${
                    activeNoteId === note.id
                      ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium'
                      : 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {note.mode === 'canvas' ? (
                      <PenTool size={14} strokeWidth={1.75} className="text-sky-500 flex-shrink-0" />
                    ) : (
                      <FileText size={14} strokeWidth={1.75} className="text-slate-400 flex-shrink-0" />
                    )}
                    <span className="truncate">{note.title || 'Untitled Note'}</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      togglePinNote(note.id)
                    }}
                    className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-amber-500"
                    title="Unpin"
                  >
                    <Pin size={12} strokeWidth={1.75} className="fill-amber-500" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes List */}
        <div className="flex-1">
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-semibold px-2 py-1">
            <Clock size={14} strokeWidth={1.75} />
            <span>{isTrashView ? 'Trash' : 'Notes'}</span>
          </div>

          <div className="mt-1 flex flex-col gap-0.5">
            {regularNotes.length === 0 && (
              <div className="text-slate-400 text-xs px-3 py-2 italic">
                {isTrashView ? 'Trash is empty' : 'No notes found'}
              </div>
            )}

            {regularNotes.map((note) => (
              <div
                key={note.id}
                onClick={() => openNote(note.id)}
                className={`group flex items-center justify-between px-2.5 py-1.5 rounded cursor-pointer transition-colors ${
                  activeNoteId === note.id && !isTrashView
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium'
                    : 'hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {note.mode === 'canvas' ? (
                    <PenTool size={14} strokeWidth={1.75} className="text-sky-500 flex-shrink-0" />
                  ) : (
                    <FileText size={14} strokeWidth={1.75} className="text-slate-400 flex-shrink-0" />
                  )}
                  <span className="truncate">{note.title || 'Untitled Note'}</span>
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                  {isTrashView ? (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          restoreNote(note.id)
                        }}
                        className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-green-600"
                        title="Restore Note"
                      >
                        <RotateCcw size={12} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteNote(note.id, true)
                        }}
                        className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-red-600"
                        title="Permanently Delete"
                      >
                        <XCircle size={12} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          togglePinNote(note.id)
                        }}
                        className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-400 hover:text-amber-500"
                        title="Pin Note"
                      >
                        <Pin size={12} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteNote(note.id)
                        }}
                        className="p-1 rounded hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-400 hover:text-red-500"
                        title="Move to Trash"
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Trash & Storage Info */}
      <div className="p-2 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setIsTrashView(!isTrashView)}
          className={`w-full flex items-center gap-2 px-3 py-1.5 rounded text-xs transition-colors ${
            isTrashView
              ? 'bg-red-50 dark:bg-red-950/40 text-red-600 font-medium'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <Trash2 size={14} />
          <span>Trash</span>
        </button>
      </div>
    </aside>
  )
}
