import * as T from 'three'
import { Batch, random, type XYZ } from './shapes'

export type CircleCollider = [x: number, z: number, radius: number]
export type SegmentCollider = [x1: number, z1: number, x2: number, z2: number, radius: number]
export type BoxCollider = { x: number; z: number; hx: number; hz: number; yaw: number }

export class ColliderSet {
  readonly circles: CircleCollider[] = []
  readonly segments: SegmentCollider[] = []
  readonly boxes: BoxCollider[] = []

  circle(x: number, z: number, radius: number) {
    this.circles.push([x, z, radius])
  }

  segment(x1: number, z1: number, x2: number, z2: number, radius = 0.32) {
    this.segments.push([x1, z1, x2, z2, radius])
  }

  polyline(points: [number, number][], radius = 0.32, closed = false) {
    for (let i = 0; i < points.length - 1; i++) {
      this.segment(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], radius)
    }
    if (closed && points.length > 2) {
      const last = points[points.length - 1]
      this.segment(last[0], last[1], points[0][0], points[0][1], radius)
    }
  }

  /** Oriented bounding box with exact half-extents (automatically padded by player radius). */
  box(x: number, z: number, hx: number, hz: number, yaw = 0, pad = 0.28) {
    this.boxes.push({ x, z, hx: hx + pad, hz: hz + pad, yaw })
  }

  hits(x: number, z: number): boolean {
    for (const [cx, cz, r] of this.circles) {
      const dx = x - cx
      const dz = z - cz
      if (dx * dx + dz * dz < r * r) return true
    }
    for (const [x1, z1, x2, z2, r] of this.segments) {
      const vx = x2 - x1
      const vz = z2 - z1
      const lenSq = vx * vx + vz * vz
      const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / lenSq)) : 0
      const dx = x - (x1 + vx * t)
      const dz = z - (z1 + vz * t)
      if (dx * dx + dz * dz < r * r) return true
    }
    for (const b of this.boxes) {
      const dx = x - b.x
      const dz = z - b.z
      if (Math.abs(dx) > b.hx + b.hz || Math.abs(dz) > b.hx + b.hz) continue
      const cos = Math.cos(b.yaw)
      const sin = Math.sin(b.yaw)
      const lx = dx * cos - dz * sin
      const lz = dx * sin + dz * cos
      if (Math.abs(lx) < b.hx && Math.abs(lz) < b.hz) return true
    }
    return false
  }
}

/**
 * Generates hand-laid 8-corner chipped natural flagstones (1-3 stones per row,
 * staggered widths, slope-fitted), matching the original coastal island path craft.
 */
export function buildOrganicStonePath(
  scene: T.Scene,
  options: {
    zStart: number
    zEnd: number
    pathX: (z: number) => number
    ground: (x: number, z: number) => number
    palette: number[]
    seed: number
    widthScale?: number
    skip?: (x: number, z: number) => boolean
  },
) {
  const { zStart, zEnd, pathX, ground, palette, seed, widthScale = 1, skip } = options
  const stones = new Batch()
  const rand = random(seed)
  const dir = zStart > zEnd ? -1 : 1
  const points: [number, number][] = [
    [-0.5, -0.31],
    [-0.5, 0.34],
    [-0.42, 0.5],
    [0.42, 0.5],
    [0.5, 0.33],
    [0.5, -0.34],
    [0.41, -0.5],
    [-0.39, -0.5],
  ]

  for (let z = zStart; dir < 0 ? z > zEnd : z < zEnd; ) {
    const x = pathX(z)
    const dx = pathX(z + 0.35) - pathX(z - 0.35)
    const a = Math.atan(dx / 0.7)
    const slope = (ground(pathX(z + 0.5 * dir), z + 0.5 * dir) - ground(pathX(z - 0.5 * dir), z - 0.5 * dir)) * Math.cos(a)
    const steps = Math.abs(slope) > 0.22
    const interval = steps ? 0.62 : 0.78 + rand() * 0.46
    const count = 1 + Math.floor(rand() * (steps ? 1.5 : 2.55))
    const width = (steps ? 2.05 + rand() * 0.38 : 1.65 + rand() * 0.52) * widthScale
    const rowOffset = (rand() - 0.5) * (steps ? 0.25 : 0.52)
    const split = count === 2 ? 0.28 + rand() * 0.44 : 0.5
    const cos = Math.cos(a)
    const sin = Math.sin(a)

    for (let i = 0; i < count; i++) {
      const w = count === 2 ? width * (i ? 1 - split : split) : width / count
      const offset = rowOffset + (count === 2 ? (i ? 1 : -1) * (width - w) * 0.5 : (i - (count - 1) / 2) * w)
      const px = x + cos * offset
      const pz = z - sin * offset
      if (skip?.(px, pz)) continue
      const h = ground(px, pz)
      const len = steps ? 0.7 : interval * 0.78
      const c = palette[Math.floor(rand() * palette.length)]
      const rise = steps ? 0.115 : 0.052
      const top: XYZ[] = []
      const bottom: XYZ[] = []
      for (const [u, v] of points) {
        const ldx = u * (w - 0.03) + (rand() - 0.5) * 0.05
        const ldz = v * len + (rand() - 0.5) * 0.055
        const tx = px + cos * ldx + sin * ldz
        const tz = pz - sin * ldx + cos * ldz
        const ty = ground(tx, tz)
        top.push([tx, Math.max(ty + 0.025, h + rise - ldz * slope * dir * (steps ? 0.15 : 0.85)), tz])
        bottom.push([tx, ty - 0.38, tz])
      }
      for (let k = 0; k < 8; k++) {
        const j = (k + 1) % 8
        stones.face(c, [px, h + rise, pz], top[k], top[j])
        stones.face(c, bottom[k], bottom[j], top[k])
        stones.face(c, top[k], bottom[j], top[j])
      }
    }
    z += dir * interval * Math.cos(a)
  }
  stones.build(scene, false)
}

