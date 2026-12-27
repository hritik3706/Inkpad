import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  FileText,
  Plus,
  X,
  Minus,
  Square,
  PenTool,
  Settings,
  HelpCircle,
  Camera,
  Pencil
} from 'lucide-react'
import { BrandLogo } from './BrandLogo'

export const TitleBar: React.FC = () => {
  const {
    activeNote,
    notes,
    openTabs,
    activeNoteId,
    openNote,
    closeTab,
    createNote,
    updateActiveNoteTitle,
    setSettingsOpen,
    setShortcutsOpen,
    setSnipActive
  } = useAppStore()

  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState('')

  const handleStartEditing = () => {
    setTitleValue(activeNote?.title || '')
    setIsEditingTitle(true)
  }

  const handleFinishEditing = () => {
    setIsEditingTitle(false)
    if (titleValue.trim() && activeNote) {
      updateActiveNoteTitle(titleValue.trim())
    }
  }

  const handleWindowAction = (action: 'minimize' | 'maximize' | 'close') => {
    if (typeof window !== 'undefined' && window.inkpad) {
      window.inkpad.window[action]()
    }
  }

  const handleTriggerSnip = async () => {
    if (typeof window !== 'undefined' && window.inkpad) {
      try {
        const fullScreenData = await window.inkpad.snip.captureFull()
        if (fullScreenData) {
          setSnipActive(true, fullScreenData)
        }
      } catch (err) {
        console.error('Snip error', err)
      }
    }
  }

  return (
    <header className="h-10 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between select-none z-40 px-2 drag-region transition-colors">
      {/* Left: App Logo & Note Tab Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-drag">
        <div className="flex items-center gap-2 px-2 font-bold text-sm tracking-tight text-slate-900 dark:text-slate-100">
          <BrandLogo size={20} />
          <span className="bg-gradient-to-r from-indigo-600 to-sky-500 dark:from-indigo-400 dark:to-sky-400 bg-clip-text text-transparent">
            InkPad
          </span>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1 max-w-xl overflow-x-auto" role="tablist">
          {openTabs.map((tabId) => {
            const noteItem = notes.find((n) => n.id === tabId)
            const isActive = tabId === activeNoteId
            const tabTitle = noteItem?.title || (isActive ? activeNote?.title : 'Note')

            return (
              <div
                key={tabId}
                role="tab"
                aria-selected={isActive}
                tabIndex={0}
                onClick={() => openNote(tabId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openNote(tabId)
                  }
                }}
                className={`group flex items-center gap-2 px-3 py-1 text-xs rounded-t-md border-t border-x cursor-pointer transition-colors max-w-xs truncate focus-ring ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-blue-600 dark:text-sky-400 font-semibold shadow-xs'
                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800/60'
                }`}
              >
                {noteItem?.mode === 'canvas' ? (
                  <PenTool size={13} strokeWidth={1.75} className="shrink-0 text-sky-500 dark:text-sky-400" />
                ) : (
                  <FileText size={13} strokeWidth={1.75} className="shrink-0" />
                )}
                <span className="truncate max-w-[120px]">{tabTitle}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    closeTab(tabId)
                  }}
                  aria-label={`Close tab ${tabTitle}`}
                  className="p-0.5 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700 opacity-60 group-hover:opacity-100 transition-opacity focus-ring"
                >
                  <X size={12} strokeWidth={1.75} />
                </button>
              </div>
            )
          })}

          <button
            onClick={() => createNote('canvas')}
            aria-label="New Note (Ctrl+N)"
            title="New Note (Ctrl+N)"
            className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors focus-ring"
          >
            <Plus size={15} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Center: Editable Title */}
      <div className="flex items-center justify-center flex-1 px-4 no-drag">
        {isEditingTitle ? (
          <input
            type="text"
            value={titleValue}
            onChange={(e) => setTitleValue(e.target.value)}
            onBlur={handleFinishEditing}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleFinishEditing()
              if (e.key === 'Escape') setIsEditingTitle(false)
            }}
            autoFocus
            aria-label="Edit Note Title"
            className="px-2.5 py-0.5 text-xs font-semibold rounded-md border border-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-center outline-none focus-ring shadow-xs"
          />
        ) : (
          <button
            onClick={handleStartEditing}
            aria-label={`Note Title: ${activeNote?.title || 'InkPad'}. Click to rename.`}
            title="Click to rename note"
            className="group flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors focus-ring"
          >
            <span className="truncate max-w-sm">{activeNote?.title || 'InkPad'}</span>
            <Pencil size={11} strokeWidth={1.75} className="opacity-0 group-hover:opacity-70 transition-opacity" />
          </button>
        )}
      </div>

      {/* Right: Screen Snip, Shortcuts, Settings & Window Controls */}
      <div className="flex items-center gap-1 no-drag">
        <button
          onClick={handleTriggerSnip}
          aria-label="Screen Snip (Ctrl+Shift+S)"
          title="Screen Snip (Ctrl+Shift+S)"
          className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors focus-ring"
        >
          <Camera size={15} strokeWidth={1.75} />
        </button>
        <button
          onClick={() => setShortcutsOpen(true)}
          aria-label="Shortcuts Cheat Sheet (Ctrl+/)"
          title="Shortcuts Cheat Sheet (Ctrl+/)"
          className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors focus-ring"
        >
          <HelpCircle size={15} strokeWidth={1.75} />
        </button>
        <button
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
          title="Settings"
          className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors focus-ring"
        >
          <Settings size={15} strokeWidth={1.75} />
        </button>

        <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />

        {/* Window controls */}
        <button
          onClick={() => handleWindowAction('minimize')}
          aria-label="Minimize Window"
          title="Minimize"
          className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors focus-ring"
        >
          <Minus size={14} strokeWidth={1.75} />
        </button>
        <button
          onClick={() => handleWindowAction('maximize')}
          aria-label="Maximize Window"
          title="Maximize"
          className="p-1.5 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-colors focus-ring"
        >
          <Square size={12} strokeWidth={1.75} />
        </button>
        <button
          onClick={() => handleWindowAction('close')}
          aria-label="Close Window"
          title="Close"
          className="p-1.5 rounded-md hover:bg-rose-500 hover:text-white text-slate-600 dark:text-slate-400 transition-colors focus-ring"
        >
          <X size={14} strokeWidth={1.75} />
        </button>
      </div>
    </header>
  )
}
