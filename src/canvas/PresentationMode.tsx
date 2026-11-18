import React, { useRef, useState, useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

export const PresentationMode: React.FC = () => {
  const {
    presentationActive,
    setPresentationActive,
    activeNote,
    activePageIndex,
    setActivePageIndex
  } = useAppStore()

  const [laserPoints, setLaserPoints] = useState<{ x: number; y: number; time: number }[]>([])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!presentationActive) return

    let animId: number
    const loop = () => {
      const now = Date.now()
      // Filter out points older than 600ms
      setLaserPoints(prev => prev.filter(p => now - p.time < 600))

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          if (laserPoints.length > 1) {
            ctx.beginPath()
            ctx.moveTo(laserPoints[0].x, laserPoints[0].y)
            for (let i = 1; i < laserPoints.length; i++) {
              ctx.lineTo(laserPoints[i].x, laserPoints[i].y)
            }
            ctx.strokeStyle = '#ef4444'
            ctx.lineWidth = 4
            ctx.lineCap = 'round'
            ctx.shadowColor = '#ef4444'
            ctx.shadowBlur = 8
            ctx.stroke()

            // Glowing red dot at tip
            const head = laserPoints[laserPoints.length - 1]
            ctx.beginPath()
            ctx.arc(head.x, head.y, 6, 0, Math.PI * 2)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
            ctx.strokeStyle = '#ef4444'
            ctx.stroke()
          }
        }
      }

      animId = requestAnimationFrame(loop)
    }

    animId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(animId)
  }, [presentationActive, laserPoints])

  if (!presentationActive) return null

  const handlePointerMove = (e: React.PointerEvent) => {
    setLaserPoints(prev => [...prev, { x: e.clientX, y: e.clientY, time: Date.now() }])
  }

  const totalPages = activeNote?.pages.length || 1

  return (
    <div
      className="fixed inset-0 z-[90] cursor-none select-none pointer-events-auto"
      onPointerMove={handlePointerMove}
    >
      <canvas
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Floating minimal presenter toolbar */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-full border border-slate-700 shadow-2xl flex items-center gap-4 text-xs cursor-default">
        <button
          onClick={() => setActivePageIndex(Math.max(0, activePageIndex - 1))}
          disabled={activePageIndex === 0}
          className="p-1 rounded-full hover:bg-slate-800 disabled:opacity-30 text-white"
        >
          <ChevronLeft size={16} />
        </button>

        <span className="font-bold text-white">
          Page {activePageIndex + 1} of {totalPages}
        </span>

        <button
          onClick={() => setActivePageIndex(Math.min(totalPages - 1, activePageIndex + 1))}
          disabled={activePageIndex === totalPages - 1}
          className="p-1 rounded-full hover:bg-slate-800 disabled:opacity-30 text-white"
        >
          <ChevronRight size={16} />
        </button>

        <div className="w-px h-4 bg-slate-700" />

        <button
          onClick={() => setPresentationActive(false)}
          className="flex items-center gap-1 text-red-400 hover:text-red-300 font-semibold"
        >
          <X size={14} />
          <span>Exit (Esc)</span>
        </button>
      </div>
    </div>
  )
}
