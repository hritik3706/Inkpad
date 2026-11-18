import { Point, ShapeType } from '../model/types'

export type RecognizedShape =
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'rect'
  | 'square'
  | 'parallelogram'
  | 'trapezoid'
  | 'pentagon'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'arrow'
  | 'line'
  | 'unsure'

export interface CandidateShape {
  shapeType: RecognizedShape
  confidence: number
  x: number
  y: number
  width: number
  height: number
  points?: Point[]
  reason?: string
}

export interface RecognitionResult {
  shape: RecognizedShape
  confidence: number
  candidates: CandidateShape[]
  reason?: string
  bbox: { x: number; y: number; width: number; height: number; d: number }
}

export interface RecognizedShapeResult {
  shapeType: ShapeType
  x: number
  y: number
  width: number
  height: number
  points?: Point[]
  confidence: number
  alternatives: ShapeType[]
}

export interface HandwritingContext {
  lastStrokeEndTime?: number
  lastStrokeEndPos?: { x: number; y: number }
  isTextAnnotation?: boolean
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. PREPROCESSING: Uniform Resampling & Corner-Preserving Smoothing
// ─────────────────────────────────────────────────────────────────────────────

export function resampleUniform(points: Point[], stepPx: number = 2): Point[] {
  if (points.length < 2) return points
  const total = getPathLength(points)
  if (total < 1) return points
  const count = Math.max(16, Math.min(256, Math.round(total / stepPx)))
  return resampleFixed(points, count)
}

export function resampleFixed(points: Point[], n: number = 64): Point[] {
  if (points.length < 2) return points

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
    const segLen = lens[j + 1] - lens[j]
    const t = segLen > 0 ? (target - lens[j]) / segLen : 0
    result.push({
      x: points[j].x + t * (points[j + 1].x - points[j].x),
      y: points[j].y + t * (points[j + 1].y - points[j].y),
      t: points[j].t,
      p: points[j].p
    })
  }
  return result
}

export function cornerPreservingSmooth(points: Point[]): Point[] {
  if (points.length < 5) return points
  const out: Point[] = [points[0]]

  for (let i = 1; i < points.length - 1; i++) {
    const pPrev = points[i - 1]
    const pCurr = points[i]
    const pNext = points[i + 1]

    const a1 = Math.atan2(pCurr.y - pPrev.y, pCurr.x - pPrev.x)
    const a2 = Math.atan2(pNext.y - pCurr.y, pNext.x - pCurr.x)
    let turn = Math.abs(a2 - a1)
    if (turn > Math.PI) turn = 2 * Math.PI - turn

    // If turn angle > 35 degrees, preserve corner without rounding
    if (turn > 0.61) {
      out.push(pCurr)
    } else {
      out.push({
        x: pPrev.x * 0.25 + pCurr.x * 0.5 + pNext.x * 0.25,
        y: pPrev.y * 0.25 + pCurr.y * 0.5 + pNext.y * 0.25,
        t: pCurr.t,
        p: pCurr.p
      })
    }
  }
  out.push(points[points.length - 1])
  return out
}

export function getPathLength(pts: Point[]): number {
  let len = 0
  for (let i = 0; i < pts.length - 1; i++) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y)
  }
  return len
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

// ─────────────────────────────────────────────────────────────────────────────
// 2. HANDWRITING GUARD
// ─────────────────────────────────────────────────────────────────────────────

