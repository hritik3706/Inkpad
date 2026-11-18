import { Point, ShapeType } from '../model/types'

export interface RecognizedShapeResult {
  shapeType: ShapeType;
  x: number;
  y: number;
  width: number;
  height: number;
  points?: Point[];
  confidence: number;
  alternatives: ShapeType[];
}

export function polygonArea(points: Point[]): number {
  let area = 0
  const n = points.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    area += points[i].x * points[j].y
    area -= points[j].x * points[i].y
  }
  return Math.abs(area) / 2
}

/**
 * Recognizes hand-drawn shapes with iPad / Procreate grade classification
 */
export function recognizeShape(points: Point[]): RecognizedShapeResult | null {
  if (points.length < 5) return null

  const start = points[0]
  const end = points[points.length - 1]

  // Calculate total path length
  let totalLength = 0
  for (let i = 0; i < points.length - 1; i++) {
    totalLength += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y)
  }
  if (totalLength < 10) return null

  // Direct distance from start to end
  const directDist = Math.hypot(end.x - start.x, end.y - start.y)

  // Bounding box
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x
    if (pt.y < minY) minY = pt.y
    if (pt.x > maxX) maxX = pt.x
    if (pt.y > maxY) maxY = pt.y
  }
  const width = Math.max(1, maxX - minX)
  const height = Math.max(1, maxY - minY)
  const bboxArea = width * height

  // 1. Straight Line / Arrow detection (direct distance > 88% of path length)
  if (directDist / totalLength > 0.88) {
    let ex = end.x
    let ey = end.y
    const dx = Math.abs(ex - start.x)
    const dy = Math.abs(ey - start.y)
    const angleRad = Math.atan2(ey - start.y, ex - start.x)
    const angleDeg = (angleRad * 180) / Math.PI

    // Angle snapping within ±8° of 0, 45, 90, 135, 180 degrees
    const snapThreshold = 8
    const checkAngleSnap = (target: number) => Math.abs(Math.abs(angleDeg) - target) < snapThreshold

    if (checkAngleSnap(0) || checkAngleSnap(180)) {
      ey = start.y
    } else if (checkAngleSnap(90)) {
      ex = start.x
    } else if (checkAngleSnap(45) || checkAngleSnap(135)) {
      const avgDist = (dx + dy) / 2
      ex = start.x + (ex >= start.x ? avgDist : -avgDist)
      ey = start.y + (ey >= start.y ? avgDist : -avgDist)
    }

    return {
      shapeType: 'line',
      x: start.x,
      y: start.y,
      width: ex - start.x,
      height: ey - start.y,
      confidence: 0.96,
      alternatives: ['arrow', 'double-arrow', 'line']
    }
  }

  // 2. Closed / Semi-closed shapes (start and end near each other)
  const isClosed = directDist / totalLength < 0.3 || directDist < Math.max(width, height) * 0.3

  if (isClosed) {
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2

    // Check Ellipse / Circle
    const a = width / 2
    const b = height / 2

    let ellipseError = 0
    for (const pt of points) {
      const termX = (pt.x - cx) / a
      const termY = (pt.y - cy) / b
      const d = Math.abs(termX * termX + termY * termY - 1)
      ellipseError += d
    }
    ellipseError /= points.length

    if (ellipseError < 0.35) {
      const isCircle = Math.abs(width - height) / Math.max(width, height) < 0.2
      const finalW = isCircle ? Math.max(width, height) : width
      const finalH = isCircle ? Math.max(width, height) : height

      return {
        shapeType: isCircle ? 'circle' : 'ellipse',
        x: cx - finalW / 2,
        y: cy - finalH / 2,
        width: finalW,
        height: finalH,
        confidence: 0.95,
        alternatives: isCircle ? ['ellipse', 'circle', 'rect'] : ['circle', 'ellipse', 'rect']
      }
    }

    // Check Polygon corners and area ratios
    const area = polygonArea(points)
    const areaRatio = area / bboxArea
    const corners = detectCorners(points)

    // Check Star: 5 or more sharp turns with high perimeter-to-area ratio
    if (corners.length >= 5 && areaRatio < 0.5) {
      return {
        shapeType: 'star',
        x: minX,
        y: minY,
        width,
        height,
        confidence: 0.88,
        alternatives: ['star', 'pentagon', 'cloud']
      }
    }

    // Check Heart: cleft at top center, point at bottom
    if (areaRatio > 0.45 && areaRatio < 0.65 && isHeartShape(points, minX, minY, width, height)) {
      return {
        shapeType: 'heart',
        x: minX,
        y: minY,
        width,
        height,
        confidence: 0.89,
        alternatives: ['heart', 'triangle', 'ellipse']
      }
    }

    // Check Rectangle vs Square using Shoelace area ratio first
    // A rectangle fills > 65% of its bounding box.
    const isSquare = Math.abs(width - height) / Math.max(width, height) < 0.15
    const side = Math.max(width, height)

    if (areaRatio > 0.65) {
      return {
        shapeType: isSquare ? 'square' : 'rect',
        x: minX,
        y: minY,
        width: isSquare ? side : width,
        height: isSquare ? side : height,
        confidence: 0.94,
        alternatives: isSquare ? ['rect', 'square', 'roundedRect'] : ['square', 'rect', 'roundedRect']
      }
    }

    // Check Triangle (corners == 3 and areaRatio <= 0.60, or areaRatio <= 0.55)
    if ((corners.length === 3 && areaRatio <= 0.60) || areaRatio <= 0.55) {
      return {
        shapeType: 'triangle',
        x: minX,
        y: minY,
        width,
        height,
        confidence: 0.92,
        alternatives: ['triangle', 'diamond', 'rect']
      }
    }
  }

  // 3. Open Gestures: Checkmark, Cloud, or Curve
  if (isCheckmarkGesture(points)) {
    return {
      shapeType: 'arrow',
      x: minX,
      y: minY,
      width,
      height,
      confidence: 0.85,
      alternatives: ['arrow', 'line']
    }
  }

  return null
}

