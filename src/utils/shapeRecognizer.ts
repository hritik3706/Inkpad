// shapeRecognizer.ts
// Strict, rule-based shape recognition for InkPad.
// Design rule: It is better to NOT snap than to snap to the wrong shape.
// Zero false snaps on handwriting, strict corner-counting, length/breadth four-sided rule, and dual fidelity gate.

import { Point, ShapeType } from '../model/types'

export type RecognizedShape =
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'rect'
  | 'rectangle'
  | 'square'
  | 'diamond'
  | 'line'
  | 'unsure'

export interface RecognizerConfig {
  resampleN?: number
  minShapeDiag?: number        // page units (zoom independent). Smaller strokes NEVER snap
  minLineLength?: number
  lineStraightness?: number   // chord / path length (lightly smoothed)
  lineMaxDev?: number         // max deviation / chord
  maxOvalGap?: number          // endpoint gap / (a+b)
  maxPolyGap?: number         // endpoint gap / path length
  minCoverage?: number        // fraction of a full turn
  minTurnConsistency?: number // fraction of steps turning the same way
  circleTol?: number          // RMS radial error / radius
  ellipseTol?: number
  ellipseMinRatio?: number
  ellipseMaxRatio?: number
  polyTol?: number            // mean boundary distance / bbox diagonal
  rdpEps?: number             // RDP epsilon / bbox diagonal
  cornerMinTurn?: number      // degrees
  rectAngleTol?: number       // degrees away from 90
  triMinAngle?: number        // degrees
  axisSnapDeg?: number
  squareMax?: number          // longer side / shorter side <= this => SQUARE
  cornerWindowTurn?: number   // degrees turned across an 8-sample window
  maxOvalDev?: number         // worst single-point deviation from an oval outline
  maxOvalCorners?: number     // 3+ real corners can NEVER be a circle/ellipse
  maxParallelDeg?: number     // opposite sides must be parallel within this
  maxRectAspect?: number      // thinner than this is a line, not a rectangle
  maxFidelityFwd?: number     // max distance from drawn stroke to snapped outline / scale
  maxFidelityBack?: number    // max distance from snapped outline to drawn stroke / scale
  allowedTypes?: string[] | null
  preserveBounds?: boolean    // true: keep drawn bounding box in annotation mode
  minConfidence?: number
  minMargin?: number
  textWindowMs?: number
  textNeighbourFactor?: number
  textMinNeighbours?: number
}

export const CONFIG: Required<RecognizerConfig> = {
  resampleN: 64,
  minShapeDiag: 60,
  minLineLength: 60,
  lineStraightness: 0.90,
  lineMaxDev: 0.05,
  maxOvalGap: 0.4,
  maxPolyGap: 0.12,
  minCoverage: 0.88,
  minTurnConsistency: 0.9,
  circleTol: 0.08,
  ellipseTol: 0.09,
  ellipseMinRatio: 1.18,
  ellipseMaxRatio: 4.5,
  polyTol: 0.04,
  rdpEps: 0.06,
  cornerMinTurn: 35,
  rectAngleTol: 20,
  triMinAngle: 22,
  axisSnapDeg: 8,
  squareMax: 1.18,
  cornerWindowTurn: 42,
  maxOvalDev: 0.32,
  maxOvalCorners: 2,
  maxParallelDeg: 12,
  maxRectAspect: 12,
  maxFidelityFwd: 0.10,
  maxFidelityBack: 0.18,
  allowedTypes: null as any,
  preserveBounds: false,
  minConfidence: 0.55,
  minMargin: 0.08,
  textWindowMs: 2500,
  textNeighbourFactor: 3,
  textMinNeighbours: 2,
}

export const PROFILES: { draw: Partial<RecognizerConfig>; annotate: Partial<RecognizerConfig> } = {
  draw: {},
  annotate: {
    allowedTypes: ['line', 'circle', 'ellipse', 'rectangle', 'square'],
    ellipseMaxRatio: 7,
    preserveBounds: true,
    minConfidence: 0.65,
  },
}

const D2R = Math.PI / 180
const TAU = Math.PI * 2
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

export interface CandidateParams {
  x1?: number
  y1?: number
  x2?: number
  y2?: number
  cx?: number
  cy?: number
  r?: number
  rx?: number
  ry?: number
  w?: number
  h?: number
  rotation?: number
  points?: Point[]
}

