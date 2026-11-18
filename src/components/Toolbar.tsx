import React, { useState, useRef, useEffect } from 'react'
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
  Pencil,
  MoreHorizontal,
  ChevronDown,
  Download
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
    setScreenAnnotateOpen,
    setRightPanelOpen,
    setRightPanelTab
  } = useAppStore()

  const [toolDrawerOpen, setToolDrawerOpen] = useState(false)
  const [colorPickerOpen, setColorPickerOpen] = useState(false)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)

  const toolDrawerRef = useRef<HTMLDivElement>(null)
  const colorPickerRef = useRef<HTMLDivElement>(null)
  const moreMenuRef = useRef<HTMLDivElement>(null)

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (toolDrawerRef.current && !toolDrawerRef.current.contains(e.target as Node)) {
        setToolDrawerOpen(false)
      }
      if (colorPickerRef.current && !colorPickerRef.current.contains(e.target as Node)) {
        setColorPickerOpen(false)
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Helper to get active tool display name & icon
  const getToolInfo = () => {
    switch (drawTool) {
      case 'pen':
      case 'ballpoint':
        return { name: 'Ballpoint', icon: <Pen size={15} /> }
      case 'fountain':
        return { name: 'Fountain', icon: <Feather size={15} /> }
      case 'pencil':
        return { name: 'Pencil', icon: <Pencil size={15} /> }
      case 'highlighter':
        return { name: 'Highlighter', icon: <Highlighter size={15} /> }
      case 'eraser-stroke':
        return { name: 'Stroke Eraser', icon: <Eraser size={15} /> }
      case 'eraser-precise':
        return { name: 'Split Eraser', icon: <span className="text-xs">✂️</span> }
      case 'shape-line':
        return { name: 'Line', icon: <Minus size={15} /> }
      case 'shape-arrow':
        return { name: 'Arrow', icon: <ArrowRight size={15} /> }
      case 'shape-rect':
        return { name: 'Rectangle', icon: <Square size={15} /> }
      case 'shape-ellipse':
        return { name: 'Circle', icon: <Circle size={15} /> }
      case 'shape-triangle':
        return { name: 'Triangle', icon: <Triangle size={15} /> }
      case 'shape-star':
        return { name: 'Star', icon: <Star size={15} /> }
      case 'shape-heart':
        return { name: 'Heart', icon: <Heart size={15} /> }
      case 'shape-cloud':
        return { name: 'Cloud', icon: <Cloud size={15} /> }
      case 'shape-speech-bubble':
        return { name: 'Bubble', icon: <MessageSquare size={15} /> }
      case 'textbox':
        return { name: 'Text Box', icon: <Type size={15} /> }
      case 'sticky':
        return { name: 'Sticky Note', icon: <StickyNote size={15} /> }
      case 'copy-region':
        return { name: 'Copy Region', icon: <Crop size={15} /> }
      default:
        return { name: 'Pen', icon: <Pen size={15} /> }
    }
  }

  const currentTool = getToolInfo()

  return (
    <nav
      aria-label="Main Toolbar"
      className="flex items-center justify-between px-3 py-1.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs gap-3 select-none z-30 transition-colors"
    >
      {/* ── Left Zone: Mode Switcher + Tool Drawer ────────────────────────── */}
      <div className="flex items-center gap-2">
        {/* 1. Mode Segmented Switcher */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
          <button
            onClick={() => setMode('type')}
            aria-label="Type Mode (T)"
            title="Type Mode (T)"
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all focus-ring ${
              mode === 'type'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-sky-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Type size={14} />
            <span>Type</span>
          </button>

          <button
            onClick={() => setMode('draw')}
            aria-label="Draw Mode (D)"
            title="Draw Mode (D)"
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all focus-ring ${
              mode === 'draw'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-sky-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Pen size={14} />
            <span>Draw</span>
          </button>

          <button
            onClick={() => setMode('select')}
            aria-label="Select & Transform (V)"
            title="Select & Transform (V)"
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all focus-ring ${
              mode === 'select'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-sky-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <MousePointer size={14} />
            <span>Select</span>
          </button>

          <button
            onClick={() => setMode('pan')}
            aria-label="Pan Page (H / Space+Drag)"
            title="Pan Page (H / Space+Drag)"
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all focus-ring ${
              mode === 'pan'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-sky-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Hand size={14} />
            <span>Pan</span>
          </button>
        </div>

        {/* 2. Tool Drawer Trigger (active in Draw mode) */}
        {mode === 'draw' && (
          <div className="relative" ref={toolDrawerRef}>
            <button
              onClick={() => setToolDrawerOpen(!toolDrawerOpen)}
              aria-label={`Active Tool: ${currentTool.name}. Click to change tools.`}
              title={`Active Tool: ${currentTool.name} (Click for more tools)`}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-all focus-ring ${
                toolDrawerOpen
                  ? 'bg-blue-50 dark:bg-slate-800 border-blue-300 dark:border-sky-500 text-blue-600 dark:text-sky-400'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="text-blue-600 dark:text-sky-400">{currentTool.icon}</span>
              <span className="font-semibold">{currentTool.name}</span>
              <ChevronDown size={13} className={`transition-transform ${toolDrawerOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Quick 1-click toggles for primary Pen and Eraser */}
            <div className="inline-flex items-center gap-0.5 ml-1">
              <button
                onClick={() => setDrawTool('pen')}
                aria-label="Ballpoint Pen (P)"
                title="Ballpoint Pen (P)"
                className={`p-1.5 rounded-md transition-colors focus-ring ${
                  drawTool === 'pen' || drawTool === 'ballpoint'
                    ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Pen size={15} />
              </button>

              <button
                onClick={() => setDrawTool('eraser-stroke')}
                aria-label="Stroke Eraser (E)"
                title="Stroke Eraser (E)"
                className={`p-1.5 rounded-md transition-colors focus-ring ${
                  drawTool === 'eraser-stroke'
                    ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-sky-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Eraser size={15} />
              </button>
            </div>

            {/* Full Tool Drawer Popover */}
            {toolDrawerOpen && (
              <div className="absolute left-0 top-full mt-1.5 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                {/* Section A: Inking Brushes */}
                <div className="mb-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-1">
                    Brushes & Pens
                  </span>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <button
                      onClick={() => { setDrawTool('pen'); setToolDrawerOpen(false) }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        drawTool === 'pen' || drawTool === 'ballpoint'
                          ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-sky-400 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <Pen size={14} />
                      <span>Ballpoint Pen</span>
                    </button>

                    <button
                      onClick={() => { setDrawTool('fountain'); setToolDrawerOpen(false) }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        drawTool === 'fountain'
                          ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-sky-400 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <Feather size={14} />
                      <span>Fountain Pen</span>
                    </button>

                    <button
                      onClick={() => { setDrawTool('pencil'); setToolDrawerOpen(false) }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        drawTool === 'pencil'
                          ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-sky-400 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <Pencil size={14} />
                      <span>Graphite Pencil</span>
                    </button>

                    <button
                      onClick={() => { setDrawTool('highlighter'); setToolDrawerOpen(false) }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        drawTool === 'highlighter'
                          ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-sky-400 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <Highlighter size={14} />
                      <span>Highlighter</span>
                    </button>
                  </div>
                </div>

                {/* Section B: Erasers */}
                <div className="mb-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-1">
                    Erasers
                  </span>
                  <div className="grid grid-cols-2 gap-1 mt-1">
                    <button
                      onClick={() => { setDrawTool('eraser-stroke'); setToolDrawerOpen(false) }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        drawTool === 'eraser-stroke'
                          ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-sky-400 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <Eraser size={14} />
                      <span>Whole Stroke</span>
                    </button>

                    <button
                      onClick={() => { setDrawTool('eraser-precise'); setToolDrawerOpen(false) }}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                        drawTool === 'eraser-precise'
                          ? 'bg-blue-50 dark:bg-slate-700 text-blue-600 dark:text-sky-400 font-medium'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      <span>✂️</span>
                      <span>Split Eraser</span>
                    </button>
                  </div>
                </div>

                {/* Section C: Shapes & Connectors */}
                <div className="mb-2.5 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-1">
                    Geometric Shapes
                  </span>
                  <div className="grid grid-cols-3 gap-1 mt-1">
                    <button
                      onClick={() => { setDrawTool('shape-line'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Line"
                    >
                      <Minus size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-arrow'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Arrow"
                    >
                      <ArrowRight size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-rect'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Rectangle"
                    >
                      <Square size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-ellipse'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Circle / Ellipse"
                    >
                      <Circle size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-triangle'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Triangle"
                    >
                      <Triangle size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-star'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Star"
                    >
                      <Star size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-heart'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Heart"
                    >
                      <Heart size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-cloud'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Cloud"
                    >
                      <Cloud size={15} />
                    </button>
                    <button
                      onClick={() => { setDrawTool('shape-speech-bubble'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                      title="Speech Bubble"
                    >
                      <MessageSquare size={15} />
                    </button>
                  </div>
                </div>

                {/* Section D: Annotations */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 px-1">
                    Insert & Annotate
                  </span>
                  <div className="grid grid-cols-3 gap-1 mt-1">
                    <button
                      onClick={() => { setDrawTool('textbox'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex flex-col items-center gap-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px]"
                      title="Text Box"
                    >
                      <Type size={14} />
                      <span>Text Box</span>
                    </button>
                    <button
                      onClick={() => { setDrawTool('sticky'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex flex-col items-center gap-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px]"
                      title="Sticky Note"
                    >
                      <StickyNote size={14} />
                      <span>Sticky</span>
                    </button>
                    <button
                      onClick={() => { setDrawTool('copy-region'); setToolDrawerOpen(false) }}
                      className="p-1.5 flex flex-col items-center gap-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px]"
                      title="Copy Region (Ctrl+Shift+C)"
                    >
                      <Crop size={14} />
                      <span>Copy Snip</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Center Zone: Trackpad Ergonomics (Click-Lock & Stabilization) ──── */}
      <div className="flex items-center gap-2 border-x border-slate-200 dark:border-slate-800 px-3">
        {/* Click-Lock Hands-Free Button */}
        <button
          onClick={toggleClickLock}
          aria-label={`Click-Lock Drawing (L): ${clickLockEnabled ? 'Enabled' : 'Disabled'}`}
          title="Click-Lock Drawing (L): Click once to start, move freely, click again to finish"
          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all focus-ring ${
            clickLockEnabled
              ? 'bg-amber-500 text-white shadow-xs'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          } ${isClickLockDrawing ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}
        >
          {clickLockEnabled ? <Lock size={12} /> : <Unlock size={12} />}
          <span>Click-Lock {clickLockEnabled ? 'ON' : 'OFF'}</span>
        </button>

        {/* Stabilization Slider (0 - 100%) */}
        <div
          className="flex items-center gap-1.5 pl-1"
          title={`Stroke Stabilization: ${stabilization}%`}
        >
          <Sliders size={13} className="text-slate-400" />
          <input
            type="range"
            min="0"
            max="100"
            aria-label="Stroke Stabilization Percentage"
            value={stabilization}
            onChange={(e) => setStabilization(parseInt(e.target.value, 10))}
            className="w-16 h-1.5 accent-blue-600 dark:accent-sky-400 cursor-pointer"
          />
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 w-6">
            {stabilization}%
          </span>
        </div>

        {/* Shape Snapping (Hold 0.75s to snap) */}
        <button
          onClick={() => setShapeSnapping(!shapeSnapping)}
          aria-label={`Shape Snapping: ${shapeSnapping ? 'On' : 'Off'} (Hold 0.75s to snap)`}
          title="Shape Snapping: Hold cursor stationary for 0.75s to snap perfect shapes"
          className={`p-1.5 rounded-md transition-colors focus-ring ${
            shapeSnapping
              ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300'
              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles size={15} />
        </button>
      </div>

      {/* ── Right Zone: Styling (Colors & Size) + Undo/Redo + More Menu ────── */}
      <div className="flex items-center gap-2.5">
        {/* Color Swatches */}
        <div className="flex items-center gap-1">
          {COLOR_PALETTE.slice(0, 5).map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={`Choose color ${c}`}
              className={`w-5 h-5 rounded-full border transition-all focus-ring ${
                color === c
                  ? 'scale-125 border-slate-900 dark:border-white shadow-xs'
                  : 'border-slate-300 dark:border-slate-700 hover:scale-110'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}

          {/* Color Palette Popover */}
          <div className="relative" ref={colorPickerRef}>
            <button
              onClick={() => setColorPickerOpen(!colorPickerOpen)}
              aria-label="More Colors Palette"
              title="More Colors"
              className="p-1 rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 focus-ring"
            >
              <Palette size={15} />
            </button>

            {colorPickerOpen && (
              <div className="absolute right-0 top-full mt-1.5 bg-white dark:bg-slate-800 p-2.5 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 grid grid-cols-6 gap-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setColor(c); setColorPickerOpen(false) }}
                    aria-label={`Select color ${c}`}
                    className={`w-6 h-6 rounded-full border transition-transform ${
                      color === c ? 'scale-110 ring-2 ring-blue-500' : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Brush Size Slider */}
        <div className="flex items-center gap-1">
          <input
            type="range"
            min="1"
            max="40"
            aria-label="Stroke Brush Size in pixels"
            value={brushSize}
            onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
            className="w-14 h-1.5 accent-blue-600 dark:accent-sky-400 cursor-pointer"
            title={`Brush size: ${brushSize}px ([ and ] to adjust)`}
          />
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 w-5">
            {brushSize}
          </span>
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={undo}
            aria-label="Undo (Ctrl+Z)"
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 focus-ring"
          >
            <Undo2 size={16} />
          </button>
          <button
            onClick={redo}
            aria-label="Redo (Ctrl+Y)"
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 focus-ring"
          >
            <Redo2 size={16} />
          </button>
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* More Menu (...) with Secondary Tools & Export */}
        <div className="relative" ref={moreMenuRef}>
          <button
            onClick={() => setMoreMenuOpen(!moreMenuOpen)}
            aria-label="More Canvas & Presentation Tools"
            title="More Tools & Utilities"
            className={`p-1.5 rounded-md transition-colors focus-ring ${
              moreMenuOpen
                ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MoreHorizontal size={16} />
          </button>

          {moreMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <button
                onClick={() => { setZoomWindowOpen(!zoomWindowOpen); setMoreMenuOpen(false) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <ZoomIn size={14} className="text-blue-500" />
                <span className="flex-1 text-left">Precision Zoom Window</span>
                <span className="text-[10px] text-slate-600 dark:text-slate-300 font-mono">Z</span>
              </button>

              <button
                onClick={() => { setScreenAnnotateOpen(true); setMoreMenuOpen(false) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Tv size={14} className="text-purple-500" />
                <span className="flex-1 text-left">Screen Annotate Overlay</span>
                <span className="text-[10px] text-slate-600 dark:text-slate-300 font-mono">Ctrl+Shift+A</span>
              </button>

              <button
                onClick={() => { setReplayActive(!replayActive); setMoreMenuOpen(false) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Play size={14} className="text-emerald-500" />
                <span className="flex-1 text-left">Stroke Ink Replay</span>
              </button>

              <button
                onClick={() => { setPresentationActive(true); setMoreMenuOpen(false) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Maximize2 size={14} className="text-rose-500" />
                <span className="flex-1 text-left">Presentation & Laser Mode</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-slate-700" />

              <button
                onClick={() => {
                  setRightPanelTab('pdf')
                  setRightPanelOpen(true)
                  setMoreMenuOpen(false)
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <Download size={14} className="text-sky-500" />
                <span className="flex-1 text-left">Export Note / PDF</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
