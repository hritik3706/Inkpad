import React, { useRef, useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { X, ArrowRight, Move, ZoomIn } from 'lucide-react'
import { Stroke, Point } from '../model/types'
import { calculateSimulatedPressure, smoothStroke } from '../utils/smoothing'

export const PrecisionZoomWindow: React.FC = () => {
  const {
    zoomWindowOpen,
    setZoomWindowOpen,
    zoomWindowTarget,
    setZoomWindowTarget,
    activeNote,
    activePageIndex,
    color,
    brushSize,
    stabilization,
    drawTool,
    addObject
  } = useAppStore()

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const isDrawingRef = useRef(false)
  const livePointsRef = useRef<Point[]>([])

  const targetWidth = 240
  const targetHeight = 120
  const magnification = 3

  const windowWidth = targetWidth * magnification
  const windowHeight = targetHeight * magnification

  if (!zoomWindowOpen) return null

  const handlePointerDown = (e: React.PointerEvent) => {
    isDrawingRef.current = true
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    livePointsRef.current = [{ x, y, t: Date.now(), p: 0.5 }]
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.strokeStyle = color
      ctx.lineWidth = brushSize * magnification
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawingRef.current) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const pt = { x, y, t: Date.now(), p: 0.5 }
    livePointsRef.current.push(pt)

    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) {
      ctx.lineTo(x, y)
      ctx.stroke()
    }

    // Auto-advance check: if pointer nears right edge (> 80% width)
    if (x > windowWidth * 0.8) {
      // Auto-advance target on page by 80px
      setZoomWindowTarget(zoomWindowTarget.x + 80, zoomWindowTarget.y)
      // Clear zoom canvas
      ctx?.clearRect(0, 0, windowWidth, windowHeight)
    }
  }

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return
    isDrawingRef.current = false

    if (livePointsRef.current.length < 2) return

    // Map magnified points (scaled down by 1/magnification) to page canvas coordinates
    const mappedPoints: Point[] = livePointsRef.current.map(pt => ({
      x: zoomWindowTarget.x + pt.x / magnification,
      y: zoomWindowTarget.y + pt.y / magnification,
      t: pt.t,
      p: pt.p
    }))

    const smoothed = smoothStroke(mappedPoints, stabilization)

    const stroke: Stroke = {
      id: `stroke-zoom-${Date.now()}`,
      kind: 'stroke',
      tool: drawTool as any,
      points: smoothed,
      color,
      width: brushSize,
      opacity: 1,
      smoothing: stabilization,
      blend: 'normal',
      transform: { x: 0, y: 0 },
      zIndex: Date.now()
    }

    addObject(stroke)

    // Clear zoom window canvas
    const ctx = canvasRef.current?.getContext('2d')
    ctx?.clearRect(0, 0, windowWidth, windowHeight)
    livePointsRef.current = []
  }

  return (
    <div
      className="fixed bottom-12 right-12 z-50 rounded-2xl bg-slate-900/90 backdrop-blur-xl border-2 border-blue-500 shadow-2xl overflow-hidden flex flex-col select-none"
      style={{ width: windowWidth + 24, height: windowHeight + 64 }}
    >
      {/* Title / Controls */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800 border-b border-slate-700 text-xs">
        <div className="flex items-center gap-2 font-bold text-blue-400">
          <ZoomIn size={14} />
          <span>Precision Zoom Window ({magnification}x)</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoomWindowTarget(zoomWindowTarget.x + 100, zoomWindowTarget.y)}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
            title="Advance Target Along Line"
          >
            <span>Advance</span>
            <ArrowRight size={12} />
          </button>
          <button
            onClick={() => setZoomWindowOpen(false)}
            className="p-1 rounded hover:bg-slate-700 text-slate-400"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Magnified Drawing Canvas */}
      <div className="flex-1 bg-slate-950 flex items-center justify-center p-2 relative">
        <canvas
          ref={canvasRef}
          width={windowWidth}
          height={windowHeight}
          className="bg-dark-dotted rounded-lg cursor-crosshair border border-slate-800"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <div className="absolute right-4 top-1/2 transform -translate-y-1/2 w-12 h-full bg-blue-500/10 pointer-events-none border-l border-blue-500/30 flex items-center justify-center text-[10px] text-blue-400 font-mono writing-mode-vertical">
          Auto-Advance
        </div>
      </div>
    </div>
  )
}
