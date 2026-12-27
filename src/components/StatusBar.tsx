import React from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  Sliders,
  Lock,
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
    <footer
      aria-label="Application Status Bar"
      className="h-7 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between px-3 text-[11px] text-slate-700 dark:text-slate-300 select-none z-30 transition-colors"
    >
      {/* Left: Status message & Click-lock indicator */}
      <div className="flex items-center gap-3">
        {clickLockEnabled && (
          <div
            className={`flex items-center gap-1 font-semibold px-2 py-0.5 rounded text-[10px] ${
              isClickLockDrawing
                ? 'bg-amber-500 text-white animate-pulse'
                : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700'
            }`}
          >
            <Lock size={10} strokeWidth={1.75} />
            <span>{isClickLockDrawing ? 'DRAWING (CLICK TO FINISH)' : 'CLICK-LOCK READY'}</span>
          </div>
        )}

        <div className="flex items-center gap-1.5 truncate max-w-sm">
          <CheckCircle2 size={12} strokeWidth={1.75} className="text-emerald-500 shrink-0" />
          <span className="truncate font-medium">{statusMessage || 'Saved locally'}</span>
        </div>
      </div>

      {/* Center: Tool info & Page navigation */}
      <div className="flex items-center gap-4">
        <span className="capitalize font-semibold text-slate-800 dark:text-slate-200">
          {mode === 'type' ? 'Type Mode' : mode === 'select' ? 'Select Mode' : `Draw: ${drawTool}`}
        </span>

        {mode === 'draw' && (
          <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400" title="Stabilization level">
            <Sliders size={11} strokeWidth={1.75} />
            <span>Smooth: {stabilization}%</span>
          </div>
        )}

        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActivePageIndex(Math.max(0, activePageIndex - 1))}
            disabled={activePageIndex === 0}
            aria-label="Previous Page"
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors focus-ring"
          >
            <ChevronLeft size={13} strokeWidth={1.75} />
          </button>
          <button
            onClick={() => {
              setRightPanelTab('pdf')
              setRightPanelOpen(true)
            }}
            aria-label={`Current Page: ${activePageIndex + 1} of ${totalPages}. Click to view pages.`}
            className="cursor-pointer font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 px-1 py-0.5 rounded focus-ring"
          >
            Page {activePageIndex + 1} of {totalPages}
          </button>
          <button
            onClick={() => setActivePageIndex(Math.min(totalPages - 1, activePageIndex + 1))}
            disabled={activePageIndex === totalPages - 1}
            aria-label="Next Page"
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors focus-ring"
          >
            <ChevronRight size={13} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Right: Zoom controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => setZoom(zoom / 1.2)}
          aria-label="Zoom Out (Ctrl+-)"
          title="Zoom Out (Ctrl+-)"
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors focus-ring"
        >
          <ZoomOut size={13} strokeWidth={1.75} />
        </button>

        <button
          onClick={resetZoom}
          aria-label={`Current Zoom: ${Math.round(zoom * 100)}%. Click to reset to 100%.`}
          title="Reset Zoom 100% (Ctrl+1)"
          className="cursor-pointer font-mono font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 w-11 text-center py-0.5 rounded focus-ring"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          onClick={() => setZoom(zoom * 1.2)}
          aria-label="Zoom In (Ctrl++)"
          title="Zoom In (Ctrl++)"
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors focus-ring"
        >
          <ZoomIn size={13} strokeWidth={1.75} />
        </button>

        <button
          onClick={fitToPage}
          aria-label="Fit to Page (Ctrl+0)"
          title="Fit to Page (Ctrl+0)"
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors focus-ring"
        >
          <Maximize2 size={13} strokeWidth={1.75} />
        </button>
      </div>
    </footer>
  )
}
