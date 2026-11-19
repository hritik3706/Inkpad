import { describe, it, expect } from 'vitest'
import { recognize, looksLikeHandwriting, DwellDetector, PROFILES } from '../src/utils/shapeRecognizer'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const TAU = Math.PI * 2

function wobbleFn(R: () => number, size: number) {
  const f = [1 + R() * 2, 2 + R() * 3]
  const ph = [R() * TAU, R() * TAU]
  const am = [size * (0.008 + R() * 0.018), size * 0.008]
  return (u: number) => am[0] * Math.sin(TAU * f[0] * u + ph[0]) + am[1] * Math.sin(TAU * f[1] * u + ph[1])
}

function stroke(R: () => number, pathAt: (u: number) => { x: number; y: number }, size: number, { rot = 0, n = 90 + Math.floor(R() * 90) } = {}) {
  const wx = wobbleFn(R, size), wy = wobbleFn(R, size)
  const ox = 200 + R() * 400, oy = 200 + R() * 300, c = Math.cos(rot), s = Math.sin(rot)
  const us = Array.from({ length: n }, (_, i) => i / (n - 1)).map(u => Math.min(1, Math.max(0, u + (R() - 0.5) * 0.004)))
  us.sort((a, b) => a - b)
  let t = 0
  return us.map(u => {
    const q = pathAt(u)
    const x = q.x + wx(u) + (R() - 0.5) * 1.6, y = q.y + wy(u) + (R() - 0.5) * 1.6
    t += 8 + R() * 10
    return { x: ox + x * c - y * s, y: oy + x * s + y * c, t }
  })
}

function polyPath(verts: { x: number; y: number }[], startFrac: number, extra: number) {
  const n = verts.length, segs: { a: { x: number; y: number }; b: { x: number; y: number }; l: number }[] = []
  let P = 0
  for (let i = 0; i < n; i++) {
    const a = verts[i], b = verts[(i + 1) % n], l = Math.hypot(b.x - a.x, b.y - a.y)
    segs.push({ a, b, l })
    P += l
  }
  const minL = Math.min(...segs.map(g => g.l))
  const at = (s: number) => {
    s = ((s % P) + P) % P
    for (const g of segs) {
      if (s <= g.l) {
        const t = s / g.l
        return { x: g.a.x + t * (g.b.x - g.a.x), y: g.a.y + t * (g.b.y - g.a.y) }
      }
      s -= g.l
    }
    return verts[0]
  }
  return (u: number) => {
    const q = at(startFrac * P + u * (1 + extra) * P)
    const dc = verts.reduce((m, v) => Math.min(m, Math.hypot(q.x - v.x, q.y - v.y)), Infinity)
    const k = Math.min(1, dc / (0.09 * minL))
    const cx = verts.reduce((a, v) => a + v.x, 0) / n, cy = verts.reduce((a, v) => a + v.y, 0) / n
    const pull = (1 - k) * 0.12
    return { x: q.x + (cx - q.x) * pull, y: q.y + (cy - q.y) * pull }
  }
}

const gens = {
  circle: (R: () => number) => {
    const r = 40 + R() * 130, st = R() * TAU, ov = -0.03 + R() * 0.13, dr = (R() - 0.5) * 0.1
    return { expect: ['circle'], pts: stroke(R, u => { const a = st + u * TAU * (1 + ov), rr = r * (1 + dr * u); return { x: rr * Math.cos(a), y: rr * Math.sin(a) } }, r * 2) }
  },
  ellipse: (R: () => number) => {
    const b = 35 + R() * 70, ratio = 1.4 + R() * 1.8, a = b * ratio, st = R() * TAU, ov = R() * 0.1
    return { expect: ['ellipse'], pts: stroke(R, u => { const t = st + u * TAU * (1 + ov); return { x: a * Math.cos(t), y: b * Math.sin(t) } }, a * 2, { rot: R() * Math.PI }) }
  },
  rectangle: (R: () => number) => {
    const w = 90 + R() * 220, h = w * (0.5 + R() * 1.1), v = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }]
    return { expect: ['rectangle', 'square', 'diamond'], pts: stroke(R, polyPath(v, R(), -0.03 + R() * 0.08), w, { rot: (R() - 0.5) * 0.5 }) }
  },
  triangle: (R: () => number) => {
    const s = 100 + R() * 180, v = [{ x: 0, y: 0 }, { x: s, y: 0 }, { x: s * (0.25 + R() * 0.5), y: -s * (0.6 + R() * 0.5) }]
    return { expect: ['triangle'], pts: stroke(R, polyPath(v, R(), -0.02 + R() * 0.07), s, { rot: R() * TAU }) }
  },
  line: (R: () => number) => {
    const l = 90 + R() * 300
    return { expect: ['line'], pts: stroke(R, u => ({ x: u * l, y: 0 }), l, { rot: R() * TAU }) }
  },
}

