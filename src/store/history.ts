export interface Command {
  id?: string;
  description: string;
  timestamp?: number;
  apply: () => void;
  revert: () => void;
  canMerge?: (prev: Command) => boolean;
}

export class HistoryStack {
  private undoStack: Command[] = []
  private redoStack: Command[] = []
  private maxDepth: number = 500
  private listeners: (() => void)[] = []

  constructor(maxDepth: number = 500) {
    this.maxDepth = maxDepth
  }

  execute(command: Command) {
    command.apply()
    command.timestamp = command.timestamp || Date.now()

    // Try to merge with previous command if continuous action
    if (
      this.undoStack.length > 0 &&
      command.canMerge &&
      command.canMerge(this.undoStack[this.undoStack.length - 1])
    ) {
      // Merged, just notify
      this.notify()
      return
    }

    this.undoStack.push(command)
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack.shift()
    }
    this.redoStack = [] // clear redo on new action
    this.notify()
  }

  undo(): boolean {
    if (this.undoStack.length === 0) return false
    const command = this.undoStack.pop()!
    command.revert()
    this.redoStack.push(command)
    this.notify()
    return true
  }

  redo(): boolean {
    if (this.redoStack.length === 0) return false
    const command = this.redoStack.pop()!
    command.apply()
    this.undoStack.push(command)
    this.notify()
    return true
  }

  canUndo(): boolean {
    return this.undoStack.length > 0
  }

  canRedo(): boolean {
    return this.redoStack.length > 0
  }

  clear() {
    this.undoStack = []
    this.redoStack = []
    this.notify()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  private notify() {
    this.listeners.forEach(l => l())
  }
}
