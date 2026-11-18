import React, { useRef, useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  Pen,
  Highlighter,
  Eraser,
  Square,
  Undo2,
  Trash2,
  Camera,
  Copy,
  X,
  Lock,
  Unlock
} from 'lucide-react'
import { copyObjectsToClipboard } from '../services/clipboard'

export const ScreenAnnotateOverlay: React.FC = () => {
  const {
    screenAnnotateOpen,
    setScreenAnnotateOpen,
    addObject,
    setStatusMessage
  } = useAppStore()

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser'>('pen')
  const [color, setColor] = useState('#38bdf8')
  const [brushSize, setBrushSize] = useState(4)
  const isDrawingRef = useRef(false)
  const strokesRef = useRef<any[]>([])

  useEffect(() => {
    if (!screenAnnotateOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setScreenAnnotateOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [screenAnnotateOpen, setScreenAnnotateOpen])

  if (!screenAnnotateOpen) return null

  const handlePointerDown = (e: React.PointerEvent) => {
    isDrawingRef.current = true
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.beginPath()
    ctx.moveTo(e.clientX, e.clientY)
    ctx.strokeStyle = color
    ctx.lineWidth = tool === 'highlighter' ? 20 : tool === 'eraser' ? 30 : brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (tool === 'highlighter') {
      ctx.globalAlpha = 0.4
    } else if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
    } else {
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawingRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.lineTo(e.clientX, e.clientY)
    ctx.stroke()
  }

  const handlePointerUp = () => {
    isDrawingRef.current = false
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  const handleSaveToNote = () => {
    const canvas = canvasRef.current
    if (canvas) {
      const dataUrl = canvas.toDataURL('image/png')
      addObject({
        id: `overlay-${Date.now()}`,
        kind: 'image',
        assetId: `asset-${Date.now()}`,
        src: dataUrl,
        x: 50,
        y: 50,
        width: 600,
        height: 450,
        opacity: 1,
        transform: { x: 0, y: 0 },
        zIndex: Date.now()
      })
      setScreenAnnotateOpen(false)
      setStatusMessage('Screen annotation saved into current note page!')
    }
  }

  const handleCopyToClipboard = async () => {
    const canvas = canvasRef.current
    if (canvas) {
      await copyObjectsToClipboard([], canvas)
      setStatusMessage('Annotation snapshot copied to clipboard!')
    }
  }

  return (
    <div className="fixed inset-0 z-[120] pointer-events-auto select-none bg-transparent">
      {/* Transparent drawing canvas */}
      <canvas
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
        className="absolute inset-0 cursor-crosshair"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />

      {/* Floating Screen Annotate Mini-Toolbar */}
      <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-slate-900/95 backdrop-blur-xl border border-blue-500/50 rounded-2xl px-4 py-2 shadow-2xl flex items-center gap-3 text-xs text-white">
        <span className="font-bold text-cyan-400 flex items-center gap-1.5 text-xs mr-1">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
          Screen Annotate
        </span>

        <button
          onClick={() => setTool('pen')}
          className={`p-1.5 rounded-lg ${tool === 'pen' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          title="Pen"
        >
          <Pen size={15} />
        </button>

        <button
          onClick={() => setTool('highlighter')}
          className={`p-1.5 rounded-lg ${tool === 'highlighter' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          title="Highlighter"
        >
          <Highlighter size={15} />
        </button>

        <button
          onClick={() => setTool('eraser')}
          className={`p-1.5 rounded-lg ${tool === 'eraser' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
          title="Eraser"
        >
          <Eraser size={15} />
        </button>

        <div className="w-px h-5 bg-slate-700 mx-1" />

        {/* Colors */}
        <div className="flex items-center gap-1">
          {['#38bdf8', '#facc15', '#4ade80', '#f43f5e', '#ffffff'].map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`w-4 h-4 rounded-full border ${color === c ? 'scale-125 border-white' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="w-px h-5 bg-slate-700 mx-1" />

        <button
          onClick={handleClear}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          title="Clear Screen"
        >
          <Trash2 size={15} />
        </button>

        <button
          onClick={handleSaveToNote}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          title="Save Snapshot to Note"
        >
          <Camera size={13} />
          <span>Save to Note</span>
        </button>

        <button
          onClick={handleCopyToClipboard}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold"
          title="Copy Snapshot to Clipboard"
        >
          <Copy size={13} />
          <span>Copy</span>
        </button>

        <button
          onClick={() => setScreenAnnotateOpen(false)}
          className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-400"
          title="Exit (Esc)"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