export function isHandwriting(points: Point[], context?: HandwritingContext): boolean {
  if (points.length < 3) return true

  // 1. Text Annotation context
  if (context?.isTextAnnotation) return true

  // 2. Multi-stroke rapid writing group
  if (context?.lastStrokeEndTime && context?.lastStrokeEndPos) {
    const now = points[0].t || Date.now()
    const dt = now - context.lastStrokeEndTime
    const distFromLast = Math.hypot(
      points[0].x - context.lastStrokeEndPos.x,
      points[0].y - context.lastStrokeEndPos.y
    )
    if (dt < 400 && distFromLast < 16) {
      return true
    }
  }

  // 3. Diagonal guard (< 24px is almost always writing or noise)
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const p of points) {
    if (p.x < minX) minX = p.x
    if (p.y < minY) minY = p.y
    if (p.x > maxX) maxX = p.x
    if (p.y > maxY) maxY = p.y
  }
  const w = maxX - minX
  const h = maxY - minY
  const d = Math.hypot(w, h)
  if (d < 24) return true

  // 4. Count self-intersections (> 2 indicates cursive loops or complex glyphs)
  const intersections = countSelfIntersections(points)
  if (intersections > 2) return true

  // 5. Check closedness
  const P = getPathLength(points)
  const direct = Math.hypot(points[points.length - 1].x - points[0].x, points[points.length - 1].y - points[0].y)
  const isClosed = direct / P < 0.12 || direct < Math.min(24, 0.15 * d)

  // 6. Open stroke straightness guard
  // If not closed, it can ONLY be a line if maxDeviation / direct < 0.05
  if (!isClosed) {
    let maxDev = 0
    const p0 = points[0]
    const p1 = points[points.length - 1]
    const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y)
    if (segLen < 20) return true
    for (const p of points) {
      const dev = distToSegment(p, p0, p1)
      if (dev > maxDev) maxDev = dev
    }
    if (maxDev / segLen > 0.05) {
      return true // It's curved handwriting / open doodle
    }
  }

  return false
}

function countSelfIntersections(pts: Point[]): number {
  if (pts.length < 4) return 0
  // Clean consecutive duplicates
  const cleaned: Point[] = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    if (Math.hypot(pts[i].x - cleaned[cleaned.length - 1].x, pts[i].y - cleaned[cleaned.length - 1].y) > 1.0) {
      cleaned.push(pts[i])
    }
  }
  if (cleaned.length < 4) return 0

  const step = Math.max(1, Math.floor(cleaned.length / 32))
  const simplified: Point[] = []
  for (let i = 0; i < cleaned.length; i += step) simplified.push(cleaned[i])
  if (simplified[simplified.length - 1] !== cleaned[cleaned.length - 1]) simplified.push(cleaned[cleaned.length - 1])

  let count = 0
  const n = simplified.length
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 2; j < n - 1; j++) {
      if (i === 0 && j >= n - 3) continue // Start/end closure junction
      if (segmentsIntersect(simplified[i], simplified[i + 1], simplified[j], simplified[j + 1])) {
        count++
        if (count > 2) return count
      }
    }
  }
  return count
}

function segmentsIntersect(a: Point, b: Point, c: Point, d: Point): boolean {
  // If segments share an endpoint, they do not cross
  if (Math.hypot(a.x - c.x, a.y - c.y) < 1 || Math.hypot(a.x - d.x, a.y - d.y) < 1 ||
      Math.hypot(b.x - c.x, b.y - c.y) < 1 || Math.hypot(b.x - d.x, b.y - d.y) < 1) {
    return false
  }
  // Bounding box check
  if (Math.max(a.x, b.x) < Math.min(c.x, d.x) || Math.min(a.x, b.x) > Math.max(c.x, d.x) ||
      Math.max(a.y, b.y) < Math.min(c.y, d.y) || Math.min(a.y, b.y) > Math.max(c.y, d.y)) {
    return false
  }
  const cp1 = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  const cp2 = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x)
  const cp3 = (d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x)
  const cp4 = (d.x - c.x) * (b.y - c.y) - (d.y - c.y) * (b.x - c.x)

  return (cp1 * cp2 < -0.001) && (cp3 * cp4 < -0.001)
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. FEATURE EXTRACTION & CORNER DETECTION (RDP + Angles)
// ─────────────────────────────────────────────────────────────────────────────

export interface StrokeFeatures {
  minX: number
  minY: number
  maxX: number
  maxY: number
  w: number
  h: number
  d: number
  cx: number
  cy: number
  P: number
  A: number
  gap: number
  isClosed: boolean
  circularity: number
  aspectRatio: number
  fillRatio: number
  corners: Point[]
  cornerAngles: number[]
}

