import { Point } from '../model/types'

/**
 * Lazy Brush Stabilizer (String-pull rope)
 */
export class LazyBrush {
  private brushX: number = 0
  private brushY: number = 0
  private ropeRadius: number = 0
  private isDrawing: boolean = false

  constructor(radius: number = 15) {
    this.ropeRadius = radius
  }

  setRadius(radius: number) {
    this.ropeRadius = Math.max(0, radius)
  }

  getRadius(): number {
    return this.ropeRadius
  }

  start(x: number, y: number) {
    this.brushX = x
    this.brushY = y
    this.isDrawing = true
    return { x, y }
  }

  update(cursorX: number, cursorY: number): { brush: { x: number; y: number }; rope: boolean } {
    if (!this.isDrawing) {
      this.start(cursorX, cursorY)
      return { brush: { x: cursorX, y: cursorY }, rope: false }
    }

    if (this.ropeRadius <= 0) {
      this.brushX = cursorX
      this.brushY = cursorY
      return { brush: { x: cursorX, y: cursorY }, rope: false }
    }

    const dx = cursorX - this.brushX
    const dy = cursorY - this.brushY
    const dist = Math.hypot(dx, dy)

    if (dist > this.ropeRadius) {
      const angle = Math.atan2(dy, dx)
      this.brushX = cursorX - Math.cos(angle) * this.ropeRadius
      this.brushY = cursorY - Math.sin(angle) * this.ropeRadius
      return { brush: { x: this.brushX, y: this.brushY }, rope: true }
    }

    return { brush: { x: this.brushX, y: this.brushY }, rope: false }
  }

  getBrush(): { x: number; y: number } {
    return { x: this.brushX, y: this.brushY }
  }

  reset() {
    this.isDrawing = false
  }
}

/**
 * Moving average smoothing
 */
export function movingAverageSmooth(points: Point[], windowSize: number = 3): Point[] {
  if (points.length <= 2 || windowSize <= 1) return points

  const smoothed: Point[] = []
  smoothed.push(points[0])

  for (let i = 1; i < points.length - 1; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2))
    const end = Math.min(points.length - 1, i + Math.floor(windowSize / 2))
    let sumX = 0
    let sumY = 0
    let count = 0

    for (let j = start; j <= end; j++) {
      sumX += points[j].x
      sumY += points[j].y
      count++
    }

    smoothed.push({
      x: sumX / count,
      y: sumY / count,
      t: points[i].t,
      p: points[i].p
    })
  }

  smoothed.push(points[points.length - 1])
  return smoothed
}

/**
 * Chaikin's corner-cutting algorithm
 */
export function chaikinSmooth(points: Point[], iterations: number = 1): Point[] {
  if (points.length <= 2 || iterations <= 0) return points

  let current = points
  for (let it = 0; it < iterations; it++) {
    const next: Point[] = []
    next.push(current[0])

    for (let i = 0; i < current.length - 1; i++) {
      const p0 = current[i]
      const p1 = current[i + 1]

      // Q = 0.75 * P0 + 0.25 * P1
      const q: Point = {
        x: 0.75 * p0.x + 0.25 * p1.x,
        y: 0.75 * p0.y + 0.25 * p1.y,
        p: (p0.p !== undefined && p1.p !== undefined) ? 0.75 * p0.p + 0.25 * p1.p : p0.p
      }

      // R = 0.25 * P0 + 0.75 * P1
      const r: Point = {
        x: 0.25 * p0.x + 0.75 * p1.x,
        y: 0.25 * p0.y + 0.75 * p1.y,
        p: (p0.p !== undefined && p1.p !== undefined) ? 0.25 * p0.p + 0.75 * p1.p : p1.p
      }

      next.push(q)
      next.push(r)
    }

    next.push(current[current.length - 1])
    current = next
  }

  return current
}

/**
 * Calculates simulated pressure based on pointer velocity.
 * Slower movement -> thicker line (higher pressure).
 * Faster movement -> thinner line (lower pressure).
 */
export function calculateSimulatedPressure(
  prevPoint: Point | null,
  currPoint: Point,
  maxVelocity: number = 2.5
): number {
  if (!prevPoint || !prevPoint.t || !currPoint.t) {
    return 0.5
  }

  const dt = Math.max(1, currPoint.t - prevPoint.t)
  const dist = Math.hypot(currPoint.x - prevPoint.x, currPoint.y - prevPoint.y)
  const velocity = dist / dt // px per ms

  // Map velocity [0, maxVelocity] inversely to pressure [1.0, 0.2]
  const normalizedVel = Math.min(1, velocity / maxVelocity)
  const pressure = 1.0 - normalizedVel * 0.75

  // Smooth pressure change
  const prevP = prevPoint.p ?? 0.5
  return prevP * 0.4 + pressure * 0.6
}

/**
 * Full stroke smoother based on stabilization percentage (0-100)
 */
export function smoothStroke(points: Point[], stabilization: number): Point[] {
  if (points.length <= 2) return points
  if (stabilization <= 0) return points

  // Scale: 0-30 -> moving average window 3-5
  // 31-70 -> moving average + 1 Chaikin iteration
  // 71-100 -> moving average + 2 Chaikin iterations
  let result = points
  const windowSize = Math.max(3, Math.min(7, Math.floor(stabilization / 15) * 2 + 1))
  result = movingAverageSmooth(result, windowSize)

  if (stabilization >= 30) {
    const iterations = stabilization >= 70 ? 2 : 1
    result = chaikinSmooth(result, iterations)
  }

  return result
}
