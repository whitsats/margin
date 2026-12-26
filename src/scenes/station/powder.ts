import * as T from 'three'
import { FoliageCell } from '../../core/foliage'
import { random, smooth, type XYZ } from '../../core/shapes'
import { groundMaterial } from '../../core/soil'
import { mailWalk } from '../walks'
import { routes } from '../edges/routes'

// One metre of the collision grid spans 64 texels here. Keep the relief in the
// material so tiny impressions can cross triangles without changing foot height.
export function powderMaterial(
  g: T.PlaneGeometry,
  mask: Float32Array,
  pathX: (z: number) => number,
  origin: XYZ,
  yaw: number,
) {
  const pixels = 64,
    west = -46,
    width = (6 - west) * pixels,
    height = 30 * pixels
  const data = new Uint8Array(width * height).fill(227)
  const rand = random(500)
  function stamp(x: number, z: number, w: number, h: number, a: number, depth: number, rim = 0) {
    const cx = (x - west) * pixels - 0.5,
      cz = z * pixels - 0.5
    const radius = Math.ceil(Math.max(w, h) * pixels * 1.6)
    const cos = Math.cos(a),
      sin = Math.sin(a)
    for (let j = Math.max(1, Math.floor(cz - radius)); j <= Math.min(height - 2, cz + radius); j++) {
      for (let i = Math.max(1, Math.floor(cx - radius)); i <= Math.min(width - 2, cx + radius); i++) {
        const dx = i - cx,
          dz = j - cz
        const u = (dx * cos - dz * sin) / (pixels * w),
          v = (dx * sin + dz * cos) / (pixels * h)
        const d = u * u + v * v
        if (d > 2.5) continue
        const k = i + j * width
        const lip = smooth(0.48, 0, Math.abs(d - 1.32))
        data[k] = T.MathUtils.clamp(data[k] - depth * smooth(1.4, 0.18, d) + rim * lip, 0, 255)
      }
    }
  }

  // Long, faint wind marks, then the heel and toe of each step up the lane.
  for (let i = 0; i < 330; i++) {
    stamp(
      rand() * 14 - 10,
      11 + rand() * 14,
      0.08 + rand() * 0.24,
      0.035 + rand() * 0.06,
      rand() * 0.32,
      rand() * 14 - 7,
    )
  }
  const boot = (x: number, z: number, a: number, depth: number) => {
    const dx = Math.sin(a),
      dz = Math.cos(a)
    stamp(x + dx * 0.05, z + dz * 0.05, 0.071, 0.104, a, depth, 19)
    stamp(x - dx * 0.096, z - dz * 0.096, 0.059, 0.059, a, depth * 0.9, 12)
  }
  let side = 1
  for (let z = 11.88; z < 25.4;) {
    const a = Math.atan(pathX(z + 0.5) - pathX(z - 0.5))
    const x = pathX(z) + 0.28 + Math.sin(z * 0.85) * 0.23
    boot(
      x + side * 0.13 * Math.cos(a),
      z - side * 0.13 * Math.sin(a),
      a + side * 0.15,
      (86 + 43 * rand()) * smooth(25.4, 22, z),
    )
    side = -side
    z += (0.53 + rand() * 0.09) * Math.cos(a)
  }

  // The second set of tracks winds around the fence into the woods.
  for (let d = 0.2; d < mailWalk.length; d += 0.54) {
    const { x, z, yaw } = mailWalk.at(d, side * 0.115 + 0.06 * Math.sin(d * 1.7))
    boot(x, z, yaw + side * 0.12, 112 + 22 * Math.cos(d * 5))
    side = -side
  }

  // The shorter uphill stride branches off the mail walk and stops in
  // front of the globe. Fade the first steps into the existing prints.
  const hill = routes.station.craft
  for (let d = 1.55; d < hill.length - 0.86; d += 0.48 + 0.046 * Math.sin(d * 2)) {
    const { x, z, yaw } = hill.at(d, side * 0.128 + 0.083 * Math.sin(d))
    boot(x, z, yaw + side * 0.16, (121 + 24 * Math.cos(d * 4)) * smooth(1.55, 3, d))
    side = -side
  }

  // Contact darkening around the snowballs, shovel and lantern stump.
  const near = (x: number, z: number): [number, number] => [
    origin[0] + x * Math.cos(yaw) + z * Math.sin(yaw),
    origin[2] + z * Math.cos(yaw) - x * Math.sin(yaw),
  ]
  stamp(...near(0, 0), 0.79, 0.75, yaw, 175)
  stamp(...near(-0.49, 0.43), 0.32, 0.29, yaw, 116)
  stamp(...near(-0.71, 0), 0.33, 0.16, yaw, 115)
  stamp(...near(0.81, 0.46), 0.42, 0.42, yaw, 183)
  boot(...near(-0.14, 1.02), yaw + Math.PI + 0.24, 133)
  boot(...near(0.21, 1.07), yaw + Math.PI - 0.24, 128)

  // A hare's trail disappears into the grass near the crossing.
  for (let i = 0; i < 6; i++) {
    const z = 13.05 + i * 0.62,
      x = 1.39 + 0.31 * Math.sin(z * 1.5)
    const a = Math.atan(0.465 * Math.cos(z * 1.5))
    for (const side of [-1, 1]) {
      stamp(x + side * 0.083, z - side * 0.064 * a, 0.037, 0.068, a, 94, 11)
      stamp(x - 0.14 * a + side * 0.037, z - 0.15 + side * 0.028, 0.032, 0.038, a, 72, 9)
    }
  }

  const relief = new T.DataTexture(data, width, height, T.RedFormat)
  relief.magFilter = T.LinearFilter
  relief.minFilter = T.LinearMipmapLinearFilter
  relief.generateMipmaps = true
  relief.channel = 1
  relief.needsUpdate = true
  const pos = g.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[2 * i] = ((pos.getX(i) - west) * pixels) / width
    uv[2 * i + 1] = (pos.getZ(i) * pixels) / height
  }
  g.setAttribute('uv1', new T.BufferAttribute(uv, 2))
  const material = groundMaterial(g, 'station', mask)
  material.color.setScalar(1.13)
  material.aoMap = material.bumpMap = relief
  material.bumpScale = 1.25
  return material
}

