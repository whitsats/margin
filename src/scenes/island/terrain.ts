import { terrainEdge } from '../../core/extent'
import * as T from 'three'
import { easelWalk, hammockWalk } from '../walks'
import { clamp, mix, random, smooth, type XYZ } from '../../core/shapes'
import { groundMaterial } from '../../core/soil'
import { WornFlagstones } from '../../core/stone'

type Profile = [number, number][]
function sample(profile: Profile, z: number) {
  let i = 0
  while (i < profile.length - 2 && profile[i + 1][0] < z) i++
  const a = profile[i],
    b = profile[i + 1]
  const t = clamp((z - a[0]) / (b[0] - a[0]))
  return mix(a[1], b[1], mix(t, smooth(0, 1, t), 0.44))
}
const trail: Profile = [
  [-46, 10],
  [-38, 6],
  [-32, 2],
  [-25, 1],
  [-18, -6],
  [-12, -10],
  [-5, -17],
  [3, -17],
  [9, -19],
  [15, -25],
  [18, -31],
  [24, -36],
  [29, -39],
  [60, -39],
]
const coast: Profile = [
  [-78, 28],
  [-65, 13],
  [-51, 1],
  [-44, -4],
  [-36, -6],
  [-29, -6],
  [-22, -11],
  [-16, -17],
  [-10, -24],
  [1, -30],
  [10, -39],
  [20, -42],
  [28, -47],
  [34, -36],
  [47, -32],
  [61, -25],
  [69, -12],
  [79, 9],
]
const elevation: Profile = [
  [-79, 6],
  [-58, 21],
  [-45, 24.5],
  [-31, 24.5],
  [-25, 22.6],
  [-18, 18.9],
  [-10, 13.9],
  [-6, 11.5],
  [11, 11.5],
  [16, 8.7],
  [26, 4.4],
  [29, 3.2],
  [36, 2.3],
  [73, 5],
]
export const pathX = (z: number) => sample(trail, z)
export const trailDistance = (x: number, z: number) =>
  Math.hypot(
    Math.max(0, Math.abs(x - pathX(z)) / Math.hypot(1, pathX(z + 0.5) - pathX(z - 0.5))),
    Math.max(0, -42 - z, z - 30),
  )
export const deck = (x: number, z: number) => Math.abs(x + 39) < 2.45 && z > 28.95 && z < 60
export const platform = (x: number, z: number) => x > 1.5 && x < 11.5 && z < -31.5 && z > -36.5
export const clearing = (x: number, z: number) =>
  Math.min(Math.hypot(x + 13, z - 3) - 12, Math.hypot(x - 8, z + 38) - 9.8)

export function shore(x: number, z: number) {
  const west = sample(coast, z)
  const east = 109 - 0.008 * z * z + 4 * Math.sin(z * 0.13)
  return (
    Math.min(x - west, east - x, 78 - z - 0.005 * (x - 15) ** 2, z + 78 - 0.01 * (x - 32) ** 2) +
    0.82 * Math.sin(x * 0.41 + z * 0.62) +
    1.28 * Math.sin(z * 0.32 - x * 0.25)
  )
}

