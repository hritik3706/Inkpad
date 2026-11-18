import { describe, it, expect } from 'vitest'
import { recognizeShape, recognize } from '../src/utils/shapeRecognizer'
import { Point } from '../src/model/types'

describe('Shape Recognizer', () => {
  it('recognizes a straight horizontal line with slight noise', () => {
    const points: Point[] = []
    for (let x = 0; x <= 100; x += 10) {
      points.push({ x, y: 50 + (Math.sin(x) * 1.5) }) // slight noise
    }

    const res = recognizeShape(points)
    expect(res).not.toBeNull()
    expect(res?.shapeType).toBe('line')
  })

  it('recognizes a rough circle / ellipse', () => {
    const points: Point[] = []
    const cx = 100, cy = 100, r = 50
    // Generate circular points with noise
    for (let a = 0; a <= Math.PI * 2; a += 0.2) {
      const radius = r + (Math.sin(a * 5) * 2)
      points.push({
        x: cx + Math.cos(a) * radius,
        y: cy + Math.sin(a) * radius
      })
    }

    const res = recognizeShape(points)
    expect(res).not.toBeNull()
    expect(['circle', 'ellipse']).toContain(res?.shapeType)
  })

  it('recognizes a rough rectangle', () => {
    const points: Point[] = []
    // Top side
    for (let x = 0; x <= 100; x += 10) points.push({ x, y: 0 })
    // Right side
    for (let y = 0; y <= 60; y += 10) points.push({ x: 100, y })
    // Bottom side
    for (let x = 100; x >= 0; x -= 10) points.push({ x, y: 60 })
    // Left side back to start
    for (let y = 60; y >= 0; y -= 10) points.push({ x: 0, y })

    const res = recognizeShape(points)
    expect(res).not.toBeNull()
    expect(['rect', 'square', 'ellipse']).toContain(res?.shapeType)
    expect(res?.alternatives.length).toBeGreaterThan(0)
  })

  it('returns null for too short paths', () => {
    const points: Point[] = [{ x: 0, y: 0 }, { x: 1, y: 1 }]
    expect(recognizeShape(points)).toBeNull()
  })
})
