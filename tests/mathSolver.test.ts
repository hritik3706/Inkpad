import { describe, it, expect, beforeEach } from 'vitest'
import { evaluateMathExpression, clearMathContext } from '../src/utils/mathSolver'

describe('Typed Math Solver', () => {
  beforeEach(() => {
    clearMathContext()
  })

  it('evaluates basic arithmetic expressions ending in =', () => {
    const res1 = evaluateMathExpression('24*7=')
    expect(res1).not.toBeNull()
    expect(res1?.answer).toBe('168')

    const res2 = evaluateMathExpression('12 * (3 + 4) =')
    expect(res2).not.toBeNull()
    expect(res2?.answer).toBe('84')
  })

  it('handles division and decimals gracefully', () => {
    const res = evaluateMathExpression('10 / 4 =')
    expect(res).not.toBeNull()
    expect(res?.answer).toBe('2.5')
  })

  it('supports variables assignment and subsequent evaluation', () => {
    const assign = evaluateMathExpression('x = 5 =')
    expect(assign).not.toBeNull()
    expect(assign?.answer).toBe('5')

    const evalExpr = evaluateMathExpression('x * 3 =')
    expect(evalExpr).not.toBeNull()
    expect(evalExpr?.answer).toBe('15')
  })

  it('ignores strings not ending in =', () => {
    expect(evaluateMathExpression('24 * 7')).toBeNull()
    expect(evaluateMathExpression('hello world')).toBeNull()
  })
})