function land(x: number, z: number) {
  const d = shore(x, z),
    base = sample(elevation, z)
  // Project onto the winding path before sampling elevation. Sampling at z
  // alone would tilt a wide stair sideways wherever the trail turns.
  const distance = trailDistance(x, z)
  const gradeMask = smooth(4.6, 1.5, distance)
  let along = z
  if (gradeMask > 0) {
    for (let i = 0; i < 2; i++) {
      const tangent = pathX(along + 0.5) - pathX(along - 0.5)
      along += ((x - pathX(along)) * tangent + z - along) / (1 + tangent * tangent)
    }
  }
  const undulation =
    1.35 * Math.sin(x * 0.23 + z * 0.041) +
    0.75 * Math.sin(z * 0.285 + x * 0.18) +
    0.49 * Math.cos(z * 0.33 - x * 0.46)
  const fields = 4.7 * Math.sin(z * 0.082 + x * 0.064) + 2.4 * Math.sin(x * 0.11) - 4.6
  const rolling = undulation + fields * smooth(14, 56, x)
  let y = mix(base, sample(elevation, along), gradeMask) + rolling * smooth(1.7, 9, distance)
  y = mix(y, 11.5, smooth(15, 12, Math.hypot(x + 13, z - 3)) * smooth(-10, -4, z))
  y = mix(y, 24.5, smooth(14, 9.8, Math.hypot(x - 8, z + 38)))
  const width = mix(5.4, 14, smooth(-10, 40, x))
  const height = mix(-1.9, Math.max(1.1, y), mix(smooth(-1, width, d), 1, gradeMask * smooth(0, 2, d)))
  const dock = smooth(5, 2.7, Math.abs(x + 39))
  const apron = mix(height, Math.min(height, 2.85), smooth(27, 32, z) * dock)
  return mix(apron, 3.177, smooth(1.45, 0, Math.abs(z - 29)) * dock)
}

const edge = terrainEdge,
  size = edge * 2 + 1
const heights = new Float32Array(size * size)
for (let i = 0; i < size * size; i++) heights[i] = land((i % size) - edge, Math.floor(i / size) - edge)

// Match the rendered triangle diagonal exactly, including the cliff profiles.
export function ground(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) >= edge) return -2
  const i = Math.floor(x),
    j = Math.floor(z),
    u = x - i,
    v = z - j
  const k = (j + edge) * size + i + edge
  return u + v < 1
    ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + size] * v
    : heights[k + 1] * (1 - v) + heights[k + size] * (1 - u) + heights[k + size + 1] * (u + v - 1)
}
export const towerSteps = Array.from({ length: 5 }, (_, i) => ({
  x: 10,
  z: -34.65 - i * 0.3,
  width: 2.28 - i * 0.12,
  depth: 0.3,
  top: 24.523 + 0.16 * (i + 1),
}))

function towerStep(x: number, z: number) {
  if (Math.abs(x - 10) > 1.14 || z < -36 || z > -34.5) return
  return towerSteps.find((s) => Math.abs(z - s.z) <= s.depth / 2 + 1e-6 && Math.abs(x - s.x) <= s.width / 2)
}
export const floor = (x: number, z: number) =>
  deck(x, z) ? 3.2 : (towerStep(x, z)?.top ?? (platform(x, z) ? 24.523 : ground(x, z)))
