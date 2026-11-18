import { HandwritingFont } from '../model/types'

export const HANDWRITING_FONTS: HandwritingFont[] = [
  { id: 'caveat', name: 'Caveat (Casual Cursive)', fontFamily: "'Caveat', cursive", preview: 'Smooth and expressive cursive handwriting' },
  { id: 'kalam', name: 'Kalam (Warm Marker)', fontFamily: "'Kalam', cursive", preview: 'Warm handwritten marker styling' },
  { id: 'patrick-hand', name: 'Patrick Hand (Neat Print)', fontFamily: "'Patrick Hand', cursive", preview: 'Clean and friendly classroom print' },
  { id: 'shadows', name: 'Shadows Into Light (Delicate)', fontFamily: "'Shadows Into Light', cursive", preview: 'Delicate light script notes' },
  { id: 'reenie', name: 'Reenie Beanie (Fast Scratch)', fontFamily: "'Reenie Beanie', cursive", preview: 'Quick handwritten journal scribble' },
  { id: 'nanum', name: 'Nanum Pen Script (Technical)', fontFamily: "'Nanum Pen Script', cursive", preview: 'Crisp technical pen handwriting' },
  { id: 'gaegu', name: 'Gaegu (Playful Print)', fontFamily: "'Gaegu', cursive", preview: 'Playful rounded handwriting' },
  { id: 'covered', name: 'Covered By Your Grace', fontFamily: "'Covered By Your Grace', cursive", preview: 'Tall condensed handwriting' },
  { id: 'homemade', name: 'Homemade Apple (Vintage)', fontFamily: "'Homemade Apple', cursive", preview: 'Elegant vintage cursive script' },
  { id: 'indie', name: 'Indie Flower (Bold Print)', fontFamily: "'Indie Flower', cursive", preview: 'Buoyant bold casual notes' }
]

/**
 * Deterministic PRNG using Mulberry32
 */
export function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Simple string hash to generate seed
 */
export function stringHash(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return hash
}

export interface CharVariation {
  rotation: number; // degrees
  baselineShift: number; // px
  scale: number; // factor ~ 0.97 .. 1.03
  opacity: number; // ~ 0.94 .. 1.0
  spacing: number; // letter spacing delta
}

/**
 * Calculates deterministic natural handwriting variations for a character
 */
export function getCharacterVariation(
  blockId: string,
  charIndex: number,
  char: string,
  naturalness: number = 70 // 0..100
): CharVariation {
  if (naturalness <= 0) {
    return { rotation: 0, baselineShift: 0, scale: 1, opacity: 1, spacing: 0 }
  }

  const factor = naturalness / 100
  const seed = stringHash(`${blockId}-${charIndex}-${char}`)
  const rng = mulberry32(seed)

  // Rotation: ±1.5° * factor
  const rotation = (rng() * 3 - 1.5) * factor
  // Baseline shift: ±1.2px * factor
  const baselineShift = (rng() * 2.4 - 1.2) * factor
  // Scale: ±3% * factor
  const scale = 1 + (rng() * 0.06 - 0.03) * factor
  // Opacity: -6% * factor
  const opacity = 1 - (rng() * 0.06) * factor
  // Spacing: ±2px * factor
  const spacing = (rng() * 1.5 - 0.75) * factor

  return { rotation, baselineShift, scale, opacity, spacing }
}

/**
 * Generates inline style for handwriting characters with seeded variation
 */
export function getHandwritingCharStyle(
  blockId: string,
  charIndex: number,
  char: string,
  naturalness: number,
  slant: number = 0
): React.CSSProperties {
  const v = getCharacterVariation(blockId, charIndex, char, naturalness)
  const totalRotation = v.rotation + slant

  return {
    display: 'inline-block',
    transform: `rotate(${totalRotation.toFixed(2)}deg) translateY(${v.baselineShift.toFixed(2)}px) scale(${v.scale.toFixed(3)})`,
    opacity: v.opacity,
    marginRight: `${v.spacing.toFixed(2)}px`,
    transition: 'none'
  }
}
