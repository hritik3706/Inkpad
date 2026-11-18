import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  FileText,
  Plus,
  X,
  Minus,
  Square,
  Copy,
  PenTool,
  Settings,
  HelpCircle,
  Camera
} from 'lucide-react'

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
    setOnboardingOpen,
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
    <div className="h-10 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between select-none z-40 px-2 drag-region">
      {/* Left: App Logo & Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-drag">
        <div className="flex items-center gap-1.5 px-2 font-bold text-sm tracking-wide text-blue-600 dark:text-blue-400">
          <PenTool size={18} />
          <span>InkPad</span>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1 max-w-xl overflow-x-auto">
          {openTabs.map((tabId) => {
            const noteItem = notes.find(n => n.id === tabId)
            const isActive = tabId === activeNoteId
            const tabTitle = noteItem?.title || (isActive ? activeNote?.title : 'Note')

            return (
              <div
                key={tabId}
                onClick={() => openNote(tabId)}
                className={`group flex items-center gap-2 px-3 py-1 text-xs rounded-t-md border-t border-x cursor-pointer transition-colors max-w-xs truncate ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 font-medium'
                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800/50'
                }`}
              >
                <FileText size={13} />
                <span className="truncate max-w-[120px]">{tabTitle}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    closeTab(tabId)
                  }}
                  className="p-0.5 rounded-full hover:bg-slate-300 dark:hover:bg-slate-700 opacity-0 group-hover:opacity-100"
                >
                  <X size={12} />
                </button>
              </div>
            )
          })}

          <button
            onClick={() => createNote('document')}
            className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
            title="New Note (Ctrl+N)"
          >
            <Plus size={15} />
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
            className="px-2 py-0.5 text-xs font-semibold rounded border border-blue-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-center outline-none"
          />
        ) : (
          <span
            onDoubleClick={handleStartEditing}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer truncate max-w-sm"
            title="Double click to rename"
          >
            {activeNote?.title || 'InkPad'}
          </span>
        )}
      </div>

      {/* Right: Screen Snip, Settings, Help & Window Controls */}
      <div className="flex items-center gap-1 no-drag">
        <button
          onClick={handleTriggerSnip}
          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Screen Snip (Ctrl+Shift+S)"
        >
          <Camera size={15} />
        </button>
        <button
          onClick={() => setShortcutsOpen(true)}
          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Shortcuts Cheat Sheet (Ctrl+/)"
        >
          <HelpCircle size={15} />
        </button>
        <button
          onClick={() => setSettingsOpen(true)}
          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Settings"
        >
          <Settings size={15} />
        </button>

        <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1" />

        {/* Window controls */}
        <button
          onClick={() => handleWindowAction('minimize')}
          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Minimize"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={() => handleWindowAction('maximize')}
          className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Maximize"
        >
          <Square size={13} />
        </button>
        <button
          onClick={() => handleWindowAction('close')}
          className="p-1.5 rounded hover:bg-red-500 hover:text-white text-slate-600 dark:text-slate-400 transition-colors"
          title="Close"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
