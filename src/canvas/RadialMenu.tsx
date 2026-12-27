import React from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Pen,
  Feather,
  Highlighter,
  Eraser,
  Square,
  MousePointer,
  Type,
  Palette,
  Undo2,
  Redo2
} from 'lucide-react'

export interface RadialMenuProps {
  x: number;
  y: number;
  onClose: () => void;
}

export const RadialMenu: React.FC<RadialMenuProps> = ({ x, y, onClose }) => {
  const { setDrawTool, setMode, undo, redo, setColor } = useAppStore()

  const items = [
    { label: 'Pen', icon: <Pen size={18} strokeWidth={1.75} />, action: () => { setDrawTool('pen'); onClose() } },
    { label: 'Fountain', icon: <Feather size={18} strokeWidth={1.75} />, action: () => { setDrawTool('fountain'); onClose() } },
    { label: 'Highlighter', icon: <Highlighter size={18} strokeWidth={1.75} />, action: () => { setDrawTool('highlighter'); onClose() } },
    { label: 'Eraser', icon: <Eraser size={18} strokeWidth={1.75} />, action: () => { setDrawTool('eraser-stroke'); onClose() } },
    { label: 'Shapes', icon: <Square size={18} strokeWidth={1.75} />, action: () => { setDrawTool('shape-rect'); onClose() } },
    { label: 'Select', icon: <MousePointer size={18} strokeWidth={1.75} />, action: () => { setMode('select'); onClose() } },
    { label: 'Text', icon: <Type size={18} strokeWidth={1.75} />, action: () => { setDrawTool('textbox'); onClose() } },
    { label: 'Color', icon: <Palette size={18} strokeWidth={1.75} />, action: () => { setColor('#38bdf8'); onClose() } }
  ]

  const radius = 80
  const total = items.length

  return (
    <div
      className="fixed z-50 transform -translate-x-1/2 -translate-y-1/2 select-none"
      style={{ left: x, top: y }}
      onContextMenu={(e) => { e.preventDefault(); onClose() }}
    >
      {/* Radial Disc Container */}
      <div className="relative w-48 h-48 rounded-full bg-slate-900/95 backdrop-blur-xl border border-blue-500/50 shadow-2xl shadow-black/80 flex items-center justify-center">
        {/* Center Hub: Undo & Redo */}
        <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center gap-1 z-10 shadow-inner">
          <button
            onClick={(e) => { e.stopPropagation(); undo() }}
            className="p-1 rounded-full hover:bg-slate-700 text-slate-300"
            title="Undo"
          >
            <Undo2 size={15} strokeWidth={1.75} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); redo() }}
            className="p-1 rounded-full hover:bg-slate-700 text-slate-300"
            title="Redo"
          >
            <Redo2 size={15} strokeWidth={1.75} />
          </button>
        </div>

        {/* 8 Radial Slices */}
        {items.map((item, idx) => {
          const angle = (idx * (360 / total) - 90) * (Math.PI / 180)
          const itemX = Math.round(radius * Math.cos(angle))
          const itemY = Math.round(radius * Math.sin(angle))

          return (
            <button
              key={item.label}
              onClick={(e) => {
                e.stopPropagation()
                item.action()
              }}
              className="absolute w-10 h-10 -ml-5 -mt-5 rounded-full bg-slate-800/90 border border-slate-700 hover:bg-blue-600 hover:text-white hover:scale-125 text-slate-300 flex items-center justify-center transition-all duration-100 shadow-md"
              style={{
                left: `calc(50% + ${itemX}px)`,
                top: `calc(50% + ${itemY}px)`
              }}
              title={item.label}
            >
              {item.icon}
            </button>
          )
        })}
      </div>
    </div>
  )
}