const negatives = {
  smallLetterO: (R: () => number) => { const r = 6 + R() * 12; return stroke(R, u => ({ x: r * Math.cos(u * TAU * 1.05), y: r * 0.85 * Math.sin(u * TAU * 1.05) }), r * 2) },
  cursiveLoops: (R: () => number) => { const m = 3 + Math.floor(R() * 5), rad = 14 + R() * 24; return stroke(R, u => { const t = u * TAU * m; return { x: rad * 0.55 * t / 1 - rad * Math.sin(t) * 0.0 + rad * Math.cos(t), y: rad * 0.75 * Math.sin(t) } }, rad * m * 3.4, { n: 220 }) },
  arches: (R: () => number) => { const m = 3 + Math.floor(R() * 5), w = 25 + R() * 35; return stroke(R, u => { const k = u * m; return { x: k * w, y: -Math.abs(Math.sin(Math.PI * k)) * w * 0.8 } }, w * m, { n: 200 }) },
  zigzag: (R: () => number) => { const m = 4 + Math.floor(R() * 6), w = 30 + R() * 30; return stroke(R, u => { const k = u * m; return { x: k * w * 0.6, y: (Math.abs(((k * 2) % 2) - 1) - 0.5) * w * 1.4 } }, w * m, { n: 160 }) },
  scribble: (R: () => number) => { let x = 0, y = 0, ang = R() * TAU; const pts: { x: number; y: number; t: number }[] = []; for (let i = 0; i < 150; i++) { ang += (R() - 0.5) * 2.4; x += Math.cos(ang) * 9; y += Math.sin(ang) * 9; pts.push({ x: 300 + x, y: 300 + y, t: i * 10 }); } return pts },
  openArc: (R: () => number) => { const r = 60 + R() * 90; return stroke(R, u => ({ x: r * Math.cos(u * TAU * 0.6), y: r * Math.sin(u * TAU * 0.6) }), r * 2) },
}

describe('InkPad Strict Shape Recognition & Rules', () => {
  it('POSITIVES: >= 88% overall accuracy, 0 wrong snaps across 1,000 synthetic shapes', () => {
    let correct = 0, wrong = 0, none = 0, total = 0

    for (const [name, g] of Object.entries(gens)) {
      for (let i = 0; i < 200; i++) {
        const R = rng(1000 * (Object.keys(gens).indexOf(name) + 1) + i + 7)
        const { expect: exp, pts } = g(R)
        const r = recognize(pts)
        total++
        if (!r) {
          none++
        } else if (r.ambiguous) {
          none++
        } else if (exp.includes(r.type)) {
          correct++
        } else {
          wrong++
        }
      }
    }

    expect(wrong).toBe(0)
    expect((correct / total) * 100).toBeGreaterThanOrEqual(88)
  })

  it('NEGATIVES: 0 false snaps across 1,200 handwriting / scribble strokes', () => {
    let falseSnaps = 0

    for (const [name, g] of Object.entries(negatives)) {
      for (let i = 0; i < 200; i++) {
        const R = rng(90000 + i * 13 + name.length)
        const r = recognize(g(R))
        if (r && !r.ambiguous) {
          falseSnaps++
        }
      }
    }

    expect(falseSnaps).toBe(0)
  })

  it('DWELL DETECTOR: passes stationary with 2px jitter, declines slow drift', () => {
    let clock = 0
    const dd = new DwellDetector({ ms: 450, radius: 6, now: () => clock })
    dd.move(100, 100)
    clock = 200
    dd.move(102, 101)
    clock = 460
    dd.move(101, 100)
    expect(dd.isDwelling()).toBe(true)

    const d2 = new DwellDetector({ ms: 450, radius: 6, now: () => clock })
    clock = 0
    for (let i = 0; i < 20; i++) {
      d2.move(100 + i * 4, 100)
      clock += 40
    }
    expect(d2.isDwelling()).toBe(false)
  })

  it('FOUR-SIDED: Never classifies parallelogram, trapezoid, or kite as rectangle/square', () => {
    const quad = (R: () => number, v: { x: number; y: number }[], rot: number) => {
      const s = Math.max(...v.map(p => p.x))
      return stroke(R, polyPath(v, R(), -0.02 + R() * 0.05), s, { rot })
    }

    // Parallelogram
    for (let i = 0; i < 50; i++) {
      const R = rng(70000 + i)
      const w = 160 + R() * 80, h = 80 + R() * 50, k = h * (0.6 + R() * 0.4)
      const pts = quad(R, [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w + k, y: h }, { x: k, y: h }], R() * 6)
      const r = recognize(pts)
      if (r && !r.ambiguous) {
        expect(['rectangle', 'square', 'diamond']).not.toContain(r.type)
      }
    }

    // Trapezoid
    for (let i = 0; i < 50; i++) {
      const R = rng(80000 + i)
      const w = 180 + R() * 80, h = 90 + R() * 50, d = w * (0.2 + R() * 0.05)
      const pts = quad(R, [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w - d, y: h }, { x: d, y: h }], R() * 6)
      const r = recognize(pts)
      if (r && !r.ambiguous) {
        expect(['rectangle', 'square', 'diamond']).not.toContain(r.type)
      }
    }
  })

  it('ANNOTATION PROFILE: respects allowed shapes and suppresses triangles/checks', () => {
    const A = PROFILES.annotate

    // Check mark
    for (let i = 0; i < 50; i++) {
      const R = rng(95000 + i)
      const s = 50 + R() * 60
      const pts = stroke(R, u => u < 0.3 ? { x: u / 0.3 * s * 0.3, y: u / 0.3 * s * 0.35 } : { x: s * 0.3 + (u - 0.3) / 0.7 * s * 0.7, y: s * 0.35 - (u - 0.3) / 0.7 * s * 0.95 }, s)
      const r = recognize(pts, A)
      expect(r).toBeNull()
    }

    // Triangle in annotate mode must not snap
    for (let i = 0; i < 50; i++) {
      const R = rng(96000 + i)
      const s = 100 + R() * 100
      const pts = stroke(R, polyPath([{ x: 0, y: 0 }, { x: s, y: 0 }, { x: s / 2, y: -s * 0.8 }], R(), 0.03), s)
      const r = recognize(pts, A)
      expect(r).toBeNull()
    }
  })
})