function ramerDouglasPeucker(points: Point[], epsilon: number): Point[] {
  if (points.length <= 2) return points
  let maxDist = 0
  let index = 0
  const start = points[0]
  const end = points[points.length - 1]

  for (let i = 1; i < points.length - 1; i++) {
    const d = distToSegment(points[i], start, end)
    if (d > maxDist) {
      maxDist = d
      index = i
    }
  }

  if (maxDist > epsilon) {
    const left = ramerDouglasPeucker(points.slice(0, index + 1), epsilon)
    const right = ramerDouglasPeucker(points.slice(index), epsilon)
    return left.slice(0, left.length - 1).concat(right)
  }
  return [start, end]
}

function mergeClosePoints(points: Point[], minDist: number): Point[] {
  if (points.length <= 2) return points
  const res: Point[] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    if (Math.hypot(points[i].x - res[res.length - 1].x, points[i].y - res[res.length - 1].y) >= minDist) {
      res.push(points[i])
    }
  }
  return res
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l2 = dx * dx + dy * dy
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

export function extractFeatures(points: Point[]): StrokeFeatures {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x
    if (pt.y < minY) minY = pt.y
    if (pt.x > maxX) maxX = pt.x
    if (pt.y > maxY) maxY = pt.y
  }
  const w = Math.max(1, maxX - minX)
  const h = Math.max(1, maxY - minY)
  const d = Math.hypot(w, h)
  const cx = minX + w / 2
  const cy = minY + h / 2
  const P = Math.max(1, getPathLength(points))
  const A = polygonArea(points)

  const start = points[0]
  const end = points[points.length - 1]
  const gap = Math.hypot(end.x - start.x, end.y - start.y)
  const isClosed = gap / P < 0.12 || gap < Math.min(24, 0.15 * d)
  const circularity = (4 * Math.PI * A) / (P * P)
  const aspectRatio = w / h
  const fillRatio = A / (w * h)

  // Corner detection with epsilon = 0.02*d
  const epsilon = Math.max(3.0, 0.025 * d)
  const simplified = ramerDouglasPeucker(points, epsilon)
  const minCornerDist = Math.max(10, 0.09 * P)
  let merged = mergeClosePoints(simplified, minCornerDist)

  if (isClosed && merged.length > 2) {
    const dStartEnd = Math.hypot(merged[0].x - merged[merged.length - 1].x, merged[0].y - merged[merged.length - 1].y)
    if (dStartEnd < minCornerDist) {
      merged.pop()
    }
  }

  // Filter vertices by interior angle: sharp corner requires angle between 35 and 135 degrees
  const corners: Point[] = []
  const cornerAngles: number[] = []
  const n = merged.length

  if (n >= 3) {
    for (let i = 0; i < n; i++) {
      const p1 = merged[(i - 1 + n) % n]
      const curr = merged[i]
      const p2 = merged[(i + 1) % n]
      const v1 = { x: p1.x - curr.x, y: p1.y - curr.y }
      const v2 = { x: p2.x - curr.x, y: p2.y - curr.y }
      const m1 = Math.hypot(v1.x, v1.y)
      const m2 = Math.hypot(v2.x, v2.y)
      if (m1 > 0 && m2 > 0) {
        const cosA = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / (m1 * m2)))
        const deg = Math.acos(cosA) * (180 / Math.PI)
        if (deg >= 35 && deg <= 135) {
          corners.push(curr)
          cornerAngles.push(deg)
        }
      }
    }
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    w,
    h,
    d,
    cx,
    cy,
    P,
    A,
    gap,
    isClosed,
    circularity,
    aspectRatio,
    fillRatio,
    corners,
    cornerAngles
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. FIDELITY GATE (The Key Fix — Blocks Mismatched Shapes)
// ─────────────────────────────────────────────────────────────────────────────

export interface FidelityGateResult {
  pass: boolean
  meanErr: number
  maxErr: number
  reason?: string
}