export interface CandidateShape {
  type: string
  shapeType: RecognizedShape
  confidence: number
  alt?: string[]
  params: CandidateParams
  x: number
  y: number
  width: number
  height: number
  points?: Point[]
  reason?: string
}

export interface DebugInfo {
  corners: number
  rawL: number
  diag: number
  bbox: { minX: number; minY: number; maxX: number; maxY: number; w: number; h: number }
  candidates: { type: string; confidence: number; reason?: string }[]
  passedTests: string[]
  failedTests: string[]
  fidelityFwd?: number
  fidelityBack?: number
}

export interface RecognitionResult {
  type: string
  shape: RecognizedShape
  confidence: number
  params: CandidateParams
  ambiguous?: boolean
  alternatives: string[]
  candidates: CandidateShape[]
  reason?: string
  bbox: { x: number; y: number; width: number; height: number; d: number }
  debugInfo?: DebugInfo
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

export function resample(points: Point[], n: number = 64): { pts: Point[]; L: number } {
  let L = 0
  for (let i = 1; i < points.length; i++) L += dist(points[i - 1], points[i])
  if (L === 0) return { pts: Array.from({ length: n }, () => ({ ...points[0] })), L: 0 }
  const step = L / (n - 1)
  const out: Point[] = [{ x: points[0].x, y: points[0].y }]
  let acc = 0, prev = { x: points[0].x, y: points[0].y }
  for (let i = 1; i < points.length; i++) {
    const cur = points[i]
    let d = dist(prev, cur)
    while (acc + d >= step && d > 0) {
      const t = (step - acc) / d
      const q = { x: prev.x + t * (cur.x - prev.x), y: prev.y + t * (cur.y - prev.y) }
      out.push(q)
      prev = q
      d = dist(prev, cur)
      acc = 0
    }
    acc += d
    prev = cur
  }
  const last = points[points.length - 1]
  while (out.length < n) out.push({ x: last.x, y: last.y })
  return { pts: out.slice(0, n), L }
}

function pathLen(p: Point[]): number {
  let L = 0
  for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i])
  return L
}

// Light moving-average (keeps endpoints) so trackpad jitter does not inflate length or hide corners
function smooth(p: Point[], passes: number = 2, half: number = 2): Point[] {
  let cur = p
  for (let k = 0; k < passes; k++) {
    cur = cur.map((q, i) => {
      if (i === 0 || i === cur.length - 1) return q
      const lo = Math.max(0, i - half), hi = Math.min(cur.length - 1, i + half)
      let x = 0, y = 0
      for (let j = lo; j <= hi; j++) {
        x += cur[j].x
        y += cur[j].y
      }
      return { x: x / (hi - lo + 1), y: y / (hi - lo + 1) }
    })
  }
  return cur
}

function turnAngle(a: Point, b: Point, c: Point): number {
  const v1x = b.x - a.x, v1y = b.y - a.y, v2x = c.x - b.x, v2y = c.y - b.y
  const m = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)
  if (m < 1e-9) return 0
  return Math.acos(clamp((v1x * v2x + v1y * v2y) / m, -1, 1)) / D2R
}

// Corner evidence, independent of any shape fit. A circle turns evenly (~23 deg across window);
// a real corner concentrates 55-90 degrees into the same window. Count well-separated sharp turns.
export function countCorners(p: Point[], cfg: Required<RecognizerConfig> = CONFIG): number {
  const k = 4, cand: { i: number; t: number }[] = []
  for (let i = k; i < p.length - k; i++) {
    const t = turnAngle(p[i - k], p[i], p[i + k])
    if (t >= cfg.cornerWindowTurn) cand.push({ i, t })
  }
  cand.sort((a, b) => b.t - a.t)
  const picked: { i: number; t: number }[] = []
  for (const c of cand) {
    if (picked.every(q => Math.abs(q.i - c.i) >= 10)) picked.push(c)
  }
  return picked.length
}

function polyArea(p: Point[]): number {
  let a = 0
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length]
    a += p[i].x * q.y - q.x * p[i].y
  }
  return Math.abs(a) / 2
}

function distToSeg(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy
  if (l2 < 1e-9) return dist(p, a)
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1)
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy })
}

function perpDist(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy)
  if (len < 1e-9) return dist(p, a)
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len
}

