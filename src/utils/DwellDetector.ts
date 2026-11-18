/**
 * DwellDetector — anchor-based hold detection.
 * Fires after the pointer stays within `radius` px for at least `ms` milliseconds.
 */
export class DwellDetector {
  ms: number
  radius: number
  now: () => number
  anchor: { x: number; y: number } | null = null
  since: number = 0

  constructor({
    ms = 750,
    radius = 6,
    now = () => performance.now(),
  }: { ms?: number; radius?: number; now?: () => number } = {}) {
    this.ms = ms
    this.radius = radius
    this.now = now
  }

  reset(): void {
    this.anchor = null
    this.since = 0
  }

  move(x: number, y: number): boolean {
    if (
      !this.anchor ||
      Math.hypot(x - this.anchor.x, y - this.anchor.y) > this.radius
    ) {
      this.anchor = { x, y }
      this.since = this.now()
      return true  // anchor was reset — pointer moved significantly
    }
    return false  // still within radius, dwell timer should keep running
  }

  isDwelling(): boolean {
    return !!this.anchor && this.now() - this.since >= this.ms
  }
}
