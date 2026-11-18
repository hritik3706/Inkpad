import { describe, it, expect } from 'vitest'
import { DwellDetector } from '../src/utils/DwellDetector'

describe('DwellDetector', () => {
  it('fires isDwelling() after 750ms without leaving the 6px radius', () => {
    let clock = 0
    const dd = new DwellDetector({ ms: 750, radius: 6, now: () => clock })

    dd.move(100, 100)
    clock = 400
    // Small nudge inside radius — should NOT reset anchor
    dd.move(102, 101)
    clock = 760

    expect(dd.isDwelling()).toBe(true)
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

  it('new anchor set after leaving radius', () => {
    let clock = 0
    const dd = new DwellDetector({ ms: 750, radius: 6, now: () => clock })
    dd.move(0, 0)
    clock = 400
    dd.move(10, 0) // 10px jump — resets anchor
    clock = 400 + 760  // only 760ms since new anchor
    expect(dd.isDwelling()).toBe(true)
  })
})
