import { describe, it, expect } from 'vitest'
import { HistoryStack, Command } from '../src/store/history'

describe('HistoryStack', () => {
  it('executes, undoes, and redoes commands properly', () => {
    const stack = new HistoryStack(500)
    let value = 0

    const cmd1: Command = {
      description: 'Add 10',
      apply: () => { value += 10 },
      revert: () => { value -= 10 }
    }

    const cmd2: Command = {
      description: 'Multiply by 2',
      apply: () => { value *= 2 },
      revert: () => { value /= 2 }
    }

    stack.execute(cmd1)
    expect(value).toBe(10)
    expect(stack.canUndo()).toBe(true)
    expect(stack.canRedo()).toBe(false)

    stack.execute(cmd2)
    expect(value).toBe(20)

    // Undo cmd2
    stack.undo()
    expect(value).toBe(10)
    expect(stack.canRedo()).toBe(true)

    // Undo cmd1
    stack.undo()
    expect(value).toBe(0)

    // Redo cmd1
    stack.redo()
    expect(value).toBe(10)

    // Redo cmd2
    stack.redo()
    expect(value).toBe(20)
  })

  it('respects maximum depth', () => {
    const stack = new HistoryStack(5)
    for (let i = 0; i < 10; i++) {
      stack.execute({
        description: `Cmd ${i}`,
        apply: () => {},
        revert: () => {}
      })
    }

    let count = 0
    while (stack.undo()) {
      count++
    }
    expect(count).toBe(5)
  })
})