/**
 * Builds weathered rustic wooden fence (posts + twin cross rails) along a polyline
 * and registers matching tight segment colliders so visuals and physics match 1:1.
 */
export function buildRusticFence(
  batch: Batch,
  colliders: ColliderSet,
  points: [number, number][],
  ground: (x: number, z: number) => number,
  options: {
    postColor?: number
    railColor?: number
    height?: number
    seed?: number
    snowCap?: boolean
  } = {},
) {
  const { postColor = 0x764c34, railColor = 0x9b6b45, height = 1.05, seed = 41, snowCap = false } = options
  const rnd = random(seed)
  let prev: XYZ | undefined
  for (let idx = 0; idx < points.length; idx++) {
    const [x, z] = points[idx]
    const y = ground(x, z)
    const h = y + height + rnd() * 0.12
    batch.box(
      postColor,
      [x, y + height * 0.42, z],
      [0.16, height * 1.35, 0.17],
      [0.03 - rnd() * 0.06, rnd() * 0.2, 0.05 - rnd() * 0.1],
    )
    if (snowCap) {
      batch.lump(0xedf4fc, [x, h + 0.04, z], [0.13, 0.08, 0.13], [0, rnd() * 6, 0], 0, 0.08)
    }
    if (prev) {
      const [u, v, w] = prev
      batch.rod(railColor, [u, v - 0.12, w], [x, h - 0.12, z], 0.055, 0.058, 5)
      batch.rod(railColor, [u, v - height * 0.52, w], [x, h - height * 0.52, z], 0.052, 0.055, 5)
      if (snowCap) {
        batch.rod(0xeaf2fb, [u, v - 0.07, w], [x, h - 0.07, z], 0.038, 0.04, 5)
      }
      colliders.segment(u, w, x, z, 0.34)
    }
    prev = [x, h, z]
  }
}

/**
 * Builds layered multi-ridge distant mountain clusters (7 stepped overlapping ridges +
 * summit accents/trees), avoiding giant single-dodecahedron blobs.
 */
export function buildMountainRange(
  scene: T.Scene,
  clusters: [x: number, z: number, span: number, height: number][],
  palette: {
    base: number
    mid: number
    cap?: number
    tree?: number
    baseY?: number
    seed?: number
  },
) {
  const { base, mid, cap, tree, baseY = -1, seed = 808 } = palette
  const rnd = random(seed)
  const b = new Batch()
  for (const [cx, cz, span, height] of clusters) {
    // 7 staggered sub-peaks along a ridge arc create natural jagged silhouettes.
    const ridgeAngle = rnd() * Math.PI
    for (let j = 0; j < 7; j++) {
      const frac = (j - 3) / 3
      const along = frac * span * 0.72
      const across = (rnd() - 0.5) * span * 0.28
      const px = cx + Math.cos(ridgeAngle) * along - Math.sin(ridgeAngle) * across
      const pz = cz + Math.sin(ridgeAngle) * along + Math.cos(ridgeAngle) * across
      const falloff = 1 - Math.abs(frac) * 0.42
      const h = height * falloff * (0.76 + rnd() * 0.32)
      const rx = span * (0.34 + rnd() * 0.18) * falloff
      const rz = rx * (0.72 + rnd() * 0.3)
      const yaw = rnd() * Math.PI * 2
      // Tapered polygonal mountain spire (cone-like jagged ridge rather than round ball).
      b.tube(base, [px, baseY + h * 0.44, pz], rx * 0.16, rx * 1.05, h * 0.92, 6 + (j % 2), [0.06, yaw, 0.05])
      b.tube(mid, [px + rx * 0.12, baseY + h * 0.58, pz - rz * 0.08], rx * 0.08, rx * 0.66, h * 0.62, 6, [0.04, yaw + 0.5, 0.04])
      if (cap !== undefined && h > height * 0.55) {
        b.tube(cap, [px, baseY + h * 0.82, pz], rx * 0.04, rx * 0.36, h * 0.32, 6, [0.03, yaw + 0.25, 0.03])
      }
      if (tree !== undefined) {
        for (let k = 0; k < 5; k++) {
          const tx = px + (rnd() - 0.5) * rx * 0.75
          const tz = pz + (rnd() - 0.5) * rz * 0.75
          b.tube(tree, [tx, baseY + h * 0.55, tz], 0, 0.7 + rnd() * 0.9, h * 0.24 + 2.2, 5)
        }
      }
    }
  }
  b.build(scene, false)
}
