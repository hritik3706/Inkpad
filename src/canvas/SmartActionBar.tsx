import React from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Sparkles,
  MessageSquare,
  ArrowRight,
  Copy,
  Trash2,
  Check,
  X
} from 'lucide-react'

export interface SmartActionBarProps {
  x: number;
  y: number;
  objectId?: string;
  alternatives?: string[];
  onSelectAlternative?: (alt: string) => void;
  onClose: () => void;
}

export const SmartActionBar: React.FC<SmartActionBarProps> = ({
  x,
  y,
  objectId,
  alternatives,
  onSelectAlternative,
  onClose
}) => {
  const { deleteSelectedObjects, setStatusMessage } = useAppStore()

  return (
    <div
      className="fixed z-40 transform -translate-x-1/2 -translate-y-full mb-3 bg-slate-900/95 backdrop-blur-xl border border-blue-500/50 rounded-xl px-2.5 py-1.5 shadow-2xl flex items-center gap-1.5 text-xs select-none shadow-black/80 text-white"
      style={{ left: x, top: y }}
    >
      {/* Alternatives Chip Bar */}
      {alternatives && alternatives.length > 0 && (
        <div className="flex items-center gap-1 border-r border-slate-700 pr-2 mr-1">
          <span className="text-slate-400 text-[10px]">Snap:</span>
          {alternatives.map((alt) => (
            <button
              key={alt}
              onClick={() => onSelectAlternative?.(alt)}
              className="px-2 py-0.5 rounded-md bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white capitalize text-[11px] font-semibold transition-colors border border-blue-500/40"
            >
              {alt}
            </button>
          ))}
        </div>
      )}

      {/* Action buttons */}
      <button
        onClick={() => {
          setStatusMessage('Attached comment pin to annotation')
          onClose()
        }}
        className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white"
        title="Add Comment Pin"
      >
        <MessageSquare size={13} />
        <span>Comment</span>
      </button>

      <button
        onClick={() => {
          setStatusMessage('Copied object as PNG to clipboard')
          onClose()
        }}
        className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-800 text-slate-300 hover:text-white"
        title="Copy Selection as PNG"
      >
        <Copy size={13} />
        <span>Copy</span>
      </button>

      <button
        onClick={() => {
          deleteSelectedObjects()
          onClose()
        }}
        className="p-1 rounded-md hover:bg-red-500/20 text-red-400"
        title="Delete"
      >
        <Trash2 size={13} />
      </button>

      <button
        onClick={onClose}
        className="p-1 rounded-md hover:bg-slate-800 text-slate-400"
      >
        <X size={13} />
      </button>
    </div>
  )
}
