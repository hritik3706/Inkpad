import * as math from 'mathjs'

// Maintains variable context per document/note
const variableContext: Record<string, any> = {}

export interface MathResult {
  expression: string;
  answer: string;
  fullEquation: string;
}

export function evaluateMathExpression(input: string): MathResult | null {
  const trimmed = input.trim()
  if (!trimmed.endsWith('=')) return null

  const expr = trimmed.slice(0, -1).trim()
  if (!expr) return null

  try {
    // If it contains variable assignment, e.g. "x = 5"
    if (expr.includes('=') && !expr.includes('==')) {
      const parts = expr.split('=')
      const varName = parts[0].trim()
      const valExpr = parts[1].trim()
      const val = math.evaluate(valExpr, variableContext)
      variableContext[varName] = val
      return {
        expression: expr,
        answer: String(val),
        fullEquation: `${expr} = ${val}`
      }
    }

    const result = math.evaluate(expr, variableContext)
    let formatted: string
    if (typeof result === 'number') {
      formatted = Number.isInteger(result) ? String(result) : result.toFixed(4).replace(/\.?0+$/, '')
    } else {
      formatted = String(result)
    }

    return {
      expression: expr,
      answer: formatted,
      fullEquation: `${expr} = ${formatted}`
    }
  } catch {
    return null
  }
}

export function clearMathContext() {
  for (const k in variableContext) {
    delete variableContext[k]
  }
}
