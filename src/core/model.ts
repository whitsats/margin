import * as T from 'three'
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
      if (this.smoothNormals) {
        const nx = this.normals[i],
          nz = this.normals[i + 2]
        this.normals[i] = nx * cos + nz * sin
        this.normals[i + 2] = nz * cos - nx * sin
      }
    }
  }

  // Bake a turned profile into this batch. Points run up the outside, with
  // the option of returning down the inside to leave a visible hollow lip.
  lathe(color: number, at: Point, profile: [number, number][], sides = 24) {
    const g = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      sides,
    )
    this.put(g, color, at, [1, 1, 1], [0, 0, 0], 0)
    g.dispose()
  }

  curve(color: number, path: Point[], radius: number, steps = 16, closed = false) {
    const spine = new T.CatmullRomCurve3(
      path.map((p) => new T.Vector3(...p)),
      closed,
    )
    const g = new T.TubeGeometry(spine, steps, radius, 6, closed)
    this.put(g, color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0)
    g.dispose()
  }

  /** Sample a curved, painted surface before flattening it into the shared draw. */
  patch(
    cols: number,
    rows: number,
    sample: (u: number, v: number) => [Point, T.ColorRepresentation],
    wrap = false,
  ) {
    const p: number[] = [],
      rgb: number[] = [],
      idx: number[] = []
    const width = wrap ? cols : cols + 1
    const color = new T.Color()
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < width; i++) {
        const [pt, tint] = sample(i / cols, j / rows)
        p.push(...pt)
        color.set(tint)
        rgb.push(color.r, color.g, color.b)
        if (i === cols || j === rows) continue
        const k = j * width + i,
          l = j * width + ((i + 1) % width)
        idx.push(k, l, k + width, l, l + width, k + width)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const start = this.colors.length
    this.put(g, 0xffffff, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0)
    for (let i = 0; i < idx.length; i++) {
      const t = idx[i] * 3,
        d = start + i * 3
      this.colors[d] = rgb[t]
      this.colors[d + 1] = rgb[t + 1]
      this.colors[d + 2] = rgb[t + 2]
    }
    g.dispose()
  }

  fabric(shape: T.BufferGeometry, color: number) {
    this.put(shape, color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0.18)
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