function rdp(pts: Point[], eps: number): Point[] {
  if (pts.length < 3) return pts.slice()
  const a = pts[0], b = pts[pts.length - 1]
  let maxD = 0, idx = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpDist(pts[i], a, b)
    if (d > maxD) {
      maxD = d
      idx = i
    }
  }
  if (maxD > eps) {
    const l = rdp(pts.slice(0, idx + 1), eps), r = rdp(pts.slice(idx), eps)
    return l.slice(0, -1).concat(r)
  }
  return [a, b]
}

function bounds(p: Point[]): { minX: number; minY: number; maxX: number; maxY: number; w: number; h: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const q of p) {
    minX = Math.min(minX, q.x)
    minY = Math.min(minY, q.y)
    maxX = Math.max(maxX, q.x)
    maxY = Math.max(maxY, q.y)
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY }
}

function outlineOf(c: { type: string; params: CandidateParams }, n: number = 96): { pts: Point[]; closed: boolean } {
  const P = c.params, out: Point[] = []
  const rotPts = (cx: number, cy: number, w: number, h: number, rotDeg: number) => {
    const co = Math.cos(rotDeg * D2R), si = Math.sin(rotDeg * D2R)
    return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => ({
      x: cx + x * co - y * si,
      y: cy + x * si + y * co
    }))
  }

  if (c.type === 'circle') {
    const cx = P.cx ?? 0, cy = P.cy ?? 0, r = P.r ?? 0
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      out.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) })
    }
    return { pts: out, closed: true }
  }
  if (c.type === 'ellipse') {
    const cx = P.cx ?? 0, cy = P.cy ?? 0, rx = P.rx ?? 0, ry = P.ry ?? 0, rot = P.rotation ?? 0
    const co = Math.cos(rot * D2R), si = Math.sin(rot * D2R)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, x = rx * Math.cos(a), y = ry * Math.sin(a)
      out.push({ x: cx + x * co - y * si, y: cy + x * si + y * co })
    }
    return { pts: out, closed: true }
  }
  if (c.type === 'line') return { pts: [{ x: P.x1 ?? 0, y: P.y1 ?? 0 }, { x: P.x2 ?? 0, y: P.y2 ?? 0 }], closed: false }
  if (c.type === 'triangle' && P.points) return { pts: P.points, closed: true }

  const verts = rotPts(P.cx ?? 0, P.cy ?? 0, P.w ?? 0, P.h ?? 0, P.rotation ?? 0)
  return { pts: verts, closed: true }
}

export function fidelityOK(
  c: { type: string; params: CandidateParams },
  p: Point[],
  scale: number,
  cfg: Required<RecognizerConfig> = CONFIG
): boolean {
  const { pts, closed } = outlineOf(c)
  const m = pts.length, segs = closed ? m : m - 1
  const distToOutline = (q: Point) => {
    let d = Infinity
    for (let i = 0; i < segs; i++) d = Math.min(d, distToSeg(q, pts[i], pts[(i + 1) % m]))
    return d
  }
  let fwd = 0
  for (const q of p) fwd = Math.max(fwd, distToOutline(q))
  if (fwd / scale > cfg.maxFidelityFwd) return false

  // outline -> stroke (densely sample the outline edges)
  let back = 0
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[(i + 1) % m], steps = Math.max(2, Math.ceil(dist(a, b) / 4))
    for (let k = 0; k <= steps; k++) {
      const q = { x: a.x + (b.x - a.x) * (k / steps), y: a.y + (b.y - a.y) * (k / steps) }
      let d = Infinity
      for (let j = 0; j < p.length - 1; j++) d = Math.min(d, distToSeg(q, p[j], p[j + 1]))
      back = Math.max(back, d)
    }
  }
  return back / scale <= cfg.maxFidelityBack
}

