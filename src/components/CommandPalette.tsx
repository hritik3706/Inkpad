import React, { useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Search,
  Pen,
  Highlighter,
  Square,
  Lock,
  Layers,
  Sliders,
  Type,
  Maximize2,
  FileText,
  Play,
  RotateCcw,
  Camera,
  Trash2,
  X
} from 'lucide-react'

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    notes,
    openNote,
    createNote,
    setMode,
    setDrawTool,
    toggleClickLock,
    setReplayActive,
    setPresentationActive,
    setSettingsOpen,
    setShortcutsOpen,
    setSnipActive
  } = useAppStore()

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(!commandPaletteOpen)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [commandPaletteOpen, setCommandPaletteOpen])

  if (!commandPaletteOpen) return null

  const commands = [
    { label: 'Create New Document Note', icon: <FileText size={15} />, action: () => createNote('document') },
    { label: 'Create New Canvas Note', icon: <Square size={15} />, action: () => createNote('canvas') },
    { label: 'Toggle Click-Lock Mode', icon: <Lock size={15} />, action: () => toggleClickLock() },
    { label: 'Start Ink Replay', icon: <Play size={15} />, action: () => setReplayActive(true) },
    { label: 'Enter Presentation & Laser Mode', icon: <Maximize2 size={15} />, action: () => setPresentationActive(true) },
    { label: 'Screen Snip', icon: <Camera size={15} />, action: () => setSnipActive(true) },
    { label: 'Switch to Ballpoint Pen', icon: <Pen size={15} />, action: () => setDrawTool('pen') },
    { label: 'Switch to Fountain Pen', icon: <Pen size={15} />, action: () => setDrawTool('fountain') },
    { label: 'Switch to Highlighter', icon: <Highlighter size={15} />, action: () => setDrawTool('highlighter') },
    { label: 'Switch to Type Mode', icon: <Type size={15} />, action: () => setMode('type') },
    { label: 'Open Settings', icon: <Sliders size={15} />, action: () => setSettingsOpen(true) },
    { label: 'View Keyboard Shortcuts', icon: <Search size={15} />, action: () => setShortcutsOpen(true) },
    // Notes search
    ...notes.map(n => ({
      label: `Open Note: ${n.title}`,
      icon: <FileText size={15} />,
      action: () => openNote(n.id)
    }))
  ]

  const filtered = commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))

  const handleSelect = (idx: number) => {
    if (filtered[idx]) {
      filtered[idx].action()
      setCommandPaletteOpen(false)
      setQuery('')
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-start justify-center pt-24 p-4 select-none"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-xs text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
          <Search size={16} className="text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSelectedIndex(prev => Math.min(filtered.length - 1, prev + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSelectedIndex(prev => Math.max(0, prev - 1))
              } else if (e.key === 'Enter') {
                e.preventDefault()
                handleSelect(selectedIndex)
              } else if (e.key === 'Escape') {
                setCommandPaletteOpen(false)
              }
            }}
            placeholder="Type a command or search notes (Ctrl+K)..."
            autoFocus
            className="flex-1 bg-transparent border-none outline-none text-white text-sm placeholder-slate-500"
          />
          <kbd className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-400 border border-slate-700">
            Esc
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 flex flex-col gap-1">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-slate-500">No matching commands found.</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors ${
                  selectedIndex === idx
                    ? 'bg-blue-600 text-white font-medium shadow-xs'
                    : 'hover:bg-slate-800 text-slate-300'
                }`}
              >
                <span className={selectedIndex === idx ? 'text-white' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