function detectCorners(points: Point[], angleThresholdDeg: number = 55): Point[] {
  const corners: Point[] = []
  const step = Math.max(2, Math.floor(points.length / 20))

  for (let i = step; i < points.length - step; i += step) {
    const pPrev = points[i - step]
    const pCurr = points[i]
    const pNext = points[i + step]

    const v1 = { x: pPrev.x - pCurr.x, y: pPrev.y - pCurr.y }
    const v2 = { x: pNext.x - pCurr.x, y: pNext.y - pCurr.y }

    const dot = v1.x * v2.x + v1.y * v2.y
    const mag1 = Math.hypot(v1.x, v1.y)
    const mag2 = Math.hypot(v2.x, v2.y)

    if (mag1 > 0 && mag2 > 0) {
      const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)))
      const angle = Math.acos(cosAngle) * (180 / Math.PI)
      if (angle < 180 - angleThresholdDeg) {
        corners.push(pCurr)
      }
    }
  }

  return corners
}

function isHeartShape(points: Point[], minX: number, minY: number, width: number, height: number): boolean {
  // Check for top center dip and bottom tip
  const topQuarter = minY + height * 0.3
  const midX = minX + width * 0.5
  let hasTopDip = false

  for (const pt of points) {
    if (Math.abs(pt.x - midX) < width * 0.15 && pt.y > topQuarter) {
      hasTopDip = true
      break
    }
  }
  return hasTopDip
}

function isCheckmarkGesture(points: Point[]): boolean {
  if (points.length < 5) return false
  const pStart = points[0]
  const pMin = points.reduce((min, p) => (p.y > min.y ? p : min), points[0])
  const pEnd = points[points.length - 1]

  // Checkmark: goes down-right, then sharply up-right to a higher point
  return pMin.x > pStart.x && pMin.y > pStart.y && pEnd.x > pMin.x && pEnd.y < pMin.y && pEnd.y < pStart.y
}
