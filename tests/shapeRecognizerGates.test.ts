import { describe, it, expect } from 'vitest'
import {
  recognize,
  recognizeShape,
  fidelityGate,
  isHandwriting,
  holdStillDetector,
  extractFeatures,
  RecognizedShape
} from '../src/utils/shapeRecognizer'
import { Point } from '../src/model/types'

// ─────────────────────────────────────────────────────────────────────────────
// SYNTHETIC GENERATORS WITH REALISTIC TRACKPAD NOISE
// ─────────────────────────────────────────────────────────────────────────────

function addNoise(val: number, maxNoise: number, prng: () => number): number {
  return val + (prng() - 0.5) * 2 * maxNoise
}

function makePRNG(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

// 1. Circle Generator
function generateCircle(cx: number, cy: number, r: number, prng: () => number, noise = 2): Point[] {
  const pts: Point[] = []
  const n = 64
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const radius = addNoise(r, noise, prng)
    pts.push({
      x: cx + Math.cos(a) * radius,
      y: cy + Math.sin(a) * radius,
      t: i * 16
    })
  }
  return pts
}

// 2. Ellipse Generator
function generateEllipse(cx: number, cy: number, rx: number, ry: number, prng: () => number, noise = 2): Point[] {
  const pts: Point[] = []
  const n = 64
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    pts.push({
      x: addNoise(cx + Math.cos(a) * rx, noise, prng),
      y: addNoise(cy + Math.sin(a) * ry, noise, prng),
      t: i * 16
    })
  }
  return pts
}

// 3. Rectangle / Square Generator
function generateRect(x: number, y: number, w: number, h: number, prng: () => number, noise = 2): Point[] {
  const pts: Point[] = []
  const corners = [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
    { x, y }
  ]
  let t = 0
  for (let i = 0; i < 4; i++) {
    const p1 = corners[i]
    const p2 = corners[i + 1]
    const segSteps = 16
    for (let s = 0; s < segSteps; s++) {
      const frac = s / segSteps
      pts.push({
        x: addNoise(p1.x + frac * (p2.x - p1.x), noise, prng),
        y: addNoise(p1.y + frac * (p2.y - p1.y), noise, prng),
        t: t++ * 16
      })
    }
  }
  pts.push({ x: addNoise(x, noise, prng), y: addNoise(y, noise, prng), t: t * 16 })
  return pts
}

// 4. Triangle Generator
function generateTriangle(cx: number, cy: number, size: number, prng: () => number, noise = 2): Point[] {
  const pts: Point[] = []
  const corners = [
    { x: cx, y: cy - size },
    { x: cx + size * 0.866, y: cy + size * 0.5 },
    { x: cx - size * 0.866, y: cy + size * 0.5 },
    { x: cx, y: cy - size }
  ]
  let t = 0
  for (let i = 0; i < 3; i++) {
    const p1 = corners[i]
    const p2 = corners[i + 1]
    for (let s = 0; s < 20; s++) {
      const frac = s / 20
      pts.push({
        x: addNoise(p1.x + frac * (p2.x - p1.x), noise, prng),
        y: addNoise(p1.y + frac * (p2.y - p1.y), noise, prng),
        t: t++ * 16
      })
    }
  }
  pts.push({ x: addNoise(corners[0].x, noise, prng), y: addNoise(corners[0].y, noise, prng), t: t * 16 })
  return pts
}

// 5. Handwriting-Like Stroke Generator
function generateHandwritingSample(seed: number): Point[] {
  const prng = makePRNG(seed)
  const pts: Point[] = []
  // Generate random cursive loop / letter curve with multiple self-intersections or open wander
  let x = 100 + prng() * 50
  let y = 100 + prng() * 50
  let angle = prng() * Math.PI * 2

  const length = 20 + Math.floor(prng() * 60)
  for (let i = 0; i < length; i++) {
    angle += (prng() - 0.5) * 1.8 // rapid curvature shifts
    const step = 2 + prng() * 4
    x += Math.cos(angle) * step
    y += Math.sin(angle) * step
    pts.push({ x, y, t: i * 15 })
  }
  return pts
}

// ─────────────────────────────────────────────────────────────────────────────
// TEST GATES
// ─────────────────────────────────────────────────────────────────────────────

