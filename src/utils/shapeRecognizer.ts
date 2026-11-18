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
 * Recognizes hand-drawn shapes.
 * Points are the raw/lightly-smoothed stroke points (not over-smoothed).
 */
export function recognizeShape(points: Point[]): RecognizedShapeResult | null {
  if (points.length < 5) return null

  // Resample to 64 evenly-spaced points for consistent analysis
  const sampled = resample(points, 64)
  if (sampled.length < 5) return null

  const start = sampled[0]
  const end = sampled[sampled.length - 1]

  // Total path length
  let totalLength = 0
  for (let i = 0; i < sampled.length - 1; i++) {
    totalLength += Math.hypot(sampled[i + 1].x - sampled[i].x, sampled[i + 1].y - sampled[i].y)
  }
  if (totalLength < 10) return null

  // Direct start→end distance
  const directDist = Math.hypot(end.x - start.x, end.y - start.y)

  // Bounding box
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const pt of sampled) {
    if (pt.x < minX) minX = pt.x
    if (pt.y < minY) minY = pt.y
    if (pt.x > maxX) maxX = pt.x
    if (pt.y > maxY) maxY = pt.y
  }
  const width = Math.max(1, maxX - minX)
  const height = Math.max(1, maxY - minY)
  const bboxArea = width * height

  // ── 1. Straight Line / Arrow ──────────────────────────────────────────────
  // straightness: direct / total > 0.88
  if (directDist / totalLength > 0.88) {
    let ex = end.x, ey = end.y
    const dx = Math.abs(ex - start.x)
    const dy = Math.abs(ey - start.y)
    const angleDeg = Math.atan2(ey - start.y, ex - start.x) * 180 / Math.PI
    const snap = 8
    const near = (a: number, b: number) => Math.abs(Math.abs(a) - b) < snap

    if (near(angleDeg, 0) || near(angleDeg, 180)) {
      ey = start.y
    } else if (near(angleDeg, 90)) {
      ex = start.x
    } else if (near(angleDeg, 45) || near(angleDeg, 135)) {
      const avg = (dx + dy) / 2
      ex = start.x + (ex >= start.x ? avg : -avg)
      ey = start.y + (ey >= start.y ? avg : -avg)
    }

    return {
      shapeType: 'line',
      x: start.x, y: start.y,
      width: ex - start.x, height: ey - start.y,
      confidence: 0.96,
      alternatives: ['arrow', 'double-arrow', 'line']
    }
  }

  // ── 2. Closed shape detection ─────────────────────────────────────────────
  // "Closed" = end is near start OR the stroke loops back close to start.
  // Use a generous threshold: either directDist is small relative to bbox diagonal,
  // or the stroke's end comes within 20% of total length back to start.
  const bboxDiag = Math.hypot(width, height)
  const isClosed =
    directDist < bboxDiag * 0.35 ||                    // end near start
    directDist / totalLength < 0.25                    // very circular path

  if (isClosed) {
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    const area = polygonArea(sampled)
    const areaRatio = area / bboxArea

    // ── Rectangle / Square ────────────────────────────────────────────────
    // Detect corners first — rectangles have ~4 sharp corners
    const corners = detectCorners(sampled, 50)
    const isSquareAspect = Math.abs(width - height) / Math.max(width, height) < 0.15
    const side = Math.max(width, height)

    // Corner-based rect detection: 3–5 detected corners AND fills most of bbox
    if (corners.length >= 3 && corners.length <= 6 && areaRatio > 0.45) {
      // Distinguish from triangle: triangles have exactly 3 corners and lower fill
      const looksLikeTriangle = corners.length === 3 && areaRatio < 0.58
      if (!looksLikeTriangle) {
        return {
          shapeType: isSquareAspect ? 'square' : 'rect',
          x: minX, y: minY,
          width: isSquareAspect ? side : width,
          height: isSquareAspect ? side : height,
          confidence: 0.94,
          alternatives: isSquareAspect
            ? ['rect', 'square', 'roundedRect']
            : ['square', 'rect', 'roundedRect']
        }
      }
    }

    // ── Ellipse / Circle ──────────────────────────────────────────────────
    const a = width / 2
    const b = height / 2
    let ellipseError = 0
    for (const pt of sampled) {
      const tx = (pt.x - cx) / a
      const ty = (pt.y - cy) / b
      ellipseError += Math.abs(tx * tx + ty * ty - 1)
    }
    ellipseError /= sampled.length

    if (ellipseError < 0.35 && corners.length < 3) {
      const isCircle = Math.abs(width - height) / Math.max(width, height) < 0.2
      const fw = isCircle ? side : width
      const fh = isCircle ? side : height
      return {
        shapeType: isCircle ? 'circle' : 'ellipse',
        x: cx - fw / 2, y: cy - fh / 2,
        width: fw, height: fh,
        confidence: 0.95,
        alternatives: isCircle ? ['ellipse', 'circle', 'rect'] : ['circle', 'ellipse', 'rect']
      }
    }

    // ── Star ──────────────────────────────────────────────────────────────
    if (corners.length >= 5 && areaRatio < 0.50) {
      return {
        shapeType: 'star',
        x: minX, y: minY, width, height,
        confidence: 0.88,
        alternatives: ['star', 'pentagon', 'cloud']
      }
    }

    // ── Heart ─────────────────────────────────────────────────────────────
    if (areaRatio > 0.45 && areaRatio < 0.65 && isHeartShape(sampled, minX, minY, width, height)) {
      return {
        shapeType: 'heart',
        x: minX, y: minY, width, height,
        confidence: 0.89,
        alternatives: ['heart', 'triangle', 'ellipse']
      }
    }

    // ── Triangle ──────────────────────────────────────────────────────────
    if (corners.length === 3 || areaRatio <= 0.55) {
      return {
        shapeType: 'triangle',
        x: minX, y: minY, width, height,
        confidence: 0.92,
        alternatives: ['triangle', 'diamond', 'rect']
      }
    }

    // ── Fallback: high fill → rect ────────────────────────────────────────
    if (areaRatio > 0.55) {
      return {
        shapeType: isSquareAspect ? 'square' : 'rect',
        x: minX, y: minY,
        width: isSquareAspect ? side : width,
        height: isSquareAspect ? side : height,
        confidence: 0.80,
        alternatives: ['rect', 'square', 'ellipse']
      }
    }
  }

  // ── 3. Open gestures ─────────────────────────────────────────────────────
  if (isCheckmarkGesture(sampled)) {
    return {
      shapeType: 'arrow',
      x: minX, y: minY, width, height,
      confidence: 0.85,
      alternatives: ['arrow', 'line']
    }
  }

  return null
}