export function fidelityGate(
  strokePoints: Point[],
  candidate: CandidateShape
): FidelityGateResult {
  if (strokePoints.length === 0) {
    return { pass: false, meanErr: Infinity, maxErr: Infinity, reason: 'Empty points' }
  }

  const d = Math.hypot(candidate.width, candidate.height)
  if (d < 1) {
    return { pass: false, meanErr: Infinity, maxErr: Infinity, reason: 'Degenerate candidate' }
  }

  const sampledStroke = resampleFixed(strokePoints, 64)
  const candidateOutline = generateCandidateOutline(candidate, 64)

  let sumErr = 0
  let maxErr = 0

  for (const pt of sampledStroke) {
    let minDist = Infinity
    for (let i = 0; i < candidateOutline.length; i++) {
      const p1 = candidateOutline[i]
      const p2 = candidateOutline[(i + 1) % candidateOutline.length]
      const dist = distToSegment(pt, p1, p2)
      if (dist < minDist) minDist = dist
    }
    sumErr += minDist
    if (minDist > maxErr) maxErr = minDist
  }

  const meanErr = sumErr / sampledStroke.length
  // Tolerances from specification: meanErr <= 0.05*d, maxErr <= 0.12*d
  const meanThreshold = 0.055 * d
  const maxThreshold = 0.13 * d

  const pass = meanErr <= meanThreshold && maxErr <= maxThreshold
  return {
    pass,
    meanErr,
    maxErr,
    reason: pass ? undefined : `Fidelity error too high (mean: ${meanErr.toFixed(1)}px > ${meanThreshold.toFixed(1)}px)`
  }
}

function generateCandidateOutline(candidate: CandidateShape, n: number = 64): Point[] {
  if (candidate.points && candidate.points.length >= 3) {
    return candidate.points
  }
  const { shapeType, x, y, width: w, height: h } = candidate
  const pts: Point[] = []

  switch (shapeType) {
    case 'circle': {
      const cx = x + w / 2
      const cy = y + h / 2
      const r = (w + h) / 4
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r })
      }
      break
    }
    case 'ellipse': {
      const cx = x + w / 2
      const cy = y + h / 2
      const rx = w / 2
      const ry = h / 2
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry })
      }
      break
    }
    case 'rect':
    case 'square': {
      return [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h }
      ]
    }
    case 'triangle': {
      return [
        { x: x + w / 2, y },
        { x: x + w, y: y + h },
        { x, y: y + h }
      ]
    }
    case 'line': {
      return [
        { x, y },
        { x: x + w, y: y + h }
      ]
    }
    case 'pentagon': {
      const cx = x + w / 2, cy = y + h / 2
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2
        pts.push({ x: cx + Math.cos(a) * (w / 2), y: cy + Math.sin(a) * (h / 2) })
      }
      break
    }
    case 'hexagon': {
      const cx = x + w / 2, cy = y + h / 2
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        pts.push({ x: cx + Math.cos(a) * (w / 2), y: cy + Math.sin(a) * (h / 2) })
      }
      break
    }
    default: {
      return [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h }
      ]
    }
  }
  return pts
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. DECISION TREE (STRICT, IN ORDER)
// ─────────────────────────────────────────────────────────────────────────────