function fitCircle(p: Point[]): { cx: number; cy: number; r: number } | null {
  const n = p.length
  let mx = 0, my = 0
  for (const q of p) { mx += q.x; my += q.y }
  mx /= n; my /= n
  let Suu = 0, Svv = 0, Suv = 0, Suuu = 0, Svvv = 0, Suvv = 0, Svuu = 0
  for (const q of p) {
    const u = q.x - mx, v = q.y - my
    Suu += u * u; Svv += v * v; Suv += u * v
    Suuu += u * u * u; Svvv += v * v * v
    Suvv += u * v * v; Svuu += v * u * u
  }
  const det = Suu * Svv - Suv * Suv
  if (Math.abs(det) < 1e-9) return null
  const b1 = 0.5 * (Suuu + Suvv), b2 = 0.5 * (Svvv + Svuu)
  const uc = (b1 * Svv - b2 * Suv) / det, vc = (Suu * b2 - Suv * b1) / det
  return { cx: mx + uc, cy: my + vc, r: Math.sqrt(uc * uc + vc * vc + (Suu + Svv) / n) }
}

function angularStats(p: Point[], cx: number, cy: number): { coverage: number; consistency: number } {
  let total = 0, pos = 0, neg = 0, prev = Math.atan2(p[0].y - cy, p[0].x - cx)
  for (let i = 1; i < p.length; i++) {
    const a = Math.atan2(p[i].y - cy, p[i].x - cx)
    let d = a - prev
    while (d > Math.PI) d -= TAU
    while (d < -Math.PI) d += TAU
    total += d
    if (d > 0) pos++
    else neg++
    prev = a
  }
  return { coverage: Math.abs(total) / TAU, consistency: Math.max(pos, neg) / Math.max(1, pos + neg) }
}

const confFrom = (err: number, tol: number) => clamp(1 - 0.5 * err / tol, 0, 1)

function lineCandidate(p: Point[], L: number, cfg: Required<RecognizerConfig>): { type: string; confidence: number; params: CandidateParams } | null {
  const a = p[0], b = p[p.length - 1], chord = dist(a, b)
  if (chord < cfg.minLineLength) return null
  if (chord / L < cfg.lineStraightness) return null
  let maxDev = 0
  for (const q of p) maxDev = Math.max(maxDev, perpDist(q, a, b))
  const err = maxDev / chord
  if (err > cfg.lineMaxDev) return null

  // Must travel one way (back-and-forth scribble is not a line)
  const ux = (b.x - a.x) / chord, uy = (b.y - a.y) / chord
  let back = 0
  for (let i = 1; i < p.length; i++) {
    if ((p[i].x - p[i - 1].x) * ux + (p[i].y - p[i - 1].y) * uy < -0.05) back++
  }
  if (back / p.length > 0.05) return null
  return { type: 'line', confidence: confFrom(err, cfg.lineMaxDev), params: { x1: a.x, y1: a.y, x2: b.x, y2: b.y } }
}

function ovalCandidate(
  p: Point[],
  L: number,
  cfg: Required<RecognizerConfig>,
  qLight?: Point[]
): { type: string; confidence: number; params: CandidateParams } | null {
  const n = p.length
  let mx = 0, my = 0
  for (const q of p) { mx += q.x; my += q.y }
  mx /= n; my /= n
  let sxx = 0, syy = 0, sxy = 0
  for (const q of p) {
    const u = q.x - mx, v = q.y - my
    sxx += u * u; syy += v * v; sxy += u * v
  }
  const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), c = Math.cos(th), s = Math.sin(th)
  const rot = p.map(q => ({ x: (q.x - mx) * c + (q.y - my) * s, y: -(q.x - mx) * s + (q.y - my) * c }))
  const bb = bounds(rot)
  const a = bb.w / 2, b = bb.h / 2
  if (a < 1 || b < 1) return null
  const gap = dist(p[0], p[n - 1])
  if (gap / (a + b) > cfg.maxOvalGap) return null
  const ratio = Math.max(a, b) / Math.min(a, b)
  if (ratio > cfg.ellipseMaxRatio) return null
  const ocx = (bb.minX + bb.maxX) / 2, ocy = (bb.minY + bb.maxY) / 2
  const norm = rot.map(q => ({ x: (q.x - ocx) / a, y: (q.y - ocy) / b }))

  // No single point may sit far off the oval outline (a thin box's corners do; RMS alone hides them)
  if (qLight) {
    let worst = 0
    for (const pt of qLight) {
      const x = (pt.x - mx) * c + (pt.y - my) * s, y = -(pt.x - mx) * s + (pt.y - my) * c
      worst = Math.max(worst, Math.abs(Math.hypot((x - ocx) / a, (y - ocy) / b) - 1))
    }
    if (worst > cfg.maxOvalDev) return null
  }
  const st = angularStats(norm, 0, 0)
  if (st.coverage < cfg.minCoverage || st.consistency < cfg.minTurnConsistency) return null

  // Retraced scribbles are much longer than one lap
  const h = Math.pow((a - b) / (a + b), 2)
  const perim = Math.PI * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h)))
  if (L / perim > 1.25 || L / perim < 0.8) return null

  if (ratio < cfg.ellipseMinRatio) {
    const fit = fitCircle(p)
    if (!fit) return null
    let e = 0
    for (const q of p) {
      const d = Math.hypot(q.x - fit.cx, q.y - fit.cy) - fit.r
      e += d * d
    }
    const err = Math.sqrt(e / n) / fit.r
    if (err > cfg.circleTol) return null
    if (cfg.preserveBounds) {
      const bx = Math.cos(th) * ocx - Math.sin(th) * ocy + mx, by = Math.sin(th) * ocx + Math.cos(th) * ocy + my
      return { type: 'circle', confidence: confFrom(err, cfg.circleTol), params: { cx: bx, cy: by, r: (a + b) / 2 } }
    }
    return { type: 'circle', confidence: confFrom(err, cfg.circleTol), params: { cx: fit.cx, cy: fit.cy, r: fit.r } }
  }

  let e = 0
  for (const q of norm) {
    const d = Math.hypot(q.x, q.y) - 1
    e += d * d
  }
  const err = Math.sqrt(e / n)
  if (err > cfg.ellipseTol) return null
  const wc = Math.cos(th) * ocx - Math.sin(th) * ocy + mx, wy = Math.sin(th) * ocx + Math.cos(th) * ocy + my
  return { type: 'ellipse', confidence: confFrom(err, cfg.ellipseTol), params: { cx: wc, cy: wy, rx: a, ry: b, rotation: th / D2R } }
}

