import * as T from 'three'
import { buildMountainRange, buildRusticFence, type ColliderSet } from '../../core/craft'
import type { Surface } from '../../core/scene'
import { Batch, clamp, mix, random, smooth, type XYZ } from '../../core/shapes'
import { buildSpruceTree } from '../../core/trees'

export function pathX(z: number): number {
  if (z <= 11.4) return 0
  const t = clamp((z - 11.4) / 16)
  return mix(0, -9.5, smooth(0, 1, t)) + Math.sin(t * Math.PI) * 1.6
}

export function onPlatform(x: number, z: number): boolean {
  return x >= -2.4 && x <= 2.4 && z >= -16 && z <= 8
}

export function onNorthDeck(x: number, z: number): boolean {
  return x >= -2.0 && x <= 2.2 && z >= -21 && z < -16
}

export function inWaitingRoom(x: number, z: number): boolean {
  return x >= -7.4 && x <= -2.4 && z >= -6.5 && z <= -0.5
}

export function onSteps(x: number, z: number): boolean {
  return x >= -1.9 && x <= 1.9 && z > 8 && z <= 11.4
}

export function onCrossing(x: number, z: number): boolean {
  return x >= 2.2 && x <= 7.0 && z >= 8.8 && z <= 12.6
}

function rawLand(x: number, z: number): number {
  const railDist = Math.abs(x - 4.6)
  const railFlat = 1 - smooth(3.2, 10.5, railDist)
  const yardFlat = smooth(18, 10, Math.hypot(x + 1, (z + 2) * 0.52))
  const laneDist = z > 10 && z < 36 ? Math.abs(x - pathX(z)) : 99
  const laneFlat = 1 - smooth(2.8, 7.2, laneDist)

  // Expansive ~125m x 135m winter valley: gentle walkable snowy hills on both west & east flanks,
  // rising into steep rock/snow mountain cliffs only around the true outer valley rim (~55-65m out)!
  const westGentle = smooth(-12, -48, x) * (11.5 + 4 * Math.sin(z * 0.06))
  const eastGentle = smooth(11, 46, x) * (12.5 + 4.5 * Math.cos(z * 0.055 - 0.8))
  const dOuter = Math.hypot((x - 4) / 62, z / 68)
  const rimCliff =
    smooth(0.84, 1.35, dOuter) *
    (38 + 9 * Math.sin(x * 0.06 + z * 0.05) + 6 * Math.cos(z * 0.08 - x * 0.07)) *
    (1 - railFlat * 0.94)

  const drift =
    0.85 * Math.sin(x * 0.14 + z * 0.11) +
    0.5 * Math.cos(z * 0.21 - x * 0.18) +
    0.22 * Math.sin(x * 0.36 + z * 0.32)

  const laneRise = z > 11.4 ? smooth(11.4, 30, z) * 1.45 : 0
  const openMask = Math.max(railFlat, yardFlat * 0.92)
  let y = 2.0 + laneRise + (westGentle + eastGentle + drift) * (1 - openMask) + rimCliff
  if (laneFlat > 0) y = mix(y, 2.0 + laneRise, laneFlat * 0.9)

  // Flat snowy scenic knoll across the tracks [24, -10] overlooking the glowing station & train!
  y = mix(y, 9.2, smooth(10, 5.2, Math.hypot(x - 24, z + 10)))
  // Keep track bed crisp and level at y = 2.0.
  y = mix(y, 2.0, 1 - smooth(2.6, 4.6, railDist))
  if (x > -8 && x < 2.8 && z > -21.6 && z < 8.4) y = Math.min(y, 2.04)
  return y
}

const edge = 116
const size = edge * 2 + 1
const heights = new Float32Array(size * size)
for (let i = 0; i < size * size; i++) {
  heights[i] = rawLand((i % size) - edge, Math.floor(i / size) - edge)
}

export function ground(x: number, z: number): number {
  if (Math.max(Math.abs(x), Math.abs(z)) >= edge) return 2
  const i = Math.floor(x)
  const j = Math.floor(z)
  const u = x - i
  const v = z - j
  const k = (j + edge) * size + i + edge
  return u + v < 1
    ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + size] * v
    : heights[k + 1] * (1 - v) + heights[k + size] * (1 - u) + heights[k + size + 1] * (u + v - 1)
}

export function floor(x: number, z: number): number {
  if (onPlatform(x, z) || onNorthDeck(x, z) || inWaitingRoom(x, z)) return 2.85
  if (onSteps(x, z)) {
    const t = clamp((z - 8) / 3.4)
    return mix(2.85, ground(x, 11.4), t)
  }
  if (onCrossing(x, z)) return 2.15
  return ground(x, z)
}

