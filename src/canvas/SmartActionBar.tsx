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

export interface CandidateInfo {
  shapeType: string;
  confidence: number;
  reason?: string;
}

export interface SmartActionBarProps {
  x: number;
  y: number;
  objectId?: string;
  candidates?: CandidateInfo[];
  alternatives?: string[];
  onSelectCandidate?: (cand: CandidateInfo) => void;
  onSelectAlternative?: (alt: string) => void;
  onMakeSquare?: () => void;
  onKeepOriginal?: () => void;
  onReportWrong?: () => void;
  onUndo?: () => void;
  onClose: () => void;
}

export const SmartActionBar: React.FC<SmartActionBarProps> = ({
  x,
  y,
  objectId,
  candidates,
  alternatives,
  onSelectCandidate,
  onSelectAlternative,
  onMakeSquare,
  onKeepOriginal,
  onReportWrong,
  onUndo,
  onClose
}) => {
  const { deleteSelectedObjects, setStatusMessage } = useAppStore()

  return (
    <div
      className="fixed z-40 transform -translate-x-1/2 -translate-y-full mb-3 bg-slate-900/95 backdrop-blur-xl border border-blue-500/50 rounded-xl px-2.5 py-1.5 shadow-2xl flex items-center gap-1.5 text-xs select-none shadow-black/80 text-white animate-in fade-in zoom-in-95 duration-150"
      style={{ left: x, top: y }}
    >
      {/* Alternatives / Candidates Bar (on Shape Snap) */}
      {candidates && candidates.length > 0 && (
        <div className="flex items-center gap-1.5 border-r border-slate-700/80 pr-2 mr-1">
          <span className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Snap:</span>
          {candidates.map((cand) => (
            <button
              key={cand.shapeType}
              onClick={() => {
                onSelectCandidate?.(cand)
                onClose()
              }}
              className="px-2 py-0.5 rounded-md bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white capitalize text-[11px] font-semibold transition-colors border border-blue-500/40 flex items-center gap-1 focus-ring"
              title={`Convert to ${cand.shapeType} (${Math.round(cand.confidence * 100)}% match)`}
            >
              <span>{cand.shapeType}</span>
              <span className="text-[9px] opacity-75 font-mono">({Math.round(cand.confidence * 100)}%)</span>
            </button>
          ))}
          {onMakeSquare && (
            <button
              onClick={() => {
                onMakeSquare()
                onClose()
              }}
              className="px-2 py-0.5 rounded-md bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[11px] font-semibold border border-indigo-500/40 transition-colors focus-ring"
              title="Convert rectangle to equal-sided square"
            >
              Make square
            </button>
          )}
          {onKeepOriginal && (
            <button
              onClick={() => {
                onKeepOriginal()
                onClose()
              }}
              className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-[11px] font-medium border border-slate-600 transition-colors focus-ring"
              title="Keep original hand-drawn stroke"
            >
              Keep my drawing
            </button>
          )}
          {onReportWrong && (
            <button
              onClick={() => {
                onReportWrong()
                onClose()
              }}
              className="px-1.5 py-0.5 rounded-md bg-red-950/40 hover:bg-red-800/80 text-red-300 hover:text-white text-[10px] font-medium border border-red-800/40 transition-colors focus-ring"
              title="Save this stroke as a sample for recognizer testing and restore drawing"
            >
              Wrong?
            </button>
          )}
          {onUndo && (
            <button
              onClick={() => {
                onUndo()
                onClose()
              }}
              className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-[11px] font-medium border border-amber-600/50 transition-colors focus-ring"
              title="Undo shape snap (Ctrl+Z)"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {/* Legacy Alternatives Chip Bar */}
      {(!candidates || candidates.length === 0) && alternatives && alternatives.length > 0 && (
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

      {/* Action buttons (only show if not just a shape alternatives bar) */}
      {(!candidates || candidates.length === 0) && (
        <>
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
        </>
      )}

      <button
        onClick={onClose}
        className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white"
        title="Dismiss"
      >
        <X size={13} />
      </button>
    </div>
  )
}
