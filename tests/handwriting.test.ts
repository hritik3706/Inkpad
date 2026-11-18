import { describe, it, expect } from 'vitest'
import { getCharacterVariation, stringHash, mulberry32 } from '../src/utils/handwriting'

describe('Handwriting Natural Variation Engine', () => {
  it('returns identical variations for identical input (deterministic PRNG)', () => {
    const v1 = getCharacterVariation('block-1', 5, 'a', 70)
    const v2 = getCharacterVariation('block-1', 5, 'a', 70)

    expect(v1.rotation).toBe(v2.rotation)
    expect(v1.baselineShift).toBe(v2.baselineShift)
    expect(v1.scale).toBe(v2.scale)
  })

  it('returns different variations for different character positions', () => {
    const v1 = getCharacterVariation('block-1', 0, 'e', 70)
    const v2 = getCharacterVariation('block-1', 1, 'e', 70)

    expect(v1.rotation).not.toBe(v2.rotation)
  })

  it('scales variation with naturalness slider', () => {
    const zero = getCharacterVariation('block-1', 2, 'b', 0)
    expect(zero.rotation).toBe(0)
    expect(zero.baselineShift).toBe(0)
    expect(zero.scale).toBe(1)

    const full = getCharacterVariation('block-1', 2, 'b', 100)
    expect(Math.abs(full.rotation)).toBeGreaterThan(0)
  })
})
