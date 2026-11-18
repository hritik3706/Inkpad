import React from 'react'
import { useAppStore } from '../store/useAppStore'
import { X } from 'lucide-react'

const SHORTCUTS = [
  { action: 'New Note', shortcut: 'Ctrl + N' },
  { action: 'New Tab / Close Tab', shortcut: 'Ctrl + T / Ctrl + W' },
  { action: 'Quick Switcher / Search', shortcut: 'Ctrl + P / Ctrl + F' },
  { action: 'Save Now', shortcut: 'Ctrl + S' },
  { action: 'Undo / Redo', shortcut: 'Ctrl + Z / Ctrl + Y' },
  { action: 'Type / Draw / Select / Pan Mode', shortcut: 'T / D / V / H' },
  { action: 'Ballpoint Pen / Highlighter / Eraser', shortcut: 'P / M / E' },
  { action: 'Rectangle / Ellipse / Arrow / Line', shortcut: 'R / O / A / I' },
  { action: 'Toggle Trackpad Click-Lock Mode', shortcut: 'L' },
  { action: 'Decrease / Increase Brush Size', shortcut: '[ / ]' },
  { action: 'Quick Pen Presets', shortcut: '1 to 9' },
  { action: 'Constrain Line / Square (Shift)', shortcut: 'Hold Shift' },
  { action: 'Temporary Eraser (Ctrl)', shortcut: 'Hold Ctrl' },
  { action: 'Temporary Pan (Space)', shortcut: 'Hold Space' },
  { action: 'Zoom In / Out', shortcut: 'Ctrl + Plus / Ctrl + Minus' },
  { action: 'Fit Page / 100% Zoom', shortcut: 'Ctrl + 0 / Ctrl + 1' },
  { action: 'Screen Snip Tool', shortcut: 'Ctrl + Shift + S' },
  { action: 'Copy Region as PNG', shortcut: 'Ctrl + Shift + C' },
  { action: 'Toggle Sidebar', shortcut: 'Ctrl + B' },
  { action: 'Shortcuts Cheat Sheet', shortcut: 'Ctrl + /' }
]

export const ShortcutsDialog: React.FC = () => {
  const { shortcutsOpen, setShortcutsOpen } = useAppStore()

  if (!shortcutsOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-xs text-slate-700 dark:text-slate-300">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-bold text-sm">
          <span>Keyboard & Trackpad Shortcuts</span>
          <button
            onClick={() => setShortcutsOpen(false)}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 max-h-96 overflow-y-auto flex flex-col gap-2">
          {SHORTCUTS.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="font-medium">{s.action}</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] text-slate-800 dark:text-slate-200 shadow-xs">
                {s.shortcut}
              </kbd>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
          <button
            onClick={() => setShortcutsOpen(false)}
            className="px-4 py-1.5 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
