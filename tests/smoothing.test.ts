import { describe, it, expect } from 'vitest'
import {
  LazyBrush,
  movingAverageSmooth,
  chaikinSmooth,
  calculateSimulatedPressure,
  smoothStroke
} from '../src/utils/smoothing'
import { Point } from '../src/model/types'

describe('LazyBrush Stabilizer', () => {
  it('follows cursor after rope radius is exceeded', () => {
    const lazy = new LazyBrush(20)
    lazy.start(0, 0)

    // Move within radius -> brush should stay at origin
    const res1 = lazy.update(10, 0)
    expect(res1.rope).toBe(false)
    expect(res1.brush.x).toBe(0)
    expect(res1.brush.y).toBe(0)

    // Move past radius (dist = 30 > 20) -> brush moves towards cursor by dist - radius (30 - 20 = 10)
    const res2 = lazy.update(30, 0)
    expect(res2.rope).toBe(true)
    expect(res2.brush.x).toBeCloseTo(10, 1)
    expect(res2.brush.y).toBe(0)
  })

  it('handles zero radius directly', () => {
    const lazy = new LazyBrush(0)
    lazy.start(5, 5)
    const res = lazy.update(50, 50)
    expect(res.brush.x).toBe(50)
    expect(res.brush.y).toBe(50)
  })
})

describe('Moving Average & Chaikin Smoothing', () => {
  const points: Point[] = [
    { x: 0, y: 0 },
    { x: 10, y: 20 },
    { x: 20, y: 0 },
    { x: 30, y: 20 },
    { x: 40, y: 0 }
  ]

  it('movingAverageSmooth preserves endpoints and reduces peaks', () => {
    const smoothed = movingAverageSmooth(points, 3)
    expect(smoothed[0]).toEqual(points[0])
    expect(smoothed[smoothed.length - 1]).toEqual(points[points.length - 1])
    // The peak at index 1 (y: 20) should be smoothed down
    expect(smoothed[1].y).toBeLessThan(20)
  })

  it('chaikinSmooth increases point count and generates smooth curves', () => {
    const smoothed = chaikinSmooth(points, 1)
    expect(smoothed.length).toBeGreaterThan(points.length)
    expect(smoothed[0]).toEqual(points[0])
    expect(smoothed[smoothed.length - 1]).toEqual(points[points.length - 1])
  })

  it('smoothStroke applies higher iterations with higher stabilization', () => {
    const low = smoothStroke(points, 20)
    const high = smoothStroke(points, 80)
    expect(high.length).toBeGreaterThanOrEqual(low.length)
  })
})

describe('Simulated Velocity Pressure', () => {
  it('gives lower pressure for fast movement and higher for slow movement', () => {
    const p1: Point = { x: 0, y: 0, t: 1000 }
    // Slow movement: 2px in 100ms = 0.02 px/ms
    const pSlow: Point = { x: 2, y: 0, t: 1100 }
    const pressureSlow = calculateSimulatedPressure(p1, pSlow)

    // Fast movement: 200px in 10ms = 20 px/ms
    const pFast: Point = { x: 200, y: 0, t: 1010 }
    const pressureFast = calculateSimulatedPressure(p1, pFast)

    expect(pressureSlow).toBeGreaterThan(pressureFast)
  })
})