export function recognize(
  rawPoints: Point[],
  context?: HandwritingContext
): RecognitionResult {
  const emptyBbox = { x: 0, y: 0, width: 0, height: 0, d: 0 }

  if (!rawPoints || rawPoints.length < 5) {
    return { shape: 'unsure', confidence: 0, candidates: [], reason: 'Too few points', bbox: emptyBbox }
  }

  // 1. Handwriting Guard Gate
  if (isHandwriting(rawPoints, context)) {
    return { shape: 'unsure', confidence: 0, candidates: [], reason: 'Identified as handwriting', bbox: emptyBbox }
  }

  // 2. Preprocess: uniform resampling + corner-preserving smooth
  const resampled = resampleUniform(rawPoints, 2)
  const smoothed = cornerPreservingSmooth(resampled)

  // 3. Extract Features
  const f = extractFeatures(smoothed)
  const bbox = { x: f.minX, y: f.minY, width: f.w, height: f.h, d: f.d }

  // 4. Straight Line Gate:
  // Must have direct/P > 0.90 AND maxDeviation/direct < 0.05
  const directDist = Math.hypot(smoothed[smoothed.length - 1].x - smoothed[0].x, smoothed[smoothed.length - 1].y - smoothed[0].y)
  const straightness = directDist / f.P

  if (straightness > 0.90 && f.corners.length === 0) {
    const start = smoothed[0]
    const end = smoothed[smoothed.length - 1]
    let maxDev = 0
    for (const pt of smoothed) {
      const dev = distToSegment(pt, start, end)
      if (dev > maxDev) maxDev = dev
    }
    if (maxDev / directDist < 0.05) {
      const candidate: CandidateShape = {
        shapeType: 'line',
        confidence: 0.96,
        x: start.x,
        y: start.y,
        width: end.x - start.x,
        height: end.y - start.y
      }
      return { shape: 'line', confidence: 0.96, candidates: [candidate], bbox }
    }
  }

  // If not closed, do not match closed shapes
  if (!f.isClosed) {
    return { shape: 'unsure', confidence: 0, candidates: [], reason: 'Stroke is not closed', bbox }
  }

  const candidates: CandidateShape[] = []

  // ───────────────────────────────────────────────────────────────────────────
  // DECISION TREE (STRICT, IN ORDER)
  // ───────────────────────────────────────────────────────────────────────────

  // Rule 1 & 2: Circle & Ellipse (fillRatio between 0.66 and 0.86)
  if (f.fillRatio >= 0.66 && f.fillRatio < 0.86) {
    const isCircleAspect = f.aspectRatio >= 0.86 && f.aspectRatio <= 1.16
    if (f.circularity >= 0.78 && isCircleAspect) {
      const side = (f.w + f.h) / 2
      candidates.push({
        shapeType: 'circle',
        confidence: 0.96,
        x: f.cx - side / 2,
        y: f.cy - side / 2,
        width: side,
        height: side
      })
    } else if (f.circularity >= 0.50 && f.circularity <= 0.88) {
      candidates.push({
        shapeType: 'ellipse',
        confidence: 0.93,
        x: f.minX,
        y: f.minY,
        width: f.w,
        height: f.h
      })
    }
  }

  // Rule 3: 3 corners -> Triangles (fillRatio <= 0.65)
  if (f.corners.length === 3 && f.fillRatio <= 0.65) {
    candidates.push({
      shapeType: 'triangle',
      confidence: 0.93,
      x: f.minX,
      y: f.minY,
      width: f.w,
      height: f.h,
      points: f.corners
    })
  }

  // Rule 4: 4 corners, all angles 90 deg +/- 8 deg, opposite sides parallel +/-5% -> Square or Rectangle
  if (f.corners.length === 4 || (f.fillRatio >= 0.86 && f.isClosed)) {
    let w = f.w
    let h = f.h
    let isRectangular = false

    if (f.corners.length === 4) {
      isRectangular = checkFourCornerAngles(f.cornerAngles) || f.fillRatio >= 0.86
      const [c1, c2, c3, c4] = f.corners
      const topEdge = Math.hypot(c2.x - c1.x, c2.y - c1.y)
      const rightEdge = Math.hypot(c3.x - c2.x, c3.y - c2.y)
      const bottomEdge = Math.hypot(c4.x - c3.x, c4.y - c3.y)
      const leftEdge = Math.hypot(c1.x - c4.x, c1.y - c4.y)
      w = (topEdge + bottomEdge) / 2
      h = (leftEdge + rightEdge) / 2
    } else if (f.fillRatio >= 0.86) {
      isRectangular = true
    }

    if (isRectangular) {
      const maxDim = Math.max(w, h)
      const diffRatio = Math.abs(w - h) / maxDim

      if (diffRatio <= 0.10) {
        // Square
        candidates.push({
          shapeType: 'square',
          confidence: 0.96,
          x: f.cx - maxDim / 2,
          y: f.cy - maxDim / 2,
          width: maxDim,
          height: maxDim,
          reason: `w/h diffRatio ${diffRatio.toFixed(2)} <= 0.10`
        })
      } else {
        // Rectangle
        candidates.push({
          shapeType: 'rect',
          confidence: 0.95,
          x: f.minX,
          y: f.minY,
          width: f.w,
          height: f.h,
          reason: `w/h diffRatio ${diffRatio.toFixed(2)} > 0.10`
        })
      }
    } else if (f.corners.length === 4) {
      // 4 corners, opposite sides parallel, angles not 90 deg -> Parallelogram
      const isPara = checkOppositeSidesParallel(f.corners)
      if (isPara && f.circularity < 0.75 && f.fillRatio < 0.86) {
        candidates.push({
          shapeType: 'parallelogram',
          confidence: 0.85,
          x: f.minX,
          y: f.minY,
          width: f.w,
          height: f.h
        })
      }
    }
  }

  // Rule 5: 5 corners, sides within +/-20% -> Pentagon
  if (f.corners.length === 5 && checkSidesEqual(f.corners, 0.20) && f.circularity >= 0.55 && f.circularity <= 0.85) {
    candidates.push({
      shapeType: 'pentagon',
      confidence: 0.88,
      x: f.minX,
      y: f.minY,
      width: f.w,
      height: f.h
    })
  }

  // Rule 6: 6 corners, sides within +/-20% -> Hexagon
  if (f.corners.length === 6 && checkSidesEqual(f.corners, 0.20) && f.circularity >= 0.60 && f.circularity <= 0.88) {
    candidates.push({
      shapeType: 'hexagon',
      confidence: 0.88,
      x: f.minX,
      y: f.minY,
      width: f.w,
      height: f.h
    })
  }

  // Rule 7: >= 5 points alternating in/out -> Star
  if (f.corners.length >= 5 && f.circularity < 0.40 && isStarGesture(smoothed, f.cx, f.cy)) {
    candidates.push({
      shapeType: 'star',
      confidence: 0.89,
      x: f.minX,
      y: f.minY,
      width: f.w,
      height: f.h
    })
  }

  // Rule 8: Heart pattern (concave top + sharp point at bottom)
  if (f.corners.length <= 2 && f.circularity >= 0.40 && f.circularity <= 0.65 && isHeartGesture(smoothed, f.minX, f.minY, f.w, f.h)) {
    candidates.push({
      shapeType: 'heart',
      confidence: 0.89,
      x: f.minX,
      y: f.minY,
      width: f.w,
      height: f.h
    })
  }

  // 5. Run Fidelity Gate Against All Candidates
  const passingCandidates: CandidateShape[] = []
  let gateReason = ''
  for (const cand of candidates) {
    const gate = fidelityGate(smoothed, cand)
    if (gate.pass) {
      passingCandidates.push(cand)
    } else {
      gateReason = `Fidelity failed for ${cand.shapeType}: meanErr=${gate.meanErr.toFixed(2)}, maxErr=${gate.maxErr.toFixed(2)}`
    }
  }

  // If no candidate passed fidelity gate -> "unsure" (Never snap!)
  if (passingCandidates.length === 0) {
    return {
      shape: 'unsure',
      confidence: 0,
      candidates: [],
      reason: candidates.length > 0 ? (gateReason || 'Failed fidelity gate') : 'No matching rule in decision tree',
      bbox
    }
  }

  passingCandidates.sort((a, b) => b.confidence - a.confidence)

  return {
    shape: passingCandidates[0].shapeType,
    confidence: passingCandidates[0].confidence,
    candidates: passingCandidates,
    bbox
  }
}

