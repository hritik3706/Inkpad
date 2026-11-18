import { describe, it, expect } from 'vitest'
import { DwellDetector } from '../src/utils/DwellDetector'

describe('DwellDetector', () => {
  it('fires isDwelling() after 750ms without leaving the 6px radius', () => {
    let clock = 0
    const dd = new DwellDetector({ ms: 750, radius: 6, now: () => clock })

    dd.move(100, 100)         // sets anchor, since=0
    clock = 400
    dd.move(102, 101)         // within 6px — returns false, anchor unchanged
    clock = 760

    expect(dd.isDwelling()).toBe(true)
  })

  it('move() returns true when anchor is reset (>6px), false when within radius', () => {
    let clock = 0
    const dd = new DwellDetector({ ms: 750, radius: 6, now: () => clock })

    expect(dd.move(100, 100)).toBe(true)   // first call always resets (null anchor)
    expect(dd.move(102, 101)).toBe(false)  // within 6px
    expect(dd.move(110, 100)).toBe(true)   // 10px jump — resets anchor
  })

  it('does NOT fire when pointer drifts beyond radius before timeout', () => {
    let clock = 0
    const d2 = new DwellDetector({ ms: 750, radius: 6, now: () => clock })

    // Slowly drift 7px per step — always resets anchor
    for (let i = 0; i < 20; i++) {
      d2.move(100 + i * 7, 100)
      clock += 40
    }

    expect(d2.isDwelling()).toBe(false)
  })

  it('reset() clears dwell state', () => {
    let clock = 0
    const dd = new DwellDetector({ ms: 100, radius: 6, now: () => clock })
    dd.move(50, 50)
    clock = 200
    expect(dd.isDwelling()).toBe(true)
    dd.reset()
    expect(dd.isDwelling()).toBe(false)
  })
})