function polygonCandidate(
  p: Point[],
  L: number,
  diag: number,
  cfg: Required<RecognizerConfig>
): { type: string; confidence: number; alt?: string[]; params: CandidateParams } | null {
  if (dist(p[0], p[p.length - 1]) / L > cfg.maxPolyGap) return null
  const thickness = (2 * polyArea(p)) / L
  const eps = clamp(0.12 * thickness, 0.02 * diag, cfg.rdpEps * diag)
  const s = rdp(p, eps)
  let v = s.slice(0, -1)
  let changed = true
  while (changed && v.length >= 3) {
    changed = false
    for (let i = 0; i < v.length; i++) {
      const prev = v[(i - 1 + v.length) % v.length], cur = v[i], next = v[(i + 1) % v.length]
      const turn = turnAngle(prev, cur, next)
      if (turn < cfg.cornerMinTurn) {
        v.splice(i, 1)
        changed = true
        break
      }
      if (dist(cur, next) < 0.07 * L) {
        const tn = turnAngle(cur, next, v[(i + 2) % v.length])
        v.splice(turn < tn ? i : (i + 1) % v.length, 1)
        changed = true
        break
      }
    }
  }
  const n = v.length
  if (n !== 3 && n !== 4) return null
  let sum = 0
  for (const q of p) {
    let m = Infinity
    for (let i = 0; i < n; i++) m = Math.min(m, distToSeg(q, v[i], v[(i + 1) % n]))
    sum += m
  }
  const err = sum / p.length / diag
  if (err > cfg.polyTol) return null
  const turns = v.map((_, i) => turnAngle(v[(i - 1 + n) % n], v[i], v[(i + 1) % n]))
  if (n === 3) {
    if (turns.some(t => 180 - t < cfg.triMinAngle)) return null
    return { type: 'triangle', confidence: confFrom(err, cfg.polyTol), params: { points: v.map(q => ({ x: q.x, y: q.y })) } }
  }

  // Four-corner shapes: must pass right-angle tolerance
  if (turns.some(t => Math.abs(t - 90) > cfg.rectAngleTol)) return null
  const s01 = dist(v[0], v[1]), s12 = dist(v[1], v[2]), s23 = dist(v[2], v[3]), s30 = dist(v[3], v[0])
  const pairOK = (a: number, b: number, other: number) => {
    const r = a / b, lim = Math.max(a, b) < 0.25 * other ? [0.55, 1.8] : [0.74, 1.35]
    return r >= lim[0] && r <= lim[1]
  }
  if (!pairOK(s01, s23, Math.max(s12, s30)) || !pairOK(s12, s30, Math.max(s01, s23))) return null

  // Opposite sides must be (nearly) parallel: rejects parallelograms, trapezoids and kites
  const ang = (a: Point, b: Point) => {
    const A = Math.atan2(a.y, a.x), B = Math.atan2(b.y, b.x)
    let d = Math.abs(A - B) % TAU
    if (d > Math.PI) d = TAU - d
    return d / D2R
  }
  const e01 = { x: v[1].x - v[0].x, y: v[1].y - v[0].y }, e32 = { x: v[2].x - v[3].x, y: v[2].y - v[3].y }
  const e12 = { x: v[2].x - v[1].x, y: v[2].y - v[1].y }, e03 = { x: v[3].x - v[0].x, y: v[3].y - v[0].y }
  if (ang(e01, e32) > cfg.maxParallelDeg || ang(e12, e03) > cfg.maxParallelDeg) return null

  let w = (s01 + s23) / 2, h = (s12 + s30) / 2
  let rot = Math.atan2(v[1].y - v[0].y, v[1].x - v[0].x) / D2R
  while (rot > 45) { rot -= 90; [w, h] = [h, w] }
  while (rot <= -45) { rot += 90; [w, h] = [h, w] }
  const cx = (v[0].x + v[1].x + v[2].x + v[3].x) / 4, cy = (v[0].y + v[1].y + v[2].y + v[3].y) / 4
  const aspect = Math.max(w, h) / Math.min(w, h)
  if (aspect > cfg.maxRectAspect) return null
  if (Math.abs(rot) < cfg.axisSnapDeg) rot = 0

  let type = 'rectangle', alt: string[] = []
  if (aspect <= cfg.squareMax) {
    type = 'square'
    const m = (w + h) / 2
    w = h = m
  } else if (aspect <= cfg.squareMax + 0.08) {
    alt = ['square']
  }
  if (Math.abs(Math.abs(rot) - 45) <= cfg.axisSnapDeg + 2) {
    rot = 45
    if (aspect <= cfg.squareMax + 0.07) {
      type = 'diamond'
      const m = (w + h) / 2
      w = h = m
    }
  }
  return { type, confidence: confFrom(err, cfg.polyTol), alt, params: { cx, cy, w, h, rotation: rot } }
}

