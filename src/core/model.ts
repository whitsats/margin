import { Batch, type XYZ } from './shapes'

export type Point = XYZ

/** Local construction frames within a shared static geometry batch. */
export class Model extends Batch {
  at([x, y, z]: Point, yaw: number, build: () => void) {
    const p = this.positions
    const first = p.length
    build()
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    for (let i = first; i < p.length; i += 3) {
      const u = p[i],
        v = p[i + 2]
      p[i] = x + u * cos + v * sin
      p[i + 1] += y
      p[i + 2] = z - u * sin + v * cos
    }
  }

  stone(color: number, center: Point, radii: Point, spin = 0, simple = false) {
    this.lump(color, center, radii, [spin * 0.3, spin, 0.2], simple ? 0 : 1, 0.086)
  }
}

export const oak = 0xae6540
export const pine = 0xd39459
export const bark = 0x603a32
export const iron = 0x34474b
export const brass = 0xe5aa55
