import { PageObject, Point, Stroke } from '../model/types'

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function distSq(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
  const dx = p1.x - p2.x
  const dy = p1.y - p2.y
  return dx * dx + dy * dy
}

export function distToSegment(
  p: { x: number; y: number },
  v: { x: number; y: number },
  w: { x: number; y: number }
): number {
  const l2 = distSq(v, w)
  if (l2 === 0) return Math.sqrt(distSq(p, v))
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2
  t = Math.max(0, Math.min(1, t))
  return Math.sqrt(distSq(p, { x: v.x + t * (w.x - v.x), y: v.y + t * (w.y - v.y) }))
}

export function getStrokeBoundingBox(stroke: Stroke): BoundingBox {
  if (stroke.points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 }
  }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  const padding = (stroke.width || 2) / 2
  for (const pt of stroke.points) {
    const x = pt.x + (stroke.transform?.x || 0)
    const y = pt.y + (stroke.transform?.y || 0)
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }

  return {
    minX: minX - padding,
    minY: minY - padding,
    maxX: maxX + padding,
    maxY: maxY + padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2
  }
}

export function getObjectBoundingBox(obj: PageObject): BoundingBox {
  if (obj.kind === 'stroke') {
    return getStrokeBoundingBox(obj)
  }

  const tx = obj.transform?.x || 0
  const ty = obj.transform?.y || 0

  if (obj.kind === 'shape' || obj.kind === 'textbox' || obj.kind === 'sticky' || obj.kind === 'image') {
    const x = obj.x + tx
    const y = obj.y + ty
    const w = obj.width
    const h = obj.height
    return {
      minX: Math.min(x, x + w),
      minY: Math.min(y, y + h),
      maxX: Math.max(x, x + w),
      maxY: Math.max(y, y + h),
      width: Math.abs(w),
      height: Math.abs(h)
    }
  }

  if (obj.kind === 'stamp') {
    const x = obj.x + tx
    const y = obj.y + ty
    const s = obj.size
    return {
      minX: x - s / 2,
      minY: y - s / 2,
      maxX: x + s / 2,
      maxY: y + s / 2,
      width: s,
      height: s
    }
  }

  return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 }
}

export function hitTestObject(p: { x: number; y: number }, obj: PageObject, tolerance: number = 6): boolean {
  const bbox = getObjectBoundingBox(obj)
  if (
    p.x < bbox.minX - tolerance ||
    p.x > bbox.maxX + tolerance ||
    p.y < bbox.minY - tolerance ||
    p.y > bbox.maxY + tolerance
  ) {
    return false
  }

  if (obj.kind === 'stroke') {
    const tx = obj.transform?.x || 0
    const ty = obj.transform?.y || 0
    const localP = { x: p.x - tx, y: p.y - ty }
    const thresh = (obj.width / 2) + tolerance

    for (let i = 0; i < obj.points.length - 1; i++) {
      const d = distToSegment(localP, obj.points[i], obj.points[i + 1])
      if (d <= thresh) return true
    }
    return false
  }

  return true
}

export function pointInPolygon(point: { x: number; y: number }, polygon: { x: number; y: number }[]): boolean {
  if (polygon.length < 3) return false
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y
    const xj = polygon[j].x, yj = polygon[j].y

    const intersect = ((yi > point.y) !== (yj > point.y)) &&
      (point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi)
    if (intersect) inside = !inside
  }
  return inside
}

/**
 * Splits a stroke when precise eraser touches it.
 * Returns array of remaining strokes (can be 0, 1, or multiple).
 */
export function splitStroke(
  stroke: Stroke,
  eraserPos: { x: number; y: number },
  eraserRadius: number
): Stroke[] {
  const tx = stroke.transform?.x || 0
  const ty = stroke.transform?.y || 0
  const localEraser = { x: eraserPos.x - tx, y: eraserPos.y - ty }
  const totalRadius = eraserRadius + stroke.width / 2

  const segments: Point[][] = []
  let currentSegment: Point[] = []

  for (let i = 0; i < stroke.points.length; i++) {
    const pt = stroke.points[i]
    const d = Math.hypot(pt.x - localEraser.x, pt.y - localEraser.y)

    if (d > totalRadius) {
      currentSegment.push(pt)
    } else {
      if (currentSegment.length > 1) {
        segments.push(currentSegment)
      }
      currentSegment = []
    }
  }

  if (currentSegment.length > 1) {
    segments.push(currentSegment)
  }

  if (segments.length === 1 && segments[0].length === stroke.points.length) {
    return [stroke] // untouched
  }

  return segments.map((pts, idx) => ({
    ...stroke,
    id: `${stroke.id}-split-${idx}-${Date.now()}`,
    points: pts
  }))
}