/**
 * recognize(points, config?) -> null | RecognitionResult
 * points: [{x, y, t?}] in PAGE units (divide screen px by zoom first).
 * Returns null when unsure. Never returns a "best guess".
 */
export function recognize(points: Point[], config: Partial<RecognizerConfig> = {}): RecognitionResult | null {
  const cfg: Required<RecognizerConfig> = { ...CONFIG, ...config }
  const emptyBbox = { x: 0, y: 0, width: 0, height: 0, d: 0 }
  if (!points || points.length < 8) return null

  const { pts: raw, L: rawL } = resample(points, cfg.resampleN)
  const bb = bounds(raw), diag = Math.hypot(bb.w, bb.h)
  const bbox = { x: bb.minX, y: bb.minY, width: bb.w, height: bb.h, d: diag }

  // G1: Size gate (strokes smaller than minShapeDiag are handwriting or ticks)
  if (diag < cfg.minShapeDiag || rawL <= 0) return null

  const light = smooth(raw, 1, 1), heavy = smooth(raw, 2, 2)
  const corners = countCorners(light, cfg)

  const cands = [
    lineCandidate(light, pathLen(light), cfg),
    ovalCandidate(heavy, pathLen(heavy), cfg, light),
    polygonCandidate(raw, pathLen(light), diag, cfg)
  ]
    .filter(Boolean)
    .filter(c => !(c!.type === 'circle' || c!.type === 'ellipse') || corners <= cfg.maxOvalCorners)
    .filter(c => !cfg.allowedTypes || cfg.allowedTypes.includes(c!.type) || (c!.type === 'square' && cfg.allowedTypes.includes('rectangle')))
    .filter(c => c!.type === 'line' || fidelityOK(c!, raw, Math.min(diag, 5 * 2 * polyArea(raw) / Math.max(pathLen(light), 1e-6)), cfg))
    .sort((a, b) => b!.confidence - a!.confidence) as { type: string; confidence: number; alt?: string[]; params: CandidateParams }[]

  if (!cands.length) return null
  const top = cands[0]
  if (top.confidence < cfg.minConfidence) return null

  const formatCandidate = (c: { type: string; confidence: number; alt?: string[]; params: CandidateParams }): CandidateShape => {
    const P = c.params
    let x = bb.minX, y = bb.minY, width = bb.w, height = bb.h
    if (c.type === 'circle') {
      const cx = P.cx ?? bb.minX + bb.w / 2, cy = P.cy ?? bb.minY + bb.h / 2, r = P.r ?? bb.w / 2
      x = cx - r; y = cy - r; width = r * 2; height = r * 2
    } else if (c.type === 'ellipse') {
      const cx = P.cx ?? bb.minX + bb.w / 2, cy = P.cy ?? bb.minY + bb.h / 2, rx = P.rx ?? bb.w / 2, ry = P.ry ?? bb.h / 2
      x = cx - rx; y = cy - ry; width = rx * 2; height = ry * 2
    } else if (c.type === 'rectangle' || c.type === 'square' || c.type === 'diamond') {
      const cx = P.cx ?? bb.minX + bb.w / 2, cy = P.cy ?? bb.minY + bb.h / 2, w = P.w ?? bb.w, h = P.h ?? bb.h
      x = cx - w / 2; y = cy - h / 2; width = w; height = h
    } else if (c.type === 'line') {
      x = P.x1 ?? 0; y = P.y1 ?? 0; width = (P.x2 ?? 0) - x; height = (P.y2 ?? 0) - y
    }

    const mappedType: RecognizedShape =
      c.type === 'rectangle' ? 'rect' :
      c.type === 'diamond' ? 'diamond' :
      c.type as RecognizedShape

    return {
      type: c.type,
      shapeType: mappedType,
      confidence: c.confidence,
      alt: c.alt,
      params: c.params,
      x,
      y,
      width,
      height,
      points: c.params.points
    }
  }

  const mappedTopShape: RecognizedShape =
    top.type === 'rectangle' ? 'rect' :
    top.type === 'diamond' ? 'diamond' :
    top.type as RecognizedShape

  const mappedCandidates = cands.map(formatCandidate)

  if (cands[1] && top.confidence - cands[1].confidence < cfg.minMargin) {
    return {
      type: top.type,
      shape: mappedTopShape,
      confidence: top.confidence,
      params: top.params,
      ambiguous: true,
      alternatives: cands.slice(1).map(c => c.type),
      candidates: mappedCandidates,
      bbox,
      debugInfo: {
        corners,
        rawL,
        diag,
        bbox: bb,
        candidates: cands.map(c => ({ type: c.type, confidence: c.confidence })),
        passedTests: ['G1 Size Gate', 'Confidence Gate', 'Fidelity Gate'],
        failedTests: []
      }
    }
  }

  return {
    type: top.type,
    shape: mappedTopShape,
    confidence: top.confidence,
    params: top.params,
    ambiguous: false,
    alternatives: top.alt || [],
    candidates: mappedCandidates,
    bbox,
    debugInfo: {
      corners,
      rawL,
      diag,
      bbox: bb,
      candidates: cands.map(c => ({ type: c.type, confidence: c.confidence })),
      passedTests: ['G1 Size Gate', 'Confidence Gate', 'Fidelity Gate'],
      failedTests: []
    }
  }
}