// Shared contours let the lip of snow wrap the same uneven ledge as the stone.
function ledge(profile: number[][]) {
  const count = 14,
    positions: number[] = [],
    indices: number[] = []
  for (const [j, [radius, height]] of profile.entries()) {
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count
      const r = radius * (1 + 0.102 * Math.cos(3 * a) + 0.064 * Math.sin(5 * a))
      const x = r * Math.cos(a),
        z = r * Math.sin(a)
      positions.push(x, height + 0.12 * x - 0.095 * z + 0.042 * radius * Math.sin(4 * a), z)
      if (j > 0) {
        const low = (j - 1) * count + i,
          next = (j - 1) * count + ((i + 1) % count)
        indices.push(low, low + count, next, next, low + count, next + count)
      }
    }
  }
  const last = (profile.length - 1) * count
  for (let i = 1; i < count - 1; i++) indices.push(last, last + i + 1, last + i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const granite = ledge([
  [0.75, -1.32],
  [1, 0.07],
  [0.94, 0.23],
  [0.83, 0.48],
  [0.66, 0.57],
])
const cap = ledge([
  [0.76, 0.36],
  [0.94, 0.44],
  [0.9, 0.55],
  [0.73, 0.64],
  [0.43, 0.675],
])

export class WinterCell extends FoliageCell {
  drift(start: number, end: number, centre: (z: number) => number, ground: (x: number, z: number) => number) {
    // Roll the edges into the terrain. Independent waves along each bank break up the silhouette.
    const g = new T.PlaneGeometry(1, end - start, 8, (end - start) * 5)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i) + (start + end) / 2
      const u = pos.getX(i) * 2
      const a = z + start * 0.4 + centre(start)
      const fade = smooth(start, start + 1, z) * smooth(end, end - 2, z)
      const width = 0.58 + 0.085 * Math.sin(a * 2.5)
      const x = centre(z) + u * width + 0.085 * Math.sin(1.52 * a) + 0.042 * Math.sin(3.52 * a)
      const h = 0.155 + 0.047 * Math.sin(a * 2.3) + 0.029 * Math.cos(a * 4.71 + u)
      const y = ground(x, z) + h * fade * smooth(1, 0, Math.abs(u)) - 0.025
      pos.setXYZ(i, x, y, z)
    }
    g.computeVertexNormals()
    this.put(g, 0xc6d7e9, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0)
  }

  outcrop(x: number, z: number, s: number, a: number, shape: number, ground: (x: number, z: number) => number) {
    const slab = (p: XYZ, r: XYZ, rot: XYZ) => {
      this.put(granite, 0x59697c, p, r, rot, 0.46)
      this.put(cap, 0xe1effc, p, r, rot, 0.22)
    }
    slab([x, ground(x, z), z], [s, s * (0.68 + shape * 0.48), s * (0.7 + shape * 0.15)], [0, a, 0])
    if (shape > 0.46) {
      const sx = x - s * 0.8 * Math.cos(a),
        sz = z + s * 0.8 * Math.sin(a)
      slab([sx, ground(sx, sz), sz], [s * 0.57, s * 0.44, s * 0.36], [0, a + 0.65, 0])
    }
  }
}