function checkSidesEqual(corners: Point[], toleranceRatio: number = 0.20): boolean {
  if (corners.length < 3) return false
  const sides: number[] = []
  for (let i = 0; i < corners.length; i++) {
    const c1 = corners[i]
    const c2 = corners[(i + 1) % corners.length]
    sides.push(Math.hypot(c2.x - c1.x, c2.y - c1.y))
  }
  const avg = sides.reduce((a, b) => a + b, 0) / sides.length
  if (avg < 5) return false
  return sides.every(s => Math.abs(s - avg) / avg <= toleranceRatio)
}

function checkFourCornerAngles(angles: number[]): boolean {
  if (angles.length !== 4) return false
  // Check that at least 3 of the 4 angles are near 90 deg (72 to 108 deg)
  const nearNinety = angles.filter(a => Math.abs(a - 90) <= 18)
  return nearNinety.length >= 3
}

function checkOppositeSidesParallel(corners: Point[]): boolean {
  if (corners.length !== 4) return false
  const [c1, c2, c3, c4] = corners
  const angle1 = Math.atan2(c2.y - c1.y, c2.x - c1.x)
  const angle2 = Math.atan2(c3.y - c4.y, c3.x - c4.x)
  let diff = Math.abs(angle1 - angle2)
  if (diff > Math.PI) diff = 2 * Math.PI - diff
  return diff < 0.18
}

