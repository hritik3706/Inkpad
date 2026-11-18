import { describe, it, expect } from 'vitest'
import {
  distToSegment,
  getObjectBoundingBox,
  hitTestObject,
  splitStroke
} from '../src/utils/geometry'
import { Stroke } from '../src/model/types'

describe('Geometry & Hit Testing', () => {
  it('calculates distToSegment accurately', () => {
    const v = { x: 0, y: 0 }
    const w = { x: 10, y: 0 }
    const p1 = { x: 5, y: 5 }
    expect(distToSegment(p1, v, w)).toBe(5)

    const p2 = { x: 15, y: 0 }
    expect(distToSegment(p2, v, w)).toBe(5)
  })

  it('computes stroke bounding box correctly', () => {
    const stroke: Stroke = {
      id: 's1',
      kind: 'stroke',
      tool: 'pen',
      points: [
        { x: 10, y: 20 },
        { x: 50, y: 80 }
      ],
      color: '#000',
      width: 4,
      opacity: 1,
      smoothing: 0,
      blend: 'normal',
      transform: { x: 0, y: 0 },
      zIndex: 1
    }

    const bbox = getObjectBoundingBox(stroke)
    expect(bbox.minX).toBe(8) // 10 - width/2
    expect(bbox.minY).toBe(18) // 20 - width/2
    expect(bbox.maxX).toBe(52) // 50 + width/2
    expect(bbox.maxY).toBe(82) // 80 + width/2
  })

  it('hit tests stroke with tolerance', () => {
    const stroke: Stroke = {
      id: 's1',
      kind: 'stroke',
      tool: 'pen',
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 }
      ],
      color: '#000',
      width: 2,
      opacity: 1,
      smoothing: 0,
      blend: 'normal',
      transform: { x: 0, y: 0 },
      zIndex: 1
    }

    expect(hitTestObject({ x: 50, y: 2 }, stroke, 4)).toBe(true)
    expect(hitTestObject({ x: 50, y: 50 }, stroke, 4)).toBe(false)
  })

  it('splitStroke cuts a stroke into multiple segments when erased', () => {
    const stroke: Stroke = {
      id: 's1',
      kind: 'stroke',
      tool: 'pen',
      points: [
        { x: 0, y: 0 },
        { x: 20, y: 0 },
        { x: 40, y: 0 },
        { x: 60, y: 0 },
        { x: 80, y: 0 },
        { x: 100, y: 0 }
      ],
      color: '#000',
      width: 2,
      opacity: 1,
      smoothing: 0,
      blend: 'normal',
      transform: { x: 0, y: 0 },
      zIndex: 1
    }

    // Erase center around x: 50
    const result = splitStroke(stroke, { x: 50, y: 0 }, 15)
    expect(result.length).toBe(2)
  })
})