export function surface(x: number, z: number): Surface {
  if (onPlatform(x, z) || onNorthDeck(x, z) || inWaitingRoom(x, z) || onSteps(x, z) || onCrossing(x, z)) return 'wood'
  if (Math.abs(x - 4.6) < 2.6) return 'gravel'
  return 'snow'
}

function makeWinterReedGeo() {
  const b = new Batch(),
    rnd = random(37)
  for (let i = 0; i < 5; i++) {
    const x = (rnd() - 0.5) * 0.65,
      z = (rnd() - 0.5) * 0.65
    const a = rnd() * 6.28,
      dx = Math.sin(a) * 0.036,
      dz = Math.cos(a) * 0.036
    const h = 0.42 + rnd() * 0.48
    const l: XYZ = [x - dx, -0.08, z - dz],
      r: XYZ = [x + dx, -0.08, z + dz]
    const m: XYZ = [x + dx + 0.08, h * 0.55, z + dz],
      top: XYZ = [x + 0.22 + x * 0.35, h, z + z * 0.35]
    b.face(0xffffff, l, r, m)
    b.face(0xffffff, l, m, top)
    for (let k = 0; k < 6; k++) {
      const t = [0.42, 0.42, 0.9, 0.42, 0.9, 1.25][k]
      b.colors.splice(b.colors.length - 18 + k * 3, 3, t, t * 0.94, t * 0.8)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  const normals = []
  for (let i = 0; i < b.colors.length / 3; i++) normals.push(0, 1, 0)
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g
}

export function makeStationTerrain(scene: T.Scene, colliders: ColliderSet) {
  const g = new T.PlaneGeometry(edge * 2, edge * 2, size - 1, size - 1)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  const colors: number[] = []
  const rand = random(311)
  const c = new T.Color()
  const snowBright = new T.Color(0xf0f6fc)
  const snowShade = new T.Color(0xc2d6ea)
  const laneTrack = new T.Color(0xcbd7e5)
  const rock = new T.Color(0x556475)
  const ballast = new T.Color(0x50555d)
  const ballastSnow = new T.Color(0x9aa8b8)

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = heights[i]
    pos.setY(i, y)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    const railDist = Math.abs(x - 4.6)
    const laneDist = z > 10.5 && z < 35 ? Math.abs(x - pathX(z)) : 99

    c.copy(snowBright).lerp(snowShade, clamp(0.32 + 0.28 * Math.sin(x * 0.19 + z * 0.16) + rand() * 0.16))
    c.lerp(laneTrack, (1 - smooth(1.1, 2.5, laneDist)) * 0.65)
    c.lerp(rock, smooth(0.65, 1.32, steep) * 0.92)
    const railMask = 1 - smooth(1.6, 2.9, railDist)
    c.lerp(ballast, railMask * 0.85)
    c.lerp(ballastSnow, railMask * (0.22 + 0.22 * rand()))
    c.multiplyScalar(0.94 + rand() * 0.1)
    colors.push(c.r, c.g, c.b)
  }

  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const terrain = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  terrain.receiveShadow = true
  scene.add(terrain)

  // Far-horizon jagged snow mountain ranges encircling the winter valley.
  buildMountainRange(
    scene,
    [
      [-165, -135, 72, 70],
      [-72, -185, 82, 82],
      [35, -195, 76, 68],
      [148, -145, 78, 76],
      [175, -28, 72, 66],
      [158, 108, 72, 60],
      [-158, 72, 68, 64],
      [-45, 178, 76, 56],
    ],
    {
      base: 0x4c5d72,
      mid: 0x7388a0,
      cap: 0xe3eef9,
      baseY: 2,
      seed: 350,
    },
  )

  const cells = new Map<number, Batch>()
  const cluster = (x: number, z: number) => {
    const key = Math.floor(x / 34) * 100 + Math.floor(z / 34)
    if (!cells.has(key)) cells.set(key, new Batch())
    return cells.get(key)!
  }

  // Hand-placed hero 3D-bough snow spruces framing the entry lane, station & east overlook knoll.
  const heroTrees: [number, number, number][] = [
    [-13.5, 25, 8.4],
    [-14.8, 19, 9.8],
    [-2.0, 23.5, 7.2],
    [-9.6, 16.5, 7.8],
    [-12.2, 11.5, 8.8],
    [-11.6, 4.2, 9.4],
    [-11.0, -4.2, 10.4],
    [-10.2, -11.5, 8.6],
    [-6.8, -15.5, 7.6],
    [-8.5, -21.5, 9.8],
    [11.6, -15.8, 8.8],
    [13.4, -5.8, 9.4],
    [15.6, 4.5, 8.6],
    [14.8, 15.8, 9.2],
    [15.4, -27.5, 10.6],
    [29.5, -14.2, 9.6],
    [28.5, -4.5, 8.8],
    [21.5, -18.5, 9.0],
  ]
  for (const [x, z, h] of heroTrees) {
    const y = ground(x, z)
    colliders.circle(x, z, 0.36 + h * 0.03)
    buildSpruceTree(cluster(x, z), x, y, z, h, rand, true, true)
  }

  // Expansive snow spruce forest across the ~170m mountain valley.
  for (let i = 0; i < 340; i++) {
    const x = (rand() - 0.5) * 185
    const z = (rand() - 0.5) * 185
    if (Math.abs(x - 4.6) < 6.4) continue
    if (x > -10.5 && x < 5.5 && z > -24 && z < 13.5) continue
    if (Math.hypot(x - 24, z + 10) < 7.5) continue
    if (x > 6.5 && x < 24 && z > 2 && z < 15) continue
    if (z > 9 && z < 36 && Math.abs(x - pathX(z)) < 4.2) continue
    const y = ground(x, z)
    const close = Math.hypot(x, z) < 48
    if (close) colliders.circle(x, z, 0.45)
    buildSpruceTree(cluster(x, z), x, y, z, 5.4 + rand() * 6.8, rand, true, close)
  }

  // Snow-dusted granite boulders across the valley slopes.
  for (let i = 0; i < 200; i++) {
    const x = (rand() - 0.5) * 116
    const z = (rand() - 0.5) * 124
    if (Math.abs(x - 4.6) < 4.4) continue
    if (x > -9.2 && x < 3.6 && z > -23 && z < 12.6) continue
    if (Math.hypot(x - 24, z + 10) < 5.2) continue
    if (z > 8.2 && z < 35 && Math.abs(x - pathX(z)) < 2.8) continue
    const y = ground(x, z)
    const s = 0.45 + rand() * 1.25
    const b = cluster(x, z)
    b.lump(0x526170, [x, y + s * 0.14, z], [s * 1.1, s * 0.56, s * 0.88], [0.1, rand() * 6, 0.1], 1, 0.3)
    b.lump(0xe8f1fa, [x, y + s * 0.38, z], [s * 0.84, s * 0.22, s * 0.74], [0.05, rand() * 6, 0.05], 0, 0.12)
    if (s > 0.9 && Math.hypot(x, z) < 48) colliders.circle(x, z, s * 0.65)
  }

  // Short rustic snow-capped wooden roadside guide rails only along the entry lane (ZERO enclosing cages!).
  const fenceBatch = new Batch()
  buildRusticFence(
    fenceBatch,
    colliders,
    [
      [-11.8, 25.0],
      [-9.8, 20.5],
      [-7.2, 16.0],
      [-5.2, 12.0],
    ],
    ground,
    { postColor: 0x5c4234, railColor: 0x7b5b47, snowCap: true, seed: 301 },
  )
  fenceBatch.build(scene, true)

  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  for (const batch of cells.values()) batch.build(scene, true, mat)

  // Dry golden winter sedge grass tufts poking organically through the snowdrifts.
  const reedGeo = makeWinterReedGeo()
  const reedMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const reedMesh = new T.InstancedMesh(reedGeo, reedMat, 820)
  const dummy = new T.Object3D()
  const col = new T.Color()
  const reedCols = [0xa89268, 0x917e5a, 0xbaa579, 0x827359]
  let rCount = 0
  for (let i = 0; i < 820; i++) {
    const x = (rand() - 0.5) * 96
    const z = (rand() - 0.5) * 105
    if (Math.abs(x - 4.6) < 3.1) continue
    if (x > -8.2 && x < 3.0 && z > -22 && z < 12.2) continue
    if (z > 10 && z < 34 && Math.abs(x - pathX(z)) < 1.9) continue
    const y = ground(x, z)
    if (y > 14) continue
    dummy.position.set(x, y - 0.04, z)
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * 6.28, (rand() - 0.5) * 0.25)
    dummy.scale.set(0.65, 0.35 + rand() * 0.42, 0.65)
    dummy.updateMatrix()
    reedMesh.setMatrixAt(rCount, dummy.matrix)
    reedMesh.setColorAt(rCount++, col.set(reedCols[i % reedCols.length]))
  }
  reedMesh.count = rCount
  reedMesh.computeBoundingSphere()
  scene.add(reedMesh)

  return { extras: [reedGeo] }
}