/**
 * Resample points to `n` evenly-spaced points along the path.
 */
function resample(points: Point[], n: number): Point[] {
  if (points.length <= n) return points

  // Calculate cumulative arc-lengths
  const lens: number[] = [0]
  for (let i = 1; i < points.length; i++) {
    lens.push(lens[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y))
  }
  const total = lens[lens.length - 1]
  if (total === 0) return points

  const result: Point[] = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const target = (i / (n - 1)) * total
    while (j < lens.length - 2 && lens[j + 1] < target) j++
    const t = lens[j + 1] > lens[j] ? (target - lens[j]) / (lens[j + 1] - lens[j]) : 0
    result.push({
      x: points[j].x + t * (points[j + 1].x - points[j].x),
      y: points[j].y + t * (points[j + 1].y - points[j].y),
    })
  }
  return result
}

/**
 * Detect sharp corners in a stroke. Returns corner points where the direction
 * changes by more than (180 - angleThresholdDeg) degrees.
 */
function detectCorners(points: Point[], angleThresholdDeg = 50): Point[] {
  const corners: Point[] = []
  // Use a window of ~8% of the stroke length for direction vectors
  const step = Math.max(2, Math.floor(points.length / 12))
  let lastCornerIdx = -step * 2

  for (let i = step; i < points.length - step; i++) {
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
      // Sharp corner: direction changes > angleThresholdDeg
      // Suppress if too close to previous corner (avoid double-counting)
      if (angle < 180 - angleThresholdDeg && i - lastCornerIdx > step) {
        corners.push(pCurr)
        lastCornerIdx = i
      }
    }
  }

  return corners
}

function isHeartShape(points: Point[], minX: number, minY: number, width: number, height: number): boolean {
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
  return pMin.x > pStart.x && pMin.y > pStart.y && pEnd.x > pMin.x && pEnd.y < pMin.y && pEnd.y < pStart.y
}
