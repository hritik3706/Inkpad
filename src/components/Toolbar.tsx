import React, { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Type,
  Pen,
  Feather,
  Highlighter,
  Eraser,
  Square,
  Circle,
  ArrowRight,
  Minus,
  Triangle,
  StickyNote,
  Stamp,
  Crop,
  Lock,
  Unlock,
  Undo2,
  Redo2,
  Sparkles,
  Sliders,
  Hand,
  MousePointer,
  Palette,
  ZoomIn,
  Play,
  Maximize2,
  Tv,
  Star,
  Heart,
  Cloud,
  MessageSquare,
  Pencil
} from 'lucide-react'

const COLOR_PALETTE = [
  '#0f172a', // Slate/Black
  '#38bdf8', // Luminous Cyan
  '#dc2626', // Red
  '#ea580c', // Orange
  '#f59e0b', // Amber
  '#16a34a', // Green
  '#2563eb', // Blue
  '#7c3aed', // Purple
  '#db2777', // Pink
  '#facc15', // Highlighter Yellow
  '#4ade80', // Highlighter Green
  '#ffffff'  // Pure White
]

export const Toolbar: React.FC = () => {
  const {
    mode,
    setMode,
    drawTool,
    setDrawTool,
    color,
    setColor,
    brushSize,
    setBrushSize,
    stabilization,
    setStabilization,
    clickLockEnabled,
    toggleClickLock,
    isClickLockDrawing,
    shapeSnapping,
    setShapeSnapping,
    undo,
    redo,
    zoomWindowOpen,
    setZoomWindowOpen,
    replayActive,
    setReplayActive,
    setPresentationActive,
    setScreenAnnotateOpen
  } = useAppStore()

  const [shapesMenuOpen, setShapesMenuOpen] = useState(false)
  const [brushesMenuOpen, setBrushesMenuOpen] = useState(false)
  const [colorPickerOpen, setColorPickerOpen] = useState(false)

  return (
    <div className="flex items-center justify-between px-3 py-1.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm gap-2 select-none z-30">
      {/* 1. Main Modes: Type (T), Draw (D), Select (V), Pan (H) */}
      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-lg">
        <button
          onClick={() => setMode('type')}
          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            mode === 'type'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          title="Type Mode (T)"
        >
          <Type size={14} />
          <span>Type</span>
        </button>

        <button
          onClick={() => setMode('draw')}
          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            mode === 'draw'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          title="Draw Mode (D)"
        >
          <Pen size={14} />
          <span>Draw</span>
        </button>

        <button
          onClick={() => setMode('select')}
          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            mode === 'select'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          title="Select & Transform (V)"
        >
          <MousePointer size={14} />
          <span>Select</span>
        </button>

        <button
          onClick={() => setMode('pan')}
          className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all ${
            mode === 'pan'
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          title="Pan Page (H / Space+Drag)"
        >
          <Hand size={14} />
          <span>Pan</span>
        </button>
      </div>

      {/* 2. Drawing Brushes Sub-bar */}
      <div className="flex items-center gap-1 overflow-x-auto">
        <button
          onClick={() => setDrawTool('pen')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && (drawTool === 'pen' || drawTool === 'ballpoint')
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Ballpoint Pen (P)"
        >
          <Pen size={16} />
        </button>

        <button
          onClick={() => setDrawTool('fountain')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'fountain'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Fountain Pen (Velocity Pressure)"
        >
          <Feather size={16} />
        </button>

        <button
          onClick={() => setDrawTool('pencil')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'pencil'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Graphite Pencil"
        >
          <Pencil size={16} />
        </button>

        <button
          onClick={() => setDrawTool('highlighter')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'highlighter'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Highlighter (M)"
        >
          <Highlighter size={16} />
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" />

        {/* Erasers */}
        <button
          onClick={() => setDrawTool('eraser-stroke')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'eraser-stroke'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Stroke Eraser (E)"
        >
          <Eraser size={16} />
        </button>

        <button
          onClick={() => setDrawTool('eraser-precise')}
          className={`p-1.5 rounded-md text-xs font-semibold ${
            mode === 'draw' && drawTool === 'eraser-precise'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Precise Split Eraser"
        >
          ✂️
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" />

        {/* Shapes Menu */}
        <div className="relative">
          <button
            onClick={() => setShapesMenuOpen(!shapesMenuOpen)}
            className={`p-1.5 rounded-md flex items-center gap-0.5 ${
              mode === 'draw' && drawTool.startsWith('shape-')
                ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Shapes & Connectors"
          >
            <Square size={16} />
            <span className="text-[10px]">▼</span>
          </button>

          {shapesMenuOpen && (
            <div
              className="absolute left-0 top-full mt-1 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 p-1 flex gap-1 z-50 flex-wrap w-48"
              onMouseLeave={() => setShapesMenuOpen(false)}
            >
              <button
                onClick={() => { setDrawTool('shape-line'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Line"
              >
                <Minus size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-arrow'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Arrow"
              >
                <ArrowRight size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-rect'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Rectangle"
              >
                <Square size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-ellipse'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Circle / Ellipse"
              >
                <Circle size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-triangle'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Triangle"
              >
                <Triangle size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-star'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Star"
              >
                <Star size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-heart'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Heart"
              >
                <Heart size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-cloud'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Cloud"
              >
                <Cloud size={16} />
              </button>
              <button
                onClick={() => { setDrawTool('shape-speech-bubble'); setShapesMenuOpen(false) }}
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Speech Bubble"
              >
                <MessageSquare size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Textbox, Sticky, Copy Region */}
        <button
          onClick={() => setDrawTool('textbox')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'textbox'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Place Text Box"
        >
          <Type size={16} />
        </button>

        <button
          onClick={() => setDrawTool('sticky')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'sticky'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Sticky Note"
        >
          <StickyNote size={16} />
        </button>

        <button
          onClick={() => setDrawTool('copy-region')}
          className={`p-1.5 rounded-md ${
            mode === 'draw' && drawTool === 'copy-region'
              ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Copy Region to Clipboard (Ctrl+Shift+C)"
        >
          <Crop size={16} />
        </button>
      </div>

      {/* 3. Trackpad Ergonomics: Click-Lock, Stabilization & Shape Snapping */}
      <div className="flex items-center gap-2 border-l border-r border-slate-200 dark:border-slate-800 px-3">
        {/* Click-lock button */}
        <button
          onClick={toggleClickLock}
          className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold transition-all ${
            clickLockEnabled
              ? 'bg-amber-500 text-white shadow-xs'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
          } ${isClickLockDrawing ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}
          title="Click-Lock Drawing (L): Click once to start, move freely, click again to finish"
        >
          {clickLockEnabled ? <Lock size={13} /> : <Unlock size={13} />}
          <span>Click-Lock {clickLockEnabled ? 'ON' : 'OFF'}</span>
        </button>

        {/* Stabilization Slider (0 - 100%) */}
        <div className="flex items-center gap-1.5" title={`Stroke Stabilization: ${stabilization}%`}>
          <Sliders size={13} className="text-slate-500" />
          <input
            type="range"
            min="0"
            max="100"
            value={stabilization}
            onChange={(e) => setStabilization(parseInt(e.target.value, 10))}
            className="w-16 h-1.5 accent-blue-600 cursor-pointer"
          />
          <span className="text-[10px] font-mono text-slate-500 w-6">{stabilization}%</span>
        </div>

        {/* Shape Snapping toggle */}
        <button
          onClick={() => setShapeSnapping(!shapeSnapping)}
          className={`p-1.5 rounded transition-colors ${
            shapeSnapping
              ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-400'
              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Shape Snapping (Hold 400ms)"
        >
          <Sparkles size={15} />
        </button>
      </div>

      {/* 4. Precision Tools: Zoom Window, Screen Annotate, Replay, Presentation */}
      <div className="flex items-center gap-1 border-r border-slate-200 dark:border-slate-800 pr-3">
        {/* Zoom window toggle */}
        <button
          onClick={() => setZoomWindowOpen(!zoomWindowOpen)}
          className={`p-1.5 rounded transition-colors ${
            zoomWindowOpen ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Precision Zoom Window (Z) - GoodNotes style magnified writing"
        >
          <ZoomIn size={15} />
        </button>

        {/* Screen Annotate Overlay */}
        <button
          onClick={() => setScreenAnnotateOpen(true)}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Screen Annotate Overlay (Ctrl+Shift+A)"
        >
          <Tv size={15} />
        </button>

        {/* Ink Replay */}
        <button
          onClick={() => setReplayActive(!replayActive)}
          className={`p-1.5 rounded transition-colors ${
            replayActive ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Stroke-by-stroke Ink Replay"
        >
          <Play size={15} />
        </button>

        {/* Presentation & Laser Mode */}
        <button
          onClick={() => setPresentationActive(true)}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Presentation & Laser Mode"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      {/* 5. Color Swatches & Stroke Width */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          {COLOR_PALETTE.slice(0, 6).map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-5 h-5 rounded-full border transition-transform ${
                color === c ? 'scale-125 border-slate-900 dark:border-white shadow-xs' : 'border-slate-300 dark:border-slate-700'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}

          {/* Color picker popup */}
          <div className="relative">
            <button
              onClick={() => setColorPickerOpen(!colorPickerOpen)}
              className="p-1 rounded text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="More Colors"
            >
              <Palette size={15} />
            </button>
            {colorPickerOpen && (
              <div
                className="absolute right-0 top-full mt-1 bg-white dark:bg-slate-800 p-2 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 grid grid-cols-6 gap-1 z-50"
                onMouseLeave={() => setColorPickerOpen(false)}
              >
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setColor(c); setColorPickerOpen(false) }}
                    className="w-5 h-5 rounded-full border border-slate-300"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Brush size input */}
        <div className="flex items-center gap-1">
          <input
            type="range"
            min="1"
            max="40"
            value={brushSize}
            onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
            className="w-14 h-1.5 accent-blue-600 cursor-pointer"
            title={`Brush size: ${brushSize}px ([ and ] to adjust)`}
          />
          <span className="text-[10px] font-mono text-slate-500 w-5">{brushSize}</span>
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" />

        {/* Undo / Redo */}
        <button
          onClick={undo}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={redo}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={16} />
        </button>
      </div>
    </div>
  )
}
