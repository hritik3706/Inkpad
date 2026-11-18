import React from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  Sliders,
  Lock,
  Layers,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'

export const StatusBar: React.FC = () => {
  const {
    zoom,
    setZoom,
    resetZoom,
    fitToPage,
    mode,
    drawTool,
    stabilization,
    clickLockEnabled,
    isClickLockDrawing,
    statusMessage,
    activeNote,
    activePageIndex,
    setActivePageIndex,
    setRightPanelOpen,
    setRightPanelTab
  } = useAppStore()

  const totalPages = activeNote?.pages.length || 1

  return (
    <footer className="h-7 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between px-3 text-[11px] text-slate-600 dark:text-slate-400 select-none z-30">
      {/* Left: Status message & Click-lock indicator */}
      <div className="flex items-center gap-3">
        {clickLockEnabled && (
          <div
            className={`flex items-center gap-1 font-semibold px-1.5 py-0.5 rounded text-[10px] ${
              isClickLockDrawing
                ? 'bg-amber-500 text-white animate-pulse'
                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
            }`}
          >
            <Lock size={10} />
            <span>{isClickLockDrawing ? 'DRAWING (CLICK TO FINISH)' : 'CLICK-LOCK READY'}</span>
          </div>
        )}

        <div className="flex items-center gap-1.5 truncate max-w-sm">
          <CheckCircle2 size={12} className="text-emerald-500 flex-shrink-0" />
          <span className="truncate">{statusMessage || 'Saved locally'}</span>
        </div>
      </div>

      {/* Center: Tool info & Stabilization */}
      <div className="flex items-center gap-4">
        <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
          {mode === 'type' ? 'Type Mode' : mode === 'select' ? 'Select Mode' : `Draw: ${drawTool}`}
        </span>

        {mode === 'draw' && (
          <div className="flex items-center gap-1" title="Stabilization level">
            <Sliders size={11} />
            <span>Smooth: {stabilization}%</span>
          </div>
        )}

        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActivePageIndex(Math.max(0, activePageIndex - 1))}
            disabled={activePageIndex === 0}
            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronLeft size={13} />
          </button>
          <span
            onClick={() => {
              setRightPanelTab('pdf')
              setRightPanelOpen(true)
            }}
            className="cursor-pointer font-medium hover:text-blue-600"
          >
            Page {activePageIndex + 1} of {totalPages}
          </span>
          <button
            onClick={() => setActivePageIndex(Math.min(totalPages - 1, activePageIndex + 1))}
            disabled={activePageIndex === totalPages - 1}
            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
          >
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      {/* Right: Zoom controls */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setZoom(zoom / 1.2)}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
          title="Zoom Out (Ctrl+-)"
        >
          <ZoomOut size={13} />
        </button>

        <span
          onClick={resetZoom}
          className="cursor-pointer font-mono font-medium hover:text-blue-600 w-10 text-center"
          title="Reset Zoom 100% (Ctrl+1)"
        >
          {Math.round(zoom * 100)}%
        </span>

        <button
          onClick={() => setZoom(zoom * 1.2)}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
          title="Zoom In (Ctrl++)"
        >
          <ZoomIn size={13} />
        </button>

        <button
          onClick={fitToPage}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
          title="Fit to Page (Ctrl+0)"
        >
          <Maximize2 size={13} />
        </button>
      </div>
    </footer>
  )
}
