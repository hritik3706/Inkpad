import React, { useEffect, useRef, useState, useCallback } from 'react'
import { useAppStore } from '../store/useAppStore'
import { PageObject, Point, Shape, Stroke } from '../model/types'
import { renderBackground, renderPageObject } from './renderer'
import { LazyBrush, calculateSimulatedPressure, smoothStroke } from '../utils/smoothing'
import { recognize, recognizeShape, holdStillDetector, RecognitionResult, DwellDetector, PROFILES, DebugInfo } from '../utils/shapeRecognizer'
import { distToSegment, getObjectBoundingBox, hitTestObject, pointInPolygon, splitStroke } from '../utils/geometry'
import { copyObjectsToClipboard } from '../services/clipboard'

export const CanvasEngine: React.FC = () => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const {
    activeNote,
    activePageIndex,
    mode,
    drawTool,
    color,
    brushSize,
    opacity,
    stabilization,
    clickLockEnabled,
    isClickLockDrawing,
    setIsClickLockDrawing,
    shapeSnapping,
    settings,
    zoom,
    panX,
    panY,
    setPan,
    setZoom,
    selectedObjectIds,
    selectObjects,
    clearSelection,
    addObject,
    updateObject,
    deleteSelectedObjects,
    undo,
    redo,
    applyPreset,
    setStatusMessage,
    executeCommand
  } = useAppStore()

  const page = activeNote?.pages[activePageIndex] || null
  const pageWidth = page?.size.width || 1200
  const pageHeight = page?.size.height || 1600

  // Drawing state refs
  const isPointerDownRef = useRef(false)
  const livePointsRef = useRef<Point[]>([])
  const rawPointsRef = useRef<Point[]>([])
  const lazyBrushRef = useRef(new LazyBrush(0))
  const isPenTool = (tool: string) =>
    tool === 'pen' || tool === 'ballpoint' || tool === 'fountain' || tool === 'pencil' || tool === 'brush-pen' || tool === 'fine-liner'

  const shapeSnapTimerRef = useRef<any>(null)
  const dwellDetectorRef = useRef(new DwellDetector({ ms: 450, radius: 6 }))
  const recognizedShapePreviewRef = useRef<RecognitionResult | null>(null)
  const [lastDebugInfo, setLastDebugInfo] = useState<DebugInfo | null>(null)
  const [showDevOverlay, setShowDevOverlay] = useState<boolean>(false)
  const isSpaceDownRef = useRef(false)
  const isCtrlDownRef = useRef(false)
  const isShiftDownRef = useRef(false)
  const isAltDownRef = useRef(false)
  const lastPanPointRef = useRef<{ x: number; y: number } | null>(null)

  // Selection & Transform refs
  const selectionBoxRef = useRef<{ startX: number; startY: number; currX: number; currY: number } | null>(null)
  const isDraggingSelectionRef = useRef(false)
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null)
  const initialObjectPositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map())

  // Cursor position for precision cursor
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false })

  // Initialize lazy brush radius based on stabilization slider
  useEffect(() => {
    // 0-30: no lazy brush
    // 31-100: rope length 5..45px
    const ropeRadius = stabilization > 30 ? ((stabilization - 30) / 70) * 40 : 0
    lazyBrushRef.current.setRadius(ropeRadius)
  }, [stabilization])

  // Redraw Background Canvas
  useEffect(() => {
    const bgCanvas = bgCanvasRef.current
    if (!bgCanvas || !page) return

    bgCanvas.width = pageWidth
    bgCanvas.height = pageHeight
    const ctx = bgCanvas.getContext('2d')
    if (!ctx) return

    renderBackground(ctx, pageWidth, pageHeight, page.background, settings.invertDarkPage)

    // Render PDF or image background if present
    if (page.background.type === 'image' && page.background.src) {
      const img = new Image()
      img.src = page.background.src
      img.onload = () => ctx.drawImage(img, 0, 0, pageWidth, pageHeight)
    } else if (page.background.type === 'pdf' && page.background.src) {
      const img = new Image()
      img.src = page.background.src
      img.onload = () => ctx.drawImage(img, 0, 0, pageWidth, pageHeight)
    }
  }, [page?.background, pageWidth, pageHeight, settings.invertDarkPage])

  // Redraw Committed Ink Canvas
  const redrawCommittedInk = useCallback(() => {
    const inkCanvas = inkCanvasRef.current
    if (!inkCanvas || !page) return

    inkCanvas.width = pageWidth
    inkCanvas.height = pageHeight
    const ctx = inkCanvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, pageWidth, pageHeight)

    const sortedObjects = [...page.objects].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
    for (const obj of sortedObjects) {
      renderPageObject(ctx, obj)
    }
  }, [page, pageWidth, pageHeight])

  useEffect(() => {
    redrawCommittedInk()
  }, [redrawCommittedInk])

  // Redraw Overlay (selection box, handles, lazy brush rope)
  const redrawOverlay = useCallback(() => {
    const overlay = overlayCanvasRef.current
    if (!overlay || !page) return

    overlay.width = pageWidth
    overlay.height = pageHeight
    const ctx = overlay.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, pageWidth, pageHeight)

    // Draw selection boxes & handles for selected objects
    if (selectedObjectIds.length > 0) {
      for (const id of selectedObjectIds) {
        const obj = page.objects.find(o => o.id === id)
        if (!obj) continue

        const bbox = getObjectBoundingBox(obj)
        ctx.save()
        ctx.strokeStyle = '#2563eb'
        ctx.lineWidth = 1.5 / zoom
        ctx.setLineDash([4 / zoom, 3 / zoom])
        ctx.strokeRect(bbox.minX - 4, bbox.minY - 4, bbox.width + 8, bbox.height + 8)

        // Draw 4 corner handles
        ctx.fillStyle = '#ffffff'
        ctx.strokeStyle = '#2563eb'
        ctx.setLineDash([])
        const handleSize = 8 / zoom
        const corners = [
          { x: bbox.minX - 4, y: bbox.minY - 4 },
          { x: bbox.maxX + 4, y: bbox.minY - 4 },
          { x: bbox.minX - 4, y: bbox.maxY + 4 },
          { x: bbox.maxX + 4, y: bbox.maxY + 4 }
        ]

        for (const c of corners) {
          ctx.fillRect(c.x - handleSize / 2, c.y - handleSize / 2, handleSize, handleSize)
          ctx.strokeRect(c.x - handleSize / 2, c.y - handleSize / 2, handleSize, handleSize)
        }

        ctx.restore()
      }
    }

    // Draw live marquee selection box
    if (selectionBoxRef.current) {
      const { startX, startY, currX, currY } = selectionBoxRef.current
      ctx.save()
      ctx.strokeStyle = '#3b82f6'
      ctx.fillStyle = 'rgba(59, 130, 246, 0.15)'
      ctx.lineWidth = 1 / zoom
      const x = Math.min(startX, currX)
      const y = Math.min(startY, currY)
      const w = Math.abs(currX - startX)
      const h = Math.abs(currY - startY)
      ctx.fillRect(x, y, w, h)
      ctx.strokeRect(x, y, w, h)
      ctx.restore()
    }

    // Draw Zoom Window Target indicator on canvas if active
    const { zoomWindowOpen, zoomWindowTarget } = useAppStore.getState()
    if (zoomWindowOpen) {
      ctx.save()
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 2 / zoom
      ctx.setLineDash([6 / zoom, 4 / zoom])
      ctx.strokeRect(zoomWindowTarget.x, zoomWindowTarget.y, 240, 120)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)'
      ctx.fillRect(zoomWindowTarget.x, zoomWindowTarget.y, 240, 120)
      ctx.restore()
    }
  }, [page, pageWidth, pageHeight, selectedObjectIds, zoom])

  useEffect(() => {
    redrawOverlay()
  }, [redrawOverlay])

  // Coordinate conversion: Client (screen) to Page (canvas logical units)
  const clientToPagePoint = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    const container = containerRef.current
    if (!container) return { x: 0, y: 0 }
    const rect = container.getBoundingClientRect()
    const screenX = clientX - rect.left
    const screenY = clientY - rect.top

    return {
      x: (screenX - panX) / zoom,
      y: (screenY - panY) / zoom
    }
  }, [panX, panY, zoom])

  // Commit current live stroke or shape
  const finishCurrentDrawing = useCallback(() => {
    if (livePointsRef.current.length < 2) {
      livePointsRef.current = []
      rawPointsRef.current = []
      lazyBrushRef.current.reset()
      setIsClickLockDrawing(false)
      isPointerDownRef.current = false
      return
    }

    // Clear shape snap timer
    if (shapeSnapTimerRef.current) {
      clearTimeout(shapeSnapTimerRef.current)
      shapeSnapTimerRef.current = null
    }

    const raw = [...rawPointsRef.current]
    const live = [...livePointsRef.current]

    // Explicit Shift-release snap: if user holds Shift and releases after drawing
    if (!recognizedShapePreviewRef.current && isShiftDownRef.current && isPenTool(drawTool) && live.length > 5) {
      const profile = mode === 'annotate' ? PROFILES.annotate : PROFILES.draw
      const res = recognize(live, profile)
      if (res && res.confidence >= 0.55 && res.candidates.length > 0) {
        recognizedShapePreviewRef.current = res
        if (res.debugInfo) setLastDebugInfo(res.debugInfo)
      }
    }

    // Check if shape recognized via hold-to-perfect, shape preview, or shift-release
    if (recognizedShapePreviewRef.current && isPenTool(drawTool)) {
      const recognition = recognizedShapePreviewRef.current
      recognizedShapePreviewRef.current = null

      const topCandidate = recognition.candidates[0]
      const originalStrokeId = `stroke-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
      const shapeId = `shape-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`

      const originalStroke: Stroke = {
        id: originalStrokeId,
        kind: 'stroke',
        tool: drawTool as any,
        points: smoothStroke(live, stabilization),
        rawPoints: raw,
        color,
        width: brushSize,
        opacity,
        smoothing: stabilization,
        blend: 'normal',
        transform: { x: 0, y: 0 },
        zIndex: Date.now()
      }

      const newShape: Shape = {
        id: shapeId,
        kind: 'shape',
        shapeType: topCandidate.shapeType as any,
        x: topCandidate.x,
        y: topCandidate.y,
        width: topCandidate.width,
        height: topCandidate.height,
        points: topCandidate.points,
        strokeColor: color,
        strokeWidth: brushSize,
        fillColor: 'transparent',
        fillOpacity: 0,
        opacity,
        transform: { x: 0, y: 0 },
        zIndex: Date.now()
      }

      // Execute undoable command:
      // apply: replaces original stroke with new shape
      // revert (Ctrl+Z): RESTORES ORIGINAL HAND-DRAWN STROKE!
      const command = {
        description: `Snap stroke to ${topCandidate.shapeType}`,
        apply: () => {
          const currentNote = useAppStore.getState().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: curPage.objects.filter(o => o.id !== originalStrokeId).concat([newShape])
          }
          useAppStore.setState({ activeNote: { ...currentNote, pages } })
        },
        revert: () => {
          const currentNote = useAppStore.getState().activeNote
          if (!currentNote) return
          const pages = [...currentNote.pages]
          const curPage = pages[activePageIndex]
          pages[activePageIndex] = {
            ...curPage,
            objects: curPage.objects.filter(o => o.id !== shapeId).concat([originalStroke])
          }
          useAppStore.setState({ activeNote: { ...currentNote, pages } })
        }
      }

      executeCommand(command)
      setStatusMessage(`Converted to ${topCandidate.shapeType} (Ctrl+Z restores stroke)`)

      // Open alternatives UI on snap: [Circle | Ellipse | Make square | Keep my drawing | Wrong?]
      const screenX = panX + (topCandidate.x + topCandidate.width / 2) * zoom
      const screenY = panY + topCandidate.y * zoom
      useAppStore.getState().setSmartActionBar({
        open: true,
        x: screenX,
        y: screenY,
        objectId: shapeId,
        candidates: recognition.candidates.map(c => ({
          shapeType: c.shapeType,
          confidence: c.confidence,
          reason: c.reason
        })),
        onSelectCandidate: (cand: any) => {
          const currentNote = useAppStore.getState().activeNote
          if (!currentNote) return
          const curPage = currentNote.pages[activePageIndex]
          const existing = curPage.objects.find(o => o.id === shapeId) as Shape
          if (existing) {
            updateObject(shapeId, {
              shapeType: cand.shapeType as any,
              x: cand.x || existing.x,
              y: cand.y || existing.y,
              width: cand.width || existing.width,
              height: cand.height || existing.height
            })
            setStatusMessage(`Switched to ${cand.shapeType}`)
          }
        },
        onMakeSquare: (topCandidate.shapeType === 'rect' || topCandidate.shapeType === 'rectangle') ? () => {
          const currentNote = useAppStore.getState().activeNote
          if (!currentNote) return
          const curPage = currentNote.pages[activePageIndex]
          const existing = curPage.objects.find(o => o.id === shapeId) as Shape
          if (existing) {
            const side = (existing.width + existing.height) / 2
            updateObject(shapeId, {
              shapeType: 'square',
              width: side,
              height: side
            })
            setStatusMessage('Converted to square')
          }
        } : undefined,
        onKeepOriginal: () => {
          undo()
          useAppStore.getState().setSmartActionBar(null)
          setStatusMessage('Restored original stroke')
        },
        onReportWrong: () => {
          try {
            const existing = JSON.parse(localStorage.getItem('inkpad_wrong_samples') || '[]')
            existing.push({
              timestamp: Date.now(),
              intended: topCandidate.shapeType,
              points: live,
              debug: recognition.debugInfo
            })
            localStorage.setItem('inkpad_wrong_samples', JSON.stringify(existing.slice(-100)))
          } catch (err) {
            console.warn('Failed to save wrong sample', err)
          }
          undo()
          useAppStore.getState().setSmartActionBar(null)
          setStatusMessage('Sample saved for testing. Stroke restored.')
        },
        onUndo: () => {
          undo()
          useAppStore.getState().setSmartActionBar(null)
          setStatusMessage('Undid shape snap')
        }
      })
    } else if (drawTool.startsWith('shape-')) {
      // Shape tool finished
      const shapeType = drawTool.replace('shape-', '') as any
      const start = live[0]
      const end = live[live.length - 1]

      let w = end.x - start.x
      let h = end.y - start.y

      // Shift key constrains aspect ratio (square or circle)
      if (isShiftDownRef.current && (shapeType === 'rect' || shapeType === 'roundedRect' || shapeType === 'ellipse')) {
        const maxSide = Math.max(Math.abs(w), Math.abs(h))
        w = w >= 0 ? maxSide : -maxSide
        h = h >= 0 ? maxSide : -maxSide
      }

      const newShape: Shape = {
        id: `shape-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        kind: 'shape',
        shapeType,
        x: shapeType === 'line' || shapeType === 'arrow' ? start.x : Math.min(start.x, start.x + w),
        y: shapeType === 'line' || shapeType === 'arrow' ? start.y : Math.min(start.y, start.y + h),
        width: shapeType === 'line' || shapeType === 'arrow' ? w : Math.abs(w),
        height: shapeType === 'line' || shapeType === 'arrow' ? h : Math.abs(h),
        strokeColor: color,
        strokeWidth: brushSize,
        fillColor: 'transparent',
        fillOpacity: 0,
        opacity: opacity,
        transform: { x: 0, y: 0 },
        zIndex: Date.now()
      }
      addObject(newShape)
    } else if (
      drawTool === 'pen' ||
      drawTool === 'fountain' ||
      drawTool === 'highlighter' ||
      drawTool === 'ballpoint' ||
      drawTool === 'brush-pen' ||
      drawTool === 'fine-liner' ||
      drawTool === 'pencil' ||
      drawTool === 'marker' ||
      drawTool === 'chalk'
    ) {
      // Pen stroke finished
      // Apply stabilization smoothing
      const finalPoints = smoothStroke(live, stabilization)

      const stroke: Stroke = {
        id: `stroke-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        kind: 'stroke',
        tool: drawTool as any,
        points: finalPoints,
        rawPoints: raw,
        color,
        width: brushSize,
        opacity: drawTool === 'highlighter' ? 0.45 : opacity,
        smoothing: stabilization,
        blend: drawTool === 'highlighter' ? 'multiply' : 'normal',
        transform: { x: 0, y: 0 },
        zIndex: Date.now()
      }
      addObject(stroke)
    }

    // Clear live canvas
    const liveCanvas = liveCanvasRef.current
    if (liveCanvas) {
      const ctx = liveCanvas.getContext('2d')
      ctx?.clearRect(0, 0, pageWidth, pageHeight)
    }

    livePointsRef.current = []
    rawPointsRef.current = []
    lazyBrushRef.current.reset()
    setIsClickLockDrawing(false)
    isPointerDownRef.current = false
  }, [drawTool, color, brushSize, opacity, stabilization, addObject, setIsClickLockDrawing, setStatusMessage, pageWidth, pageHeight])

  // Pointer Down handler
  const handlePointerDown = (e: React.PointerEvent) => {
    // If Space is pressed, pan mode is active
    if (isSpaceDownRef.current || mode === 'pan') {
      lastPanPointRef.current = { x: e.clientX, y: e.clientY }
      return
    }

    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)

    const pt = clientToPagePoint(e.clientX, e.clientY)
    pt.t = Date.now()

    // 1. Click-Lock Mode handling:
    // If click-lock is enabled and we are ALREADY drawing, this click finishes the stroke!
    if (clickLockEnabled && isClickLockDrawing) {
      finishCurrentDrawing()
      return
    }

    // 2. Select Mode:
    if (mode === 'select') {
      // Hit test existing objects (top-most first)
      const sorted = [...(page?.objects || [])].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0))
      const hit = sorted.find(obj => hitTestObject(pt, obj, 8 / zoom))

      if (hit) {
        if (!selectedObjectIds.includes(hit.id)) {
          if (e.shiftKey) {
            selectObjects([...selectedObjectIds, hit.id])
          } else {
            selectObjects([hit.id])
          }
        }
        isDraggingSelectionRef.current = true
        dragStartPosRef.current = pt
        initialObjectPositionsRef.current.clear()

        const currentSelected = selectedObjectIds.includes(hit.id) ? selectedObjectIds : [hit.id]
        for (const id of currentSelected) {
          const obj = page?.objects.find(o => o.id === id)
          if (obj) {
            initialObjectPositionsRef.current.set(id, {
              x: obj.transform?.x || 0,
              y: obj.transform?.y || 0
            })
          }
        }
      } else {
        // Clicked on empty space -> start marquee selection box
        if (!e.shiftKey) clearSelection()
        selectionBoxRef.current = { startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y }
      }
      return
    }

    // 3. Draw Mode / Eraser / Shapes:
    if (mode === 'draw') {
      isPointerDownRef.current = true
      if (clickLockEnabled) {
        setIsClickLockDrawing(true)
      }

      // Stroke / Precise Eraser
      if (drawTool === 'eraser-stroke' || drawTool === 'eraser-precise' || isCtrlDownRef.current) {
        handleEraser(pt)
        return
      }

      // Text box creation
      if (drawTool === 'textbox') {
        const newTextBox: PageObject = {
          id: `textbox-${Date.now()}`,
          kind: 'textbox',
          x: pt.x,
          y: pt.y,
          width: 200,
          height: 80,
          text: 'Double click to edit text',
          fontSize: 16,
          fontFamily: 'Inter, sans-serif',
          color: color,
          transform: { x: 0, y: 0 },
          zIndex: Date.now()
        }
        addObject(newTextBox)
        isPointerDownRef.current = false
        setIsClickLockDrawing(false)
        return
      }

      // Sticky note creation
      if (drawTool === 'sticky') {
        const newSticky: PageObject = {
          id: `sticky-${Date.now()}`,
          kind: 'sticky',
          x: pt.x,
          y: pt.y,
          width: 180,
          height: 180,
          text: 'New note...',
          color: '#fef08a',
          transform: { x: 0, y: 0 },
          zIndex: Date.now()
        }
        addObject(newSticky)
        isPointerDownRef.current = false
        setIsClickLockDrawing(false)
        return
      }

      // Stamp tool
      if (drawTool === 'stamp') {
        const newStamp: PageObject = {
          id: `stamp-${Date.now()}`,
          kind: 'stamp',
          stampType: 'check',
          x: pt.x,
          y: pt.y,
          size: 32,
          color: color,
          transform: { x: 0, y: 0 },
          zIndex: Date.now()
        }
        addObject(newStamp)
        isPointerDownRef.current = false
        setIsClickLockDrawing(false)
        return
      }

      // Copy region tool
      if (drawTool === 'copy-region') {
        selectionBoxRef.current = { startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y }
        return
      }

      // Start drawing stroke / shape
      pt.p = 0.5
      livePointsRef.current = [pt]
      rawPointsRef.current = [pt]
      lazyBrushRef.current.start(pt.x, pt.y)

      // Start shape snap hold timer if enabled
      if (shapeSnapping && !drawTool.startsWith('shape-')) {
        dwellDetectorRef.current.reset()
        updateShapeSnapDwell(e.clientX, e.clientY)
      }
    }
  }

  // Pointer Move handler
  const handlePointerMove = (e: React.PointerEvent) => {
    const pt = clientToPagePoint(e.clientX, e.clientY)
    pt.t = Date.now()
    setCursorPos({ x: e.clientX, y: e.clientY, visible: true })

    // Pan handling
    if (lastPanPointRef.current) {
      const dx = e.clientX - lastPanPointRef.current.x
      const dy = e.clientY - lastPanPointRef.current.y
      setPan(panX + dx, panY + dy)
      lastPanPointRef.current = { x: e.clientX, y: e.clientY }
      return
    }

    // Dragging selected objects
    if (isDraggingSelectionRef.current && dragStartPosRef.current) {
      const dx = pt.x - dragStartPosRef.current.x
      const dy = pt.y - dragStartPosRef.current.y
      for (const id of selectedObjectIds) {
        const init = initialObjectPositionsRef.current.get(id)
        if (init) {
          updateObject(id, {
            transform: { x: init.x + dx, y: init.y + dy }
          })
        }
      }
      return
    }

    // Marquee selection box / Copy region
    if (selectionBoxRef.current) {
      selectionBoxRef.current.currX = pt.x
      selectionBoxRef.current.currY = pt.y
      redrawOverlay()
      return
    }

    // Drawing
    const isDrawingActive = isPointerDownRef.current || (clickLockEnabled && isClickLockDrawing)
    if (!isDrawingActive) return

    // Eraser while dragging
    if (drawTool === 'eraser-stroke' || drawTool === 'eraser-precise' || isCtrlDownRef.current) {
      handleEraser(pt)
      return
    }

    // Capture coalesced events for trackpad precision
    const coalescedEvents = (e.nativeEvent as any).getCoalescedEvents?.() || [e.nativeEvent]
    for (const ce of coalescedEvents) {
      const coalescedPt = clientToPagePoint(ce.clientX, ce.clientY)
      coalescedPt.t = Date.now()

      // Calculate simulated pressure from velocity
      const prevPt = livePointsRef.current[livePointsRef.current.length - 1] || null
      coalescedPt.p = calculateSimulatedPressure(prevPt, coalescedPt)

      rawPointsRef.current.push(coalescedPt)

      // Apply LazyBrush if rope is configured
      const { brush } = lazyBrushRef.current.update(coalescedPt.x, coalescedPt.y)
      const smoothedPt: Point = { x: brush.x, y: brush.y, t: coalescedPt.t, p: coalescedPt.p }
      livePointsRef.current.push(smoothedPt)
    }

    // Update dwell detector on movement — only snaps after 0.75s stationary
    if (shapeSnapping && !drawTool.startsWith('shape-')) {
      updateShapeSnapDwell(e.clientX, e.clientY)
    }

    // Render live stroke / shape on liveCanvas
    renderLiveCanvas()
  }

  // Pointer Up handler
  const handlePointerUp = (e: React.PointerEvent) => {
    // End panning
    if (lastPanPointRef.current) {
      lastPanPointRef.current = null
      return
    }

    // End dragging selection
    if (isDraggingSelectionRef.current) {
      isDraggingSelectionRef.current = false
      dragStartPosRef.current = null
      return
    }

    // End marquee selection box
    if (selectionBoxRef.current) {
      const box = selectionBoxRef.current
      selectionBoxRef.current = null
      redrawOverlay()

      if (drawTool === 'copy-region') {
        // Execute copy region
        handleCopyRegion(box)
        return
      }

      // Marquee select objects inside box
      const minX = Math.min(box.startX, box.currX)
      const maxX = Math.max(box.startX, box.currX)
      const minY = Math.min(box.startY, box.currY)
      const maxY = Math.max(box.startY, box.currY)

      const matchedIds: string[] = []
      for (const obj of page?.objects || []) {
        const bbox = getObjectBoundingBox(obj)
        if (bbox.minX >= minX && bbox.maxX <= maxX && bbox.minY >= minY && bbox.maxY <= maxY) {
          matchedIds.push(obj.id)
        }
      }
      selectObjects(matchedIds)
      return
    }

    // In Click-Lock mode, releasing the pointer DOES NOT finish the stroke.
    // The stroke stays active until the next click or Enter!
    if (clickLockEnabled) {
      return
    }

    // Standard drawing finish
    if (isPointerDownRef.current) {
      finishCurrentDrawing()
    }
  }

  // Render live stroke or shape preview onto liveCanvas
  const renderLiveCanvas = () => {
    const liveCanvas = liveCanvasRef.current
    if (!liveCanvas) return
    const ctx = liveCanvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, pageWidth, pageHeight)

    const points = livePointsRef.current
    if (points.length === 0) return

    // If recognized shape preview exists, render that
    if (recognizedShapePreviewRef.current) {
      const preview = recognizedShapePreviewRef.current
      const top = preview.candidates?.[0] || (preview as any)
      renderPageObject(ctx, {
        id: 'preview',
        kind: 'shape',
        shapeType: top.shapeType as any,
        x: top.x,
        y: top.y,
        width: top.width,
        height: top.height,
        points: top.points,
        strokeColor: color,
        strokeWidth: brushSize,
        fillColor: 'transparent',
        opacity: 0.85,
        transform: { x: 0, y: 0 },
        zIndex: 9999
      })
      return
    }

    // Live shape tool preview
    if (drawTool.startsWith('shape-')) {
      const shapeType = drawTool.replace('shape-', '') as any
      const start = points[0]
      const end = points[points.length - 1]
      let w = end.x - start.x
      let h = end.y - start.y

      if (isShiftDownRef.current && (shapeType === 'rect' || shapeType === 'roundedRect' || shapeType === 'ellipse')) {
        const side = Math.max(Math.abs(w), Math.abs(h))
        w = w >= 0 ? side : -side
        h = h >= 0 ? side : -side
      }

      renderPageObject(ctx, {
        id: 'live-shape',
        kind: 'shape',
        shapeType,
        x: shapeType === 'line' || shapeType === 'arrow' ? start.x : Math.min(start.x, start.x + w),
        y: shapeType === 'line' || shapeType === 'arrow' ? start.y : Math.min(start.y, start.y + h),
        width: shapeType === 'line' || shapeType === 'arrow' ? w : Math.abs(w),
        height: shapeType === 'line' || shapeType === 'arrow' ? h : Math.abs(h),
        strokeColor: color,
        strokeWidth: brushSize,
        fillColor: 'transparent',
        opacity: 0.7,
        transform: { x: 0, y: 0 },
        zIndex: 9999
      })
      return
    }

    // Live pen / highlighter stroke preview
    renderPageObject(ctx, {
      id: 'live-stroke',
      kind: 'stroke',
      tool: drawTool as any,
      points,
      color,
      width: brushSize,
      opacity: drawTool === 'highlighter' ? 0.45 : opacity,
      smoothing: stabilization,
      blend: drawTool === 'highlighter' ? 'multiply' : 'normal',
      transform: { x: 0, y: 0 },
      zIndex: 9999
    })
  }

  // Eraser handler (stroke or precise)
  const handleEraser = (pt: { x: number; y: number }) => {
    if (!page) return
    const eraserRadius = Math.max(12, brushSize * 2)

    if (drawTool === 'eraser-stroke' || isCtrlDownRef.current) {
      // Stroke eraser: removes whole strokes
      const hit = page.objects.find(obj => hitTestObject(pt, obj, eraserRadius))
      if (hit) {
        useAppStore.getState().executeCommand({
          description: `Erase object ${hit.id}`,
          apply: () => {
            const cur = useAppStore.getState().activeNote
            if (!cur) return
            const pages = [...cur.pages]
            pages[activePageIndex] = {
              ...pages[activePageIndex],
              objects: pages[activePageIndex].objects.filter(o => o.id !== hit.id)
            }
            useAppStore.setState({ activeNote: { ...cur, pages } })
          },
          revert: () => {
            const cur = useAppStore.getState().activeNote
            if (!cur) return
            const pages = [...cur.pages]
            pages[activePageIndex] = {
              ...pages[activePageIndex],
              objects: [...pages[activePageIndex].objects, hit]
            }
            useAppStore.setState({ activeNote: { ...cur, pages } })
          }
        })
      }
    } else if (drawTool === 'eraser-precise') {
      // Precise eraser: splits strokes
      for (const obj of page.objects) {
        if (obj.kind === 'stroke') {
          const splitResult = splitStroke(obj, pt, eraserRadius)
          if (splitResult.length !== 1 || splitResult[0] !== obj) {
            // Replaced
            const remaining = page.objects.filter(o => o.id !== obj.id)
            useAppStore.setState({
              activeNote: {
                ...activeNote!,
                pages: activeNote!.pages.map((p, idx) =>
                  idx === activePageIndex ? { ...p, objects: [...remaining, ...splitResult] } : p
                )
              }
            })
            break
          }
        }
      }
    }
  }

  // Shape snapping "hold to perfect" — anchor-based dwell detection (0.75 s)
  // Non-negotiable: Pointer speed < 8 px/s for >= 350 ms, fidelity gate pass AND confidence >= 0.80
  const updateShapeSnapDwell = (clientX: number, clientY: number) => {
    if (!shapeSnapping || !isPenTool(drawTool) || clickLockEnabled) return

    const anchorReset = dwellDetectorRef.current.move(clientX, clientY)

    // Only restart the countdown when the pointer genuinely moved (>6 px from anchor)
    if (!anchorReset) return

    if (shapeSnapTimerRef.current) {
      clearTimeout(shapeSnapTimerRef.current)
    }

    const delay = settings.shapeSnapDelay || 450
    shapeSnapTimerRef.current = setTimeout(() => {
      if (!dwellDetectorRef.current.isDwelling()) return
      if (!isPenTool(drawTool)) return
      if (livePointsRef.current.length < 5) return

      // Conservative hold-still check: pointer speed < 8 px/s for >= 350ms
      if (!holdStillDetector(livePointsRef.current, 350, 8)) {
        return
      }

      const profile = mode === 'annotate' ? PROFILES.annotate : PROFILES.draw
      const res = recognize(livePointsRef.current, profile)
      if (res && res.confidence >= 0.55 && res.candidates.length > 0) {
        recognizedShapePreviewRef.current = res
        if (res.debugInfo) setLastDebugInfo(res.debugInfo)
        renderLiveCanvas()
        setStatusMessage(`Snapped to ${res.shape}! Release to confirm or keep original.`)
      } else {
        setStatusMessage('Not sure, kept your drawing. Hold longer to snap, or pick a shape.')
      }
    }, delay)
  }

  // Copy Region handler
  const handleCopyRegion = async (box: { startX: number; startY: number; currX: number; currY: number }) => {
    const minX = Math.min(box.startX, box.currX)
    const maxX = Math.max(box.startX, box.currX)
    const minY = Math.min(box.startY, box.currY)
    const maxY = Math.max(box.startY, box.currY)
    const w = maxX - minX
    const h = maxY - minY

    if (w < 10 || h < 10) return

    const offscreen = document.createElement('canvas')
    const scale = settings.copyResolution || 2
    offscreen.width = w * scale
    offscreen.height = h * scale
    const ctx = offscreen.getContext('2d')
    if (!ctx) return

    ctx.scale(scale, scale)
    ctx.translate(-minX, -minY)

    // Render background
    if (bgCanvasRef.current) {
      ctx.drawImage(bgCanvasRef.current, 0, 0)
    }
    // Render ink
    if (inkCanvasRef.current) {
      ctx.drawImage(inkCanvasRef.current, 0, 0)
    }

    await copyObjectsToClipboard([], offscreen)
    setStatusMessage('Region copied to Windows clipboard as PNG!')
  }

  // Keyboard events (shortcuts & modifiers)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key === 'Shift') isShiftDownRef.current = true
      if (e.key === 'Control') isCtrlDownRef.current = true
      if (e.key === 'Alt') isAltDownRef.current = true
      if (e.code === 'Space') {
        isSpaceDownRef.current = true
      }

      // Escape cancels live drawing
      if (e.key === 'Escape') {
        livePointsRef.current = []
        rawPointsRef.current = []
        lazyBrushRef.current.reset()
        setIsClickLockDrawing(false)
        isPointerDownRef.current = false
        const liveCanvas = liveCanvasRef.current
        liveCanvas?.getContext('2d')?.clearRect(0, 0, pageWidth, pageHeight)
        setStatusMessage('Drawing canceled')
      }

      // Enter finishes click-lock drawing
      if (e.key === 'Enter' && clickLockEnabled && isClickLockDrawing) {
        finishCurrentDrawing()
      }

      // Shortcuts
      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault()
        setShowDevOverlay(prev => !prev)
        setStatusMessage('Toggled Recognizer Dev HUD')
      } else if (e.ctrlKey && e.key === 'y') {
        e.preventDefault()
        redo()
      } else if (e.ctrlKey && (e.key === '=' || e.key === '+')) {
        e.preventDefault()
        setZoom(zoom * 1.2)
      } else if (e.ctrlKey && e.key === '-') {
        e.preventDefault()
        setZoom(zoom / 1.2)
      } else if (e.ctrlKey && e.key === '0') {
        e.preventDefault()
        useAppStore.getState().fitToPage()
      } else if (e.ctrlKey && e.key === '1') {
        e.preventDefault()
        useAppStore.getState().resetZoom()
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedObjectIds.length > 0) {
          e.preventDefault()
          deleteSelectedObjects()
        }
      } else if (e.key === 'l' || e.key === 'L') {
        useAppStore.getState().toggleClickLock()
      } else if (e.key >= '1' && e.key <= '9') {
        applyPreset(parseInt(e.key, 10) - 1)
      } else if (e.key === '[') {
        useAppStore.getState().setBrushSize(Math.max(1, brushSize - 2))
      } else if (e.key === ']') {
        useAppStore.getState().setBrushSize(Math.min(50, brushSize + 2))
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') isShiftDownRef.current = false
      if (e.key === 'Control') isCtrlDownRef.current = false
      if (e.key === 'Alt') isAltDownRef.current = false
      if (e.code === 'Space') isSpaceDownRef.current = false
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [
    clickLockEnabled,
    isClickLockDrawing,
    finishCurrentDrawing,
    undo,
    redo,
    zoom,
    setZoom,
    brushSize,
    selectedObjectIds,
    deleteSelectedObjects,
    applyPreset,
    setIsClickLockDrawing,
    setStatusMessage,
    pageWidth,
    pageHeight
  ])

  // Trackpad Pinch and Two-finger Pan via Wheel event
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    if (e.ctrlKey) {
      // Precision Touchpad Pinch-to-zoom
      const zoomFactor = e.deltaY < 0 ? 1.05 : 0.95
      const newZoom = Math.min(8, Math.max(0.1, zoom * zoomFactor))

      const rect = containerRef.current?.getBoundingClientRect()
      if (rect) {
        const mouseX = e.clientX - rect.left
        const mouseY = e.clientY - rect.top
        const newPanX = mouseX - (mouseX - panX) * (newZoom / zoom)
        const newPanY = mouseY - (mouseY - panY) * (newZoom / zoom)
        setPan(newPanX, newPanY)
      }
      setZoom(newZoom)
    } else {
      // Two-finger scroll = pan
      setPan(panX - e.deltaX, panY - e.deltaY)
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-950 cursor-crosshair select-none"
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => setCursorPos(prev => ({ ...prev, visible: false }))}
      onWheel={handleWheel}
      onDoubleClick={(e) => {
        const pt = clientToPagePoint(e.clientX, e.clientY)
        const sorted = [...(page?.objects || [])].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0))
        const hit = sorted.find(obj => hitTestObject(pt, obj, 8 / zoom))
        if (hit && hit.kind === 'shape') {
          const text = window.prompt('Enter text to display inside shape:', hit.text || '')
          if (text !== null) {
            updateObject(hit.id, { text })
          }
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        useAppStore.getState().setRadialMenu({ open: true, x: e.clientX, y: e.clientY })
      }}
    >
      {/* Canvas World transformed by zoom and pan */}
      <div
        className="absolute origin-top-left shadow-2xl transition-transform duration-75"
        style={{
          width: pageWidth,
          height: pageHeight,
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`
        }}
      >
        {/* Layer 1: Background Canvas */}
        <canvas
          ref={bgCanvasRef}
          className="absolute top-0 left-0 pointer-events-none"
          width={pageWidth}
          height={pageHeight}
        />

        {/* Layer 2: Committed Ink Canvas */}
        <canvas
          ref={inkCanvasRef}
          className="absolute top-0 left-0 pointer-events-none"
          width={pageWidth}
          height={pageHeight}
        />

        {/* Layer 3: Live Canvas (active stroke / shape preview) */}
        <canvas
          ref={liveCanvasRef}
          className="absolute top-0 left-0 pointer-events-none"
          width={pageWidth}
          height={pageHeight}
        />

        {/* Layer 4: Overlay Canvas (selection bounding box, handles) */}
        <canvas
          ref={overlayCanvasRef}
          className="absolute top-0 left-0 pointer-events-none"
          width={pageWidth}
          height={pageHeight}
        />
      </div>

      {/* Trackpad Precision Cursor & Click-lock Pulsing Indicator */}
      {cursorPos.visible && (
        <div
          className="pointer-events-none fixed z-50 transform -translate-x-1/2 -translate-y-1/2 transition-none"
          style={{
            left: cursorPos.x,
            top: cursorPos.y
          }}
        >
          {/* Brush circle */}
          <div
            className={`rounded-full border transition-transform ${
              isClickLockDrawing ? 'animate-ping border-blue-500 bg-blue-500/20' : 'border-slate-800 dark:border-slate-200'
            }`}
            style={{
              width: Math.max(8, brushSize * zoom),
              height: Math.max(8, brushSize * zoom),
              borderColor: color
            }}
          />
          {/* Center precision dot */}
          <div
            className="w-1.5 h-1.5 bg-red-500 rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
          />
        </div>
      )}
      {/* Recognizer Dev HUD Overlay (Toggle with Ctrl+Shift+D) */}
      {showDevOverlay && lastDebugInfo && (
        <div className="fixed top-14 right-4 z-50 bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-3 text-[11px] font-mono text-slate-200 shadow-2xl w-72 pointer-events-none select-none">
          <div className="flex items-center justify-between font-bold text-sky-400 border-b border-slate-800 pb-1 mb-2">
            <span>RECOGNIZER DEV HUD</span>
            <span className="text-[9px] text-slate-500">Ctrl+Shift+D</span>
          </div>
          <div className="grid grid-cols-2 gap-1 mb-2">
            <div>Corners: <span className="text-amber-300 font-bold">{lastDebugInfo.corners}</span></div>
            <div>Diag: <span className="text-white">{Math.round(lastDebugInfo.diag)}px</span></div>
            <div>Length: <span className="text-white">{Math.round(lastDebugInfo.rawL)}px</span></div>
            <div>Ratio: <span className="text-white">{(lastDebugInfo.bbox.w / Math.max(1, lastDebugInfo.bbox.h)).toFixed(2)}</span></div>
          </div>
          <div className="text-[10px] text-slate-400 mb-1">CANDIDATES:</div>
          <div className="space-y-0.5 mb-2">
            {lastDebugInfo.candidates.map((c, i) => (
              <div key={i} className="flex justify-between bg-slate-900/60 px-1.5 py-0.5 rounded text-[10px]">
                <span className="capitalize text-slate-300">{c.type}</span>
                <span className="text-emerald-400">{Math.round(c.confidence * 100)}%</span>
              </div>
            ))}
          </div>
          <div className="text-[10px] text-emerald-400">PASSED: {lastDebugInfo.passedTests.join(', ') || 'None'}</div>
        </div>
      )}
    </div>
  )
}