export function surface(x: number, z: number): 'wood' | 'stone' | 'grass' {
  if (towerStep(x, z)) return 'stone'
  return deck(x, z) || platform(x, z) || (x > -11.4 && x < -4.6 && z > -1.6 && z < 4.6)
    ? 'wood'
    : trailDistance(x, z) < 1.65 || easelWalk.near(x, z, 0.5) || hammockWalk.near(x, z, 0.5)
      ? 'stone'
      : 'grass'
}
export function* makeTerrain(scene: T.Scene, grain: T.Texture) {
  const g = new T.PlaneGeometry(edge * 2, edge * 2, size - 1, size - 1)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position,
    colors: number[] = []
  const rand = random(72),
    c = new T.Color()
  const sand = new T.Color(0xe3c584),
    rock = new T.Color(0x777677)
  const grass = new T.Color(0x73985b),
    sungrass = new T.Color(0xb0c36e)
  const path = new T.Color(0xd4af73)
  const mask = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    if (i % 4096 === 0) yield
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = heights[i]
    pos.setY(i, y)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    const d = trailDistance(x, z)
    c.copy(grass).lerp(
      sungrass,
      clamp(0.49 + 0.22 * Math.sin(x * 0.35 + z * 0.18) + 0.14 * Math.sin(z * 0.62) + rand() * 0.19),
    )
    const cliff = smooth(0.69, 1.5, steep)
    c.lerp(rock, cliff)
    if (cliff > 0) {
      // Carry the stone grain down the vertical faces instead of stretching it.
      const u = g.attributes.uv
      u.setX(i, u.getX(i) + (cliff * y) / (2 * edge))
      c.multiplyScalar(1 + cliff * (0.096 * Math.sin(y * 2.31 + z * 0.19) - 0.14 * smooth(8, 0, y)))
    }
    c.lerp(sand, smooth(2.2, 0.85, y) * (1 - cliff))
    c.lerp(path, smooth(2.2, 0.99, d + rand() * 0.34) * 0.94)
    c.lerp(path, 0.83 * smooth(4.5, 2.4, Math.hypot(x + 12.75, z - 7.15)))
    c.multiplyScalar(0.91 + rand() * 0.17)
    mask.set(
      [
        Math.max(smooth(2.33, 0.79, d), smooth(4.5, 2.35, Math.hypot(x + 12.75, z - 7.15))),
        cliff,
        smooth(2.2, 0.85, y) * (1 - cliff),
      ],
      3 * i,
    )
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const visible: number[] = []
  const triangles = g.index!.array
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i],
      b = triangles[i + 1],
      c = triangles[i + 2]
    if (heights[a] > 0 || heights[b] > 0 || heights[c] > 0) visible.push(a, b, c)
  }
  g.setIndex(visible)
  g.computeVertexNormals()
  const material = groundMaterial(g, 'island', mask, grain)
  const terrain = new T.Mesh(g, material)
  terrain.name = 'island-terrain'
  terrain.receiveShadow = true
  scene.add(terrain)
  yield
  const worn = new WornFlagstones()
  const stonePalette = [0xc9af91, 0xd9c1a1, 0xbaa78b, 0xd8be93, 0xbba78b, 0xead2a9]
  for (let z = 28.7; z > -37;) {
    const x = pathX(z),
      dx = pathX(z + 0.35) - pathX(z - 0.35)
    const a = Math.atan(dx / 0.7)
    const slope = (ground(pathX(z - 0.5), z - 0.5) - ground(pathX(z + 0.5), z + 0.5)) * Math.cos(a)
    const steps = slope > 0.26
    const interval = steps ? 0.6 : 0.79 + rand() * 0.52
    const count = 1 + Math.floor(rand() * (steps ? 1.55 : 2.6))
    const width = steps ? 2.04 + rand() * 0.4 : 1.55 + rand() * 0.54
    const rowOffset = (rand() - 0.5) * (steps ? 0.29 : 0.55)
    const split = count === 2 ? 0.26 + rand() * 0.47 : 0.5
    for (let i = 0; i < count; i++) {
      const w = count === 2 ? width * (i ? 1 - split : split) : width / count
      const offset = rowOffset + (count === 2 ? (i ? 1 : -1) * (width - w) * 0.5 : (i - (count - 1) / 2) * w)
      const cos = Math.cos(a),
        sin = Math.sin(a)
      const px = x + cos * offset,
        pz = z - sin * offset
      if (platform(px, pz)) continue
      const h = ground(px, pz)
      const len = steps ? 0.72 : interval * 0.8
      const points = [
        [-0.5, -0.31],
        [-0.5, 0.34],
        [-0.42, 0.5],
        [0.42, 0.5],
        [0.5, 0.33],
        [0.5, -0.34],
        [0.41, -0.5],
        [-0.39, -0.5],
      ]
      const top: XYZ[] = []
      const c = stonePalette[Math.floor(rand() * 6)],
        rise = steps ? 0.126 : 0.052
      for (const [u, v] of points) {
        const dx = u * (w - 0.025) + (rand() - 0.5) * 0.051,
          dz = v * len + (rand() - 0.5) * 0.06
        const tx = px + cos * dx + sin * dz,
          tz = pz - sin * dx + cos * dz
        const local = ground(tx, tz)
        top.push([tx, Math.max(local + 0.026, local + rise + dz * Math.min(0.55, slope) * (steps ? 0.61 : 0)), tz])
      }
      worn.add([px, h + rise, pz], top, c, ground)
    }
    z -= interval * Math.cos(a)
  }
  worn.build(scene)
  return g
}
