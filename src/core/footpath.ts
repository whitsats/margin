import * as T from 'three'
import type { Point } from './model'
import { random } from './shapes'
import { WornFlagstones } from './stone'

/** Distances along a walk are in metres. The last point is where the visitor stands. */
export class Footpath {
  private curve: T.CatmullRomCurve3
  private samples: T.Vector3[]
  private bounds = new T.Box2()
  readonly length: number
  readonly end: { x: number; z: number }

  constructor(points: [number, number][]) {
    this.curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
    this.length = this.curve.getLength()
    this.samples = this.curve.getSpacedPoints(Math.ceil(this.length * 3))
    for (const p of this.samples) this.bounds.expandByPoint(new T.Vector2(p.x, p.z))
    const [x, z] = points[points.length - 1]
    this.end = { x, z }
  }

  at(metres: number, offset = 0) {
    const t = T.MathUtils.clamp(metres / this.length, 0, 1)
    const p = this.curve.getPointAt(t)
    const d = this.curve.getTangentAt(t)
    return { x: p.x + d.z * offset, z: p.z - d.x * offset, yaw: Math.atan2(d.x, d.z) }
  }

  near(x: number, z: number, radius: number) {
    const { min, max } = this.bounds
    if (x < min.x - radius || x > max.x + radius || z < min.y - radius || z > max.y + radius) return false
    return this.samples.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < radius * radius)
  }

  pave(scene: T.Scene, ground: (x: number, z: number) => number, palette: number[], seed: number) {
    const stones = new WornFlagstones()
    const rnd = random(seed)
    for (let d = 0.6, side = 1; d < this.length; d += 0.73 + rnd() * 0.22, side = -side) {
      const { x, z, yaw } = this.at(d, side * (0.08 + rnd() * 0.13))
      const a = yaw + (rnd() - 0.5) * 0.65
      const corners: Point[] = []
      const width = 0.39 + rnd() * 0.15,
        depth = 0.28 + rnd() * 0.065
      for (let j = 0; j < 8; j++) {
        const theta = ((j + rnd() * 0.34) * Math.PI) / 4
        const u = Math.sin(theta) * width,
          v = Math.cos(theta) * depth
        const px = x + Math.cos(a) * u + Math.sin(a) * v,
          pz = z - Math.sin(a) * u + Math.cos(a) * v
        corners.push([px, ground(px, pz) + 0.042, pz])
      }
      stones.add([x, ground(x, z) + 0.046, z], corners, palette[Math.floor(rnd() * palette.length)], ground)
    }
    stones.build(scene)
  }
}