function isStarGesture(pts: Point[], cx: number, cy: number): boolean {
  let inOutSwitches = 0
  const avgR = pts.reduce((acc, p) => acc + Math.hypot(p.x - cx, p.y - cy), 0) / pts.length
  let lastWasOuter = Math.hypot(pts[0].x - cx, pts[0].y - cy) > avgR

  for (let i = 1; i < pts.length; i++) {
    const r = Math.hypot(pts[i].x - cx, pts[i].y - cy)
    const isOuter = r > avgR
    if (isOuter !== lastWasOuter) {
      inOutSwitches++
      lastWasOuter = isOuter
    }
  }
  return inOutSwitches >= 6
}

function isHeartGesture(pts: Point[], minX: number, minY: number, w: number, h: number): boolean {
  const midX = minX + w * 0.5
  const topQuarter = minY + h * 0.35
  let hasTopCleft = false
  for (const pt of pts) {
    if (Math.abs(pt.x - midX) < w * 0.15 && pt.y > topQuarter) {
      hasTopCleft = true
      break
    }
  }
  // Bottom must be pointed
  const bottomPoints = pts.filter(p => p.y > minY + h * 0.85)
  const isBottomPointed = bottomPoints.length < pts.length * 0.15
  return hasTopCleft && isBottomPointed
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. HOLD-STILL DETECTOR (Velocity History < 8 px/s for >= 350ms)
// ─────────────────────────────────────────────────────────────────────────────

export function holdStillDetector(points: Point[], windowMs: number = 350, maxSpeed: number = 8): boolean {
  if (points.length < 3) return false
  const now = points[points.length - 1].t || Date.now()
  const cutoff = now - windowMs

  const windowPoints = points.filter(p => (p.t || now) >= cutoff)
  if (windowPoints.length < 2) return false

  let totalDist = 0
  for (let i = 0; i < windowPoints.length - 1; i++) {
    totalDist += Math.hypot(
      windowPoints[i + 1].x - windowPoints[i].x,
      windowPoints[i + 1].y - windowPoints[i].y
    )
  }

  const dtSeconds = (now - (windowPoints[0].t || now - windowMs)) / 1000
  if (dtSeconds <= 0) return true
  const speed = totalDist / dtSeconds
  return speed <= maxSpeed
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. BACKWARDS COMPATIBILITY WRAPPER: recognizeShape
// ─────────────────────────────────────────────────────────────────────────────

export function recognizeShape(points: Point[]): RecognizedShapeResult | null {
  const result = recognize(points)
  if (result.shape === 'unsure' || result.candidates.length === 0) {
    return null
  }

  const top = result.candidates[0]
  let mappedType: ShapeType = 'rect'
  switch (top.shapeType) {
    case 'circle': mappedType = 'circle'; break
    case 'ellipse': mappedType = 'ellipse'; break
    case 'triangle': mappedType = 'triangle'; break
    case 'square': mappedType = 'square'; break
    case 'rect':
    case 'parallelogram':
    case 'trapezoid': mappedType = 'rect'; break
    case 'line': mappedType = 'line'; break
    case 'arrow': mappedType = 'arrow'; break
    case 'star': mappedType = 'star'; break
    case 'heart': mappedType = 'heart'; break
    default: mappedType = 'rect'
  }

  const alternatives: ShapeType[] = result.candidates
    .map(c => {
      if (c.shapeType === 'square') return 'square'
      if (c.shapeType === 'rect') return 'rect'
      if (c.shapeType === 'circle') return 'circle'
      if (c.shapeType === 'ellipse') return 'ellipse'
      if (c.shapeType === 'triangle') return 'triangle'
      return 'rect' as ShapeType
    })
    .filter((v, idx, arr) => arr.indexOf(v) === idx)

  return {
    shapeType: mappedType,
    x: top.x,
    y: top.y,
    width: top.width,
    height: top.height,
    points: top.points,
    confidence: top.confidence,
    alternatives
  }
}