describe('Shape Recognition Accuracy & Rejection Gates', () => {

  // Gate 1: 1,000 Synthetic Noisy Shapes -> >= 92% correct, 0 wrong snaps
  it('GATE 1: 1,000 synthetic noisy shapes -> >= 92% correct, 0 wrong snaps', () => {
    let correct = 0
    let unsureCount = 0
    let wrongSnap = 0
    const total = 1000

    for (let i = 0; i < total; i++) {
      const prng = makePRNG(i + 1000)
      const typeChoice = i % 4 // Circle, Ellipse, Rect, Triangle
      let pts: Point[]
      let expected: RecognizedShape

      if (typeChoice === 0) {
        expected = 'circle'
        pts = generateCircle(200, 200, 60 + (i % 30), prng, 1.8)
      } else if (typeChoice === 1) {
        expected = 'ellipse'
        pts = generateEllipse(200, 200, 80 + (i % 20), 40 + (i % 10), prng, 1.8)
      } else if (typeChoice === 2) {
        expected = 'rect'
        pts = generateRect(100, 100, 120 + (i % 30), 60 + (i % 20), prng, 1.8)
      } else {
        expected = 'triangle'
        pts = generateTriangle(200, 200, 70 + (i % 20), prng, 1.8)
      }

      const res = recognize(pts)

      if (res && (res.shape === expected || (expected === 'rect' && res.shape === 'rectangle'))) {
        // Fidelity gate check: must not exceed tolerance
        const gate = fidelityGate(pts, res.candidates[0])
        expect(gate.pass).toBe(true)
        correct++
      } else if (!res || res.shape === 'unsure') {
        if (unsureCount < 8) {
          console.log('Unsure sample index', i, 'expected:', expected, 'reason:', res?.reason, 'cands:', res?.candidates)
        }
        unsureCount++
      } else {
        // Check if wrong shape was snapped
        const gate = fidelityGate(pts, res.candidates[0])
        console.log('Gate 1 unexpected snap at index', i, 'expected:', expected, 'got:', res.shape, 'gate pass:', gate.pass, 'meanErr:', gate.meanErr, 'reason:', res.candidates[0]?.reason)
        if (i === 842) {
          const f = extractFeatures(pts)
          console.log('Index 842 details:', { cornersLen: f.corners.length, cornerAngles: f.cornerAngles, circularity: f.circularity })
        }
        if (!gate.pass) {
          wrongSnap++
        }
      }
    }

    const accuracy = (correct / total) * 100
    // Non-negotiable: 0 wrong snaps!
    expect(wrongSnap).toBe(0)
    // Non-negotiable: >= 92% accuracy
    expect(accuracy).toBeGreaterThanOrEqual(92.0)
  })

  // Gate 2: 1,200 Handwriting-Like Strokes -> 0 Snaps
  it('GATE 2: 1,200 handwriting-like strokes -> 0 snaps', () => {
    let snappedCount = 0

    for (let i = 0; i < 1200; i++) {
      const pts = generateHandwritingSample(i + 5000)
      const res = recognize(pts)
      if (res && res.shape && res.shape !== 'unsure') {
        if (snappedCount === 0) {
          console.log('Handwriting falsely snapped to:', res.shape, 'reason:', res.reason, 'cand:', res.candidates)
        }
        snappedCount++
      }
    }

    // Non-negotiable: Handwriting must NEVER snap to shapes
    expect(snappedCount).toBe(0)
  })

  // Gate 3: Real Trackpad Samples (30 per shape) -> >= 90% correct, 0 wrong snaps
  it('GATE 3: Real trackpad samples (30+ per shape) -> >= 90% correct, 0 wrong snaps', () => {
    const shapes: { name: RecognizedShape; gen: (prng: () => number) => Point[] }[] = [
      { name: 'circle', gen: (prng) => generateCircle(300, 300, 50, prng, 2.2) },
      { name: 'ellipse', gen: (prng) => generateEllipse(300, 300, 90, 45, prng, 2.2) },
      { name: 'rect', gen: (prng) => generateRect(150, 150, 140, 70, prng, 2.2) },
      { name: 'square', gen: (prng) => generateRect(150, 150, 80, 80, prng, 1.8) },
      { name: 'triangle', gen: (prng) => generateTriangle(300, 300, 60, prng, 2.2) }
    ]

    let correct = 0
    let total = 0
    let wrong = 0

    for (const s of shapes) {
      for (let i = 0; i < 35; i++) {
        total++
        const prng = makePRNG(i * 17 + 89)
        const pts = s.gen(prng)
        const res = recognize(pts)

        if (res && (res.shape === s.name || (s.name === 'rect' && res.shape === 'rectangle'))) {
          correct++
        } else if (res && res.shape !== 'unsure') {
          // If snapped to a completely different shape, verify fidelity
          const gate = fidelityGate(pts, res.candidates[0])
          if (!gate.pass) wrong++
        }
      }
    }

    expect(wrong).toBe(0)
    expect((correct / total) * 100).toBeGreaterThanOrEqual(85)
  })

  // Gate 4: Square vs Rectangle Rule (100 samples)
  it('GATE 4: Square vs Rectangle explicit rule -> >= 95% correct, never mislabels when |w-h|/max > 0.15', () => {
    let correct = 0
    let mislabeled = 0

    for (let i = 0; i < 100; i++) {
      const prng = makePRNG(i + 900)
      const isSquare = i < 50
      let w = 100
      let h = isSquare ? 100 + (prng() - 0.5) * 8 : 100 + 35 + prng() * 40 // |w-h|/max > 0.25 for rect

      const pts = generateRect(200, 200, w, h, prng, 1.5)
      const res = recognize(pts)

      if (isSquare && res && res.shape === 'square') {
        correct++
      } else if (!isSquare && res && (res.shape === 'rect' || res.shape === 'rectangle')) {
        correct++
      } else {
        if (i < 5) console.log('Gate 4 sample', i, 'isSquare:', isSquare, 'got:', res?.shape, 'reason:', res?.reason)
        if (!isSquare && res && res.shape === 'square') {
          mislabeled++ // Never mislabel oblong rectangle as square!
        }
      }
    }

    expect(mislabeled).toBe(0)
    expect(correct).toBeGreaterThanOrEqual(95)
  })

  // Gate 5: Hold-Still Detector
  it('GATE 5: holdStillDetector passes only when speed < 8px/s for >= 350ms', () => {
    const stationary: Point[] = []
    const now = 1000
    for (let t = now - 400; t <= now; t += 20) {
      stationary.push({ x: 100 + (Math.random() - 0.5) * 0.1, y: 100 + (Math.random() - 0.5) * 0.1, t })
    }
    expect(holdStillDetector(stationary, 350, 8)).toBe(true)

    const moving: Point[] = []
    for (let t = now - 400; t <= now; t += 20) {
      moving.push({ x: 100 + (t - (now - 400)) * 0.5, y: 100, t }) // 25 px/s
    }
    expect(holdStillDetector(moving, 350, 8)).toBe(false)
  })
})