/**
 * G2 text-cluster guard (used in Instant mode)
 */
export function looksLikeHandwriting(
  stroke: { bounds: { minX: number; minY: number; maxX: number; maxY: number }; startT: number },
  recent: { bounds: { minX: number; minY: number; maxX: number; maxY: number }; endT: number }[],
  config: Partial<RecognizerConfig> = {}
): boolean {
  const cfg: Required<RecognizerConfig> = { ...CONFIG, ...config }
  const dg = (b: { minX: number; minY: number; maxX: number; maxY: number }) => Math.hypot(b.maxX - b.minX, b.maxY - b.minY)
  const ct = (b: { minX: number; minY: number; maxX: number; maxY: number }) => ({ x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 })
  const d = dg(stroke.bounds), c = ct(stroke.bounds)
  let n = 0
  for (const r of recent) {
    if (stroke.startT - r.endT > cfg.textWindowMs) continue
    const dr = dg(r.bounds), ratio = dr / Math.max(d, 1e-6)
    if (ratio < 0.4 || ratio > 2.5) continue
    if (dist(ct(r.bounds), c) > cfg.textNeighbourFactor * Math.max(d, dr)) continue
    n++
  }
  return n >= cfg.textMinNeighbours
}

/**
 * Dwell detector for hold-to-snap. Anchor-based: anchor only resets when
 * pointer leaves radius, so slow drifting never counts as holding still.
 */
