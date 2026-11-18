import React, { useState, useEffect, useRef } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Play, Pause, RotateCcw, FastForward, X } from 'lucide-react'

export const InkReplay: React.FC = () => {
  const { replayActive, setReplayActive, activeNote, activePageIndex } = useAppStore()
  const [isPlaying, setIsPlaying] = useState(false)
  const [progress, setProgress] = useState(0) // 0..100
  const [speed, setSpeed] = useState(2)

  const page = activeNote?.pages[activePageIndex]
  const totalObjects = page?.objects.length || 0

  useEffect(() => {
    let animId: number
    if (isPlaying) {
      const step = () => {
        setProgress(prev => {
          if (prev >= 100) {
            setIsPlaying(false)
            return 100
          }
          return Math.min(100, prev + 0.3 * speed)
        })
        animId = requestAnimationFrame(step)
      }
      animId = requestAnimationFrame(step)
    }
    return () => cancelAnimationFrame(animId)
  }, [isPlaying, speed])

  if (!replayActive) return null

  const visibleCount = Math.round((progress / 100) * totalObjects)

  return (
    <div className="fixed top-12 left-1/2 transform -translate-x-1/2 z-50 bg-slate-900/95 backdrop-blur-xl border border-blue-500/50 rounded-2xl p-3 shadow-2xl flex items-center gap-4 text-xs select-none">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <button
          onClick={() => { setProgress(0); setIsPlaying(true) }}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
          title="Restart Replay"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      {/* Progress scrubber */}
      <div className="flex items-center gap-2 w-64">
        <input
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={(e) => setProgress(parseFloat(e.target.value))}
          className="w-full accent-blue-500 cursor-pointer"
        />
        <span className="font-mono text-slate-400 w-12 text-right">
          {Math.round(progress)}%
        </span>
      </div>

      {/* Speed switcher */}
      <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl">
        {[1, 2, 4, 8].map(s => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            className={`px-2 py-0.5 rounded-lg font-mono text-[11px] ${
              speed === s ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>

      <div className="text-slate-400 text-[11px]">
        Strokes: <span className="font-bold text-white">{visibleCount}</span> / {totalObjects}
      </div>

      <button
        onClick={() => setReplayActive(false)}
        className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
      >
        <X size={16} />
      </button>
    </div>
  )
}
