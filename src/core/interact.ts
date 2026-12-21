import * as T from 'three'
import type { Action, Focus } from './scene'

export interface Interactable {
  point: T.Vector3
  radius: number
  range: number
  when?: (eye: T.Vector3) => boolean
  label: () => string
  use: (eye: T.Vector3) => Action
}

export class InteractionList {
  private readonly items: Interactable[] = []
  private readonly columns: { x: number; z: number; bottom: number; top: number; radius: number }[] = []

  pillar(x: number, z: number, bottom: number, top: number, radius: number) {
    this.columns.push({ x, z, bottom, top, radius })
  }

  private obscured(eye: T.Vector3, delta: T.Vector3) {
    const lenSq = delta.x ** 2 + delta.z ** 2
    if (lenSq < 1e-8) return false
    for (const p of this.columns) {
      const x = p.x - eye.x,
        z = p.z - eye.z
      const t = (x * delta.x + z * delta.z) / lenSq
      if (t <= 0 || t >= 1) continue
      const height = eye.y + t * delta.y
      if (height < p.bottom || height > p.top) continue
      if ((x - delta.x * t) ** 2 + (z - delta.z * t) ** 2 <= p.radius ** 2) return true
    }
    return false
  }
  private readonly offset = new T.Vector3()

  add(...items: Interactable[]) {
    this.items.push(...items)
  }

  /** Widening cone lets the visitor interact naturally without a center crosshair. */
  target(eye: T.Vector3, direction: T.Vector3): Focus | null {
    let best: Interactable | undefined
    let bestScore = Infinity
    for (const item of this.items) {
      if (item.when && !item.when(eye)) continue
      const delta = this.offset.subVectors(item.point, eye)
      const distanceSq = delta.lengthSq()
      if (distanceSq > item.range ** 2) continue
      const ahead = delta.dot(direction)
      if (ahead <= 0) continue
      const deviation = Math.sqrt(Math.max(0, distanceSq - ahead * ahead))
      const cone = item.radius + ahead * 0.235
      if (deviation > cone) continue
      const score = deviation / cone + 0.034 * distanceSq
      if (score < bestScore && !this.obscured(eye, delta)) {
        best = item
        bestScore = score
      }
    }
    return best ? { label: best.label(), use: () => best.use(eye) } : null
  }
}
