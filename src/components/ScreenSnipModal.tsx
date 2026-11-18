import React, { useRef, useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { ImageObject } from '../model/types'
import { X, Check } from 'lucide-react'

export const ScreenSnipModal: React.FC = () => {
  const { snipActive, snipImage, setSnipActive, addObject, setMode, setStatusMessage } = useAppStore()
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null)
  const [currPos, setCurrPos] = useState<{ x: number; y: number } | null>(null)
  const isDraggingRef = useRef(false)

  if (!snipActive || !snipImage) return null

  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true
    setStartPos({ x: e.clientX, y: e.clientY })
    setCurrPos({ x: e.clientX, y: e.clientY })
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      setCurrPos({ x: e.clientX, y: e.clientY })
    }
  }

  const handlePointerUp = () => {
    if (!isDraggingRef.current || !startPos || !currPos) return
    isDraggingRef.current = false

    const minX = Math.min(startPos.x, currPos.x)
    const maxX = Math.max(startPos.x, currPos.x)
    const minY = Math.min(startPos.y, currPos.y)
    const maxY = Math.max(startPos.y, currPos.y)
    const w = maxX - minX
    const h = maxY - minY

    if (w < 20 || h < 20) {
      setStartPos(null)
      setCurrPos(null)
      return
    }

    // Crop the image
    const img = new Image()
    img.src = snipImage
    img.onload = () => {
      const scaleX = img.naturalWidth / window.innerWidth
      const scaleY = img.naturalHeight / window.innerHeight

      const canvas = document.createElement('canvas')
      canvas.width = w * scaleX
      canvas.height = h * scaleY
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.drawImage(
        img,
        minX * scaleX,
        minY * scaleY,
        w * scaleX,
        h * scaleY,
        0,
        0,
        canvas.width,
        canvas.height
      )

      const croppedDataUrl = canvas.toDataURL('image/png')

      // Add to current page as ImageObject
      const newImgObj: ImageObject = {
        id: `image-${Date.now()}`,
        kind: 'image',
        assetId: `snip-${Date.now()}`,
        src: croppedDataUrl,
        x: 100,
        y: 100,
        width: w,
        height: h,
        opacity: 1,
        transform: { x: 0, y: 0 },
        zIndex: Date.now()
      }

      addObject(newImgObj)
      setMode('draw')
      setSnipActive(false, null)
      setStatusMessage('Screen snip placed on page! Ready to draw/annotate.')
    }
  }

  const selX = startPos && currPos ? Math.min(startPos.x, currPos.x) : 0
  const selY = startPos && currPos ? Math.min(startPos.y, currPos.y) : 0
  const selW = startPos && currPos ? Math.abs(currPos.x - startPos.x) : 0
  const selH = startPos && currPos ? Math.abs(currPos.y - startPos.y) : 0

  return (
    <div
      className="fixed inset-0 z-[100] cursor-crosshair select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {/* Background full screenshot */}
      <img
        src={snipImage}
        alt="Screen Capture"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none filter brightness-75"
      />

      {/* Dimmed backdrop overlay */}
      <div className="absolute inset-0 bg-black/30 pointer-events-none" />

      {/* Clear selected area */}
      {startPos && currPos && (
        <div
          className="absolute border-2 border-blue-500 shadow-2xl bg-transparent"
          style={{
            left: selX,
            top: selY,
            width: selW,
            height: selH,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4)'
          }}
        />
      )}

      {/* Floating Instructions */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-slate-900/90 text-white px-4 py-2 rounded-full text-xs font-semibold shadow-xl flex items-center gap-3">
        <span>Drag a rectangle to snip. Esc to cancel.</span>
        <button
          onClick={() => setSnipActive(false, null)}
          className="p-1 rounded-full hover:bg-slate-700"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