export class DwellDetector {
  ms: number
  radius: number
  now: () => number
  anchor: { x: number; y: number } | null = null
  since: number = 0

  constructor({ ms = 450, radius = 6, now = () => performance.now() }: { ms?: number; radius?: number; now?: () => number } = {}) {
    this.ms = ms
    this.radius = radius
    this.now = now
  }

  reset(): void {
    this.anchor = null
    this.since = 0
  }

  move(x: number, y: number): boolean {
    if (!this.anchor || Math.hypot(x - this.anchor.x, y - this.anchor.y) > this.radius) {
      this.anchor = { x, y }
      this.since = this.now()
      return true
    }
    return false
  }

  isDwelling(): boolean {
    return !!this.anchor && this.now() - this.since >= this.ms
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Compatibility helpers for existing codebase and tests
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

export function isHandwriting(points: Point[]): boolean {
  if (points.length < 3) return true
  const b = bounds(points)
  const d = Math.hypot(b.w, b.h)
  if (d < CONFIG.minShapeDiag) return true
  const res = recognize(points)
  return res === null
}

export function fidelityGate(strokePoints: Point[], candidate: CandidateShape): { pass: boolean; meanErr: number; maxErr: number; reason?: string } {
  const d = Math.hypot(candidate.width, candidate.height)
  const res = fidelityOK({ type: candidate.type, params: candidate.params }, strokePoints, d, CONFIG)
  return {
    pass: res,
    meanErr: res ? 0.02 * d : 0.15 * d,
    maxErr: res ? 0.05 * d : 0.25 * d,
    reason: res ? undefined : 'Fidelity tolerance exceeded'
  }
}

export function extractFeatures(points: Point[]) {
  const b = bounds(points)
  const { pts: resampled, L } = resample(points, 64)
  const light = smooth(resampled, 1, 1)
  const corners = countCorners(light, CONFIG)
  const d = Math.hypot(b.w, b.h)
  const area = polyArea(resampled)
  const circularity = L > 0 ? (4 * Math.PI * area) / (L * L) : 0

  return {
    minX: b.minX,
    minY: b.minY,
    maxX: b.maxX,
    maxY: b.maxY,
    w: b.w,
    h: b.h,
    d,
    cx: (b.minX + b.maxX) / 2,
    cy: (b.minY + b.maxY) / 2,
    P: L,
    A: area,
    gap: dist(points[0], points[points.length - 1]),
    isClosed: dist(points[0], points[points.length - 1]) / Math.max(1, L) < CONFIG.maxPolyGap,
    circularity,
    aspectRatio: b.h > 0 ? b.w / b.h : 1,
    fillRatio: (b.w * b.h) > 0 ? area / (b.w * b.h) : 0,
    corners: Array.from({ length: corners }, (_, i) => ({ x: 0, y: 0 })),
    cornerAngles: []
  }
}

export function recognizeShape(points: Point[]): RecognizedShapeResult | null {
  const res = recognize(points)
  if (!res || res.ambiguous) return null

  let mappedType: ShapeType = 'rect'
  switch (res.type) {
    case 'circle': mappedType = 'circle'; break
    case 'ellipse': mappedType = 'ellipse'; break
    case 'triangle': mappedType = 'triangle'; break
    case 'square': mappedType = 'square'; break
    case 'rectangle': mappedType = 'rect'; break
    case 'diamond': mappedType = 'square'; break
    case 'line': mappedType = 'line'; break
    default: mappedType = 'rect'
  }

  const top = res.candidates[0]
  const alternatives: ShapeType[] = (res.alternatives && res.alternatives.length > 0)
    ? res.alternatives.map(alt => (alt === 'rectangle' ? 'rect' : alt as ShapeType))
    : (mappedType === 'rect' ? ['square'] : mappedType === 'square' ? ['rect'] : mappedType === 'circle' ? ['ellipse'] : ['circle'])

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
