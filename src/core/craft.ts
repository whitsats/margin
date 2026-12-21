import * as T from 'three'
import { Batch, random, type XYZ } from './shapes'
import { WornFlagstones } from './stone'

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
    worn?: boolean
    skip?: (x: number, z: number) => boolean
  },
) {
  const { zStart, zEnd, pathX, ground, palette, seed, widthScale = 1, skip } = options
  const stones = new Batch()
  const worn = options.worn ? new WornFlagstones() : null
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

  for (let z = zStart; dir < 0 ? z > zEnd : z < zEnd;) {
    const x = pathX(z)
    const dx = pathX(z + 0.35) - pathX(z - 0.35)
    const a = Math.atan(dx / 0.7)
    const slope =
      (ground(pathX(z + 0.5 * dir), z + 0.5 * dir) - ground(pathX(z - 0.5 * dir), z - 0.5 * dir)) * Math.cos(a)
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
        // The tread follows cross-slope camber. Only flatten the uphill component on steep steps.
        const surface = worn
          ? ty + rise - (steps ? ldz * T.MathUtils.clamp(slope, -0.55, 0.55) * dir * 0.57 : 0)
          : h + rise - ldz * slope * dir * (steps ? 0.15 : 0.85)
        top.push([tx, Math.max(ty + 0.025, surface), tz])
        bottom.push([tx, ty - 0.38, tz])
      }
      if (worn) {
        worn.add([px, h + rise, pz], top, c, ground)
        continue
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
  if (worn) worn.build(scene)
  else stones.build(scene, false)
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

/** Continuous distant ridges with a softer silhouette beneath the haze. */
export function buildMountainRange(
  scene: T.Scene,
  clusters: [x: number, z: number, span: number, height: number][],
  palette: { base: number; mid: number; cap?: number; baseY?: number; seed?: number; snowy?: boolean },
) {
  const { base, mid, cap, baseY = -1, seed = 808 } = palette
  const rnd = random(seed)
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const dark = new T.Color(base),
    light = new T.Color(mid),
    crest = new T.Color(cap ?? mid)
  const color = new T.Color()
  const cols = 144,
    rows = 16
  for (const [cx, cz, span, height] of clusters) {
    const start = positions.length / 3
    const phase = rnd() * Math.PI * 2
    const angle = Math.atan2(cz, cx)
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      for (let i = 0; i <= cols; i++) {
        const u = (2 * i) / cols - 1
        const side = u * span
        const fold =
          0.1 * Math.sin(8 * u + phase) + 0.047 * Math.sin(18 * u - phase + t) + 0.02 * Math.cos(39 * u + t * 3)
        // Narrow flutes run downslope from the irregular ridge line. Keep
        // the relief continuous between rows so it catches the moving key.
        const r = u + 0.06 * Math.sin(7 * u + phase) * (1 - t)
        const gully =
          0.027 * Math.sin(47 * r + phase) + 0.014 * Math.cos(89 * r - 2 * phase) + 0.008 * Math.cos(132 * r)
        const flanks =
          0.019 * Math.cos(92 * r + 9 * t + phase) * Math.sin(t * 18 + u * 44) + 0.009 * Math.cos(154 * r + t * 22)
        const depth = span * ((t - 1) * 0.61 + fold + gully * 0.68 + flanks)
        const y = height * Math.cos(u * Math.PI * 0.5) * (0.63 + fold + gully + flanks) * t
        positions.push(cx + side * sin + depth * cos, baseY + y, cz - side * cos + depth * sin)
        color
          .copy(dark)
          .lerp(light, t)
          .lerp(
            crest,
            T.MathUtils.smoothstep(t + fold * 0.5 + gully * 2.2 + flanks * 3.8 - 0.25 * u * u, 0.74, 0.96),
          )
          .multiplyScalar(0.95 + gully * 4.6 + flanks * 6.3)
        colors.push(color.r, color.g, color.b)
        if (i === cols || j === rows) continue
        const k = start + j * (cols + 1) + i
        indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const rock = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  // Valley fog is heaviest near the floor. Peaks above it retain a muted
  // outline rather than dissolving into the same solid colour as the foothills.
  rock.onBeforeCompile = (shader) => {
    const heightFog = palette.snowy ? 0.32 : 0.465
    shader.vertexShader = shader.vertexShader.replace(
      '#include <fog_vertex>',
      `
      #include <fog_vertex>
      #ifdef FOG_EXP2
        vFogDepth *= mix(1.,${heightFog},smoothstep(7.,53.,position.y));
      #endif
    `,
    )
  }
  rock.customProgramCacheKey = () => (palette.snowy ? 'alpine-haze' : 'autumn-haze')
  const ridges = new T.Mesh(geo, rock)
  ridges.name = 'distant-ridges'
  scene.add(ridges)
}
