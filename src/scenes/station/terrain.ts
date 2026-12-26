import { trailEdges } from '../../core/verge'
import { GroveShadows } from '../../core/shade'
import { LeafLayers } from '../../core/leafLayers'
import { terrainEdge, valleyRim } from '../../core/extent'
import * as T from 'three'
import { shadeFoot } from '../../core/stone'
import { buildMountainRange } from '../../core/mountains'
import { buildRusticFence, type ColliderSet } from '../../core/craft'
import { createBarkMaterial, createBiomeCanopyMaterial } from '../../core/foliage'
import type { Surface } from '../../core/scene'
import { Batch, clamp, mix, random, smooth, type XYZ } from '../../core/shapes'
import { buildSpruceTree } from '../../core/trees'
import { eastWalk } from '../walks'
import { routes } from '../edges/routes'
import { powderMaterial, WinterCell } from './powder'
import { railAxis } from './runningGear'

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
  const laneDist = Math.abs(x - pathX(z))
  const laneFlat = smooth(8, 12, z) * smooth(45, 34, z) * (1 - smooth(2.8, 7.2, laneDist))

  // Expansive ~125m x 135m winter valley: gentle walkable snowy hills on both west & east flanks,
  // rising into steep rock/snow mountain cliffs only around the true outer valley rim (~55-65m out)!
  const westGentle = smooth(-12, -48, x) * (11.5 + 4 * Math.sin(z * 0.06))
  const eastGentle = smooth(11, 46, x) * (12.5 + 4.5 * Math.cos(z * 0.055 - 0.8))
  const dOuter = Math.hypot((x - 4) / 62, z / 68)
  // Keep the walking hills and rails intact. Only the distant upper
  // slopes break into wind-scoured snow shelves and exposed stone.
  const across = x * 0.19 + z * 0.084
  const spurs =
    smooth(0.95, 1.41, dOuter) *
    smooth(7, 27, railDist) *
    (4.7 * Math.sin(across) +
      3.6 * Math.cos(z * 0.16 - x * 0.095) +
      1.5 * Math.sin(2.8 * across + 0.81 * Math.sin(z * 0.56)) +
      0.68 * Math.cos(x * 0.73 - z * 0.46))
  const rimCliff =
    spurs +
    smooth(0.84, 1.35, dOuter) *
      (18 + 6 * Math.sin(x * 0.06 + z * 0.05) + 4 * Math.cos(z * 0.08 - x * 0.07)) *
      smooth(3, 38, railDist)

  const drift =
    0.85 * Math.sin(x * 0.14 + z * 0.11) +
    0.5 * Math.cos(z * 0.21 - x * 0.18) +
    0.22 * Math.sin(x * 0.36 + z * 0.32)

  const laneRise = z > 11.4 ? smooth(11.4, 30, z) * 1.45 : 0
  const openMask = Math.max(railFlat, yardFlat * 0.92)
  let y = 2.0 + laneRise + (westGentle + eastGentle + drift) * (1 - openMask) + rimCliff
  if (laneFlat > 0) y = mix(y, 2.0 + laneRise, laneFlat * 0.9)

  // Flat snowy scenic knoll across the tracks [24, -10] overlooking the glowing station & train!
  y = mix(y, 9.2, smooth(8, 2.25, Math.hypot(x - 24, z + 10)))
  // Grade the lip below the bench to keep the station visible from sitting height.
  y -= 0.98 * smooth(7.5, 1.5, Math.hypot(x - 19.5, z + 8.8)) * smooth(22.4, 19, x)
  // Keep track bed crisp and level at y = 2.0.
  y = mix(y, 2.0, 1 - smooth(2.6, 4.6, railDist))
  if (x > -8 && x < 2.8 && z > -21.6 && z < 8.4) y = Math.min(y, 2.04)
  const crest = valleyRim(x, z)
  const cut =
    1.85 * Math.sin(x * 0.59 + z * 0.16) +
    2.58 * Math.sin(x * 0.27 - z * 0.31) +
    0.58 * Math.cos(z * 0.89 - x * 0.9)
  // Ease the high cuts down into saddles before the distant skyline.
  // The gallery sits in a snow-covered bank on either side of the rails.
  const pass = smooth(58, 93, Math.hypot(x - 4, z))
  const shelf =
    1.7 * Math.sin(0.38 * x + 0.16 * z) +
    1.26 * Math.cos(0.44 * z - 0.33 * x) +
    0.71 * Math.sin(0.88 * x - 0.39 * z)
  y += pass * pass * (shelf - 0.86 * Math.abs(cut)) * smooth(8, 34, railDist)
  const shoulder = smooth(2.25, 7.9, railDist) * smooth(20, 7, railDist) * smooth(75.5, 85, Math.abs(z))
  const rise = 4.24 * shoulder * (1 + 0.11 * Math.cos(z * 0.53 + x * 0.86))
  y += crest * (0.59 + 0.18 * smooth(6, 22, railDist) + cut * 0.035) - pass * rimCliff * 0.27 + rise
  // Keep the rails level inside the entire bore, including the far end
  // where the outer valley ridge used to come up through the sleepers.
  const bore = smooth(80, 84, Math.abs(z)) * (1 - smooth(7.2, 14, railDist))
  y = mix(y, Math.min(y, 8.28 + 0.09 * railDist + 0.6 * Math.sin(0.26 * z - 0.47 * x)), bore)
  return mix(2, mix(y, 1.5, smooth(99, 115, Math.max(Math.abs(x), Math.abs(z)))), smooth(2.65, 4.9, railDist))
}

const edge = terrainEdge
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

const snowmanX = pathX(18) + 1.95
export const snowmanPos: XYZ = [snowmanX, ground(snowmanX, 18), 18]
export const snowmanYaw = -1.1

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
  if (onPlatform(x, z) || onNorthDeck(x, z) || inWaitingRoom(x, z) || onSteps(x, z) || onCrossing(x, z))
    return 'wood'
  if (Math.abs(x - 4.6) < 2.6) return 'gravel'
  return 'snow'
}

function makeWinterReedGeo() {
  const b = new Batch(),
    rnd = random(37)
  for (let i = 0; i < 7; i++) {
    const x = (rnd() - 0.5) * 0.65,
      z = (rnd() - 0.5) * 0.65
    const a = rnd() * 6.28,
      dx = Math.sin(a) * 0.014,
      dz = Math.cos(a) * 0.014
    const h = 0.42 + rnd() * 0.48
    const l: XYZ = [x - dx, -0.08, z - dz],
      r: XYZ = [x + dx, -0.08, z + dz]
    const mx = x * 1.22 + 0.05,
      mz = z * 1.22
    const ml: XYZ = [mx - dx * 0.65, h * 0.63, mz - dz * 0.65],
      mr: XYZ = [mx + dx * 0.65, h * 0.63, mz + dz * 0.65],
      top: XYZ = [x * 1.58 + 0.19, h, z * 1.58]
    const start = b.colors.length
    b.face(0xffffff, l, r, mr)
    b.face(0xffffff, l, mr, ml)
    b.face(0xffffff, ml, mr, top)
    for (let k = start; k < b.colors.length; k += 3) {
      const t = 0.62 + (b.positions[k + 1] / h) * 0.75
      b.colors[k] = t
      b.colors[k + 1] = t * 0.96
      b.colors[k + 2] = t * 0.85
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

export function* makeStationTerrain(scene: T.Scene, colliders: ColliderSet) {
  const g = new T.PlaneGeometry(edge * 2, edge * 2, size - 1, size - 1)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  const colors: number[] = []
  const rand = random(311)
  const c = new T.Color()
  const snowBright = new T.Color(0xe7f0fa)
  const snowShade = new T.Color(0xc2d6ea)
  const laneTrack = new T.Color(0xcbd7e5)
  const rock = new T.Color(0x556475)
  const ballast = new T.Color(0x50555d)
  const ballastSnow = new T.Color(0x9aa8b8)

  const mask = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    if (i % 4096 === 0) yield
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
    mask.set(
      [smooth(2.35, 1.05, laneDist), Math.max(railMask, smooth(0.65, 1.32, steep)), 1 / Math.hypot(1, steep)],
      3 * i,
    )
    colors.push(c.r, c.g, c.b)
  }

  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const terrain = new T.Mesh(g, powderMaterial(g, mask, pathX, snowmanPos, snowmanYaw))
  terrain.name = 'station-terrain'
  terrain.receiveShadow = true
  scene.add(terrain)
  yield

  // Far-horizon jagged snow mountain ranges encircling the winter valley.
  yield* buildMountainRange(
    scene,
    [
      [-165, -135, 78, 151],
      [-72, -185, 89, 137],
      [48, -195, 104, 132],
      [148, -145, 81, 137],
      [175, -28, 84, 162],
      [158, 108, 88, 144],
      [57, 181, 84, 137],
      [-158, 72, 77, 154],
      [-45, 178, 86, 126],
    ],
    {
      base: 0x4c5d72,
      mid: 0x7388a0,
      cap: 0xe3eef9,
      baseY: 2,
      grain: terrain.material.map!,
      seed: 350,
      snowy: true,
      // The far range has its own mesh, independent of the level track bed.
      minimumHeight: (x) => 8.7 * (1 - smooth(3, 9, Math.abs(x - railAxis))),
    },
  )

  yield
  const layered = new LeafLayers()
  const shade = new GroveShadows(ground)
  const cells = new Map<number, WinterCell>()
  const cluster = (x: number, z: number) => {
    const key = Math.floor(x / 34) * 100 + Math.floor(z / 34)
    if (!cells.has(key)) cells.set(key, new WinterCell(key, layered, shade))
    return cells.get(key)!
  }

  // Hand-placed hero 3D-bough snow spruces framing the entry lane, station & east overlook knoll.
  yield
  const heroTrees: [number, number, number][] = [
    [-13.2, 23.9, 8.4],
    [-14.8, 19, 9.8],
    [-2.0, 23.5, 7.2],
    [-12.9, 16.8, 7.3],
    [-12.2, 11.5, 8.8],
    [-11.6, 4.2, 9.4],
    [-11.0, -4.2, 10.4],
    [-10.2, -11.5, 8.6],
    [-6.8, -15.5, 7.6],
    [-8.5, -21.5, 9.8],
    [11.6, -15.8, 8.8],
    // Leave the view from the east bench open down to the platform.
    [12.4, -11.9, 9.4],
    [15.6, 4.5, 8.6],
    [14.8, 15.8, 9.2],
    [15.4, -27.5, 10.6],
    [29.5, -14.2, 9.6],
    [28.5, -4.5, 8.8],
    [21.5, -18.5, 9.0],
  ]
  for (const [x, z, h] of heroTrees) {
    yield
    const y = ground(x, z)
    shadeFoot(g, x, z, 0.35 * h, 0.36)
    colliders.circle(x, z, 0.36 + h * 0.03)
    buildSpruceTree(cluster(x, z), x, y, z, h, rand, true, true)
  }

  // Expansive snow spruce forest across the ~170m mountain valley.
  for (let i = 0; i < 340; i++) {
    if (i % 12 === 0) yield
    const x = (rand() - 0.5) * 185
    let z = (rand() - 0.5) * 185
    if (Math.abs(x - 4.6) < 6.4) continue
    if (x > -10.5 && x < 5.5 && z > -24 && z < 13.5) continue
    if (Math.hypot(x - 24, z + 10) < 7.5) continue
    if (x > 6.5 && x < 24 && z > 2 && z < 15) continue
    if (z > 9 && z < 36 && Math.abs(x - pathX(z)) < 5.9) continue
    // Leave the post shelter & east warming hut clear of low boughs without reseeding the forest.
    if (Math.hypot(x + 17.6, z - 2.25) < 3.6) z -= 4.5
    if (Math.hypot(x - 25.4, z + 13.2) < 5.8) z -= 6.5
    const close = Math.hypot(x, z) < 48
    // The snow-laden branches extend well past the trunk colliders.
    if (routes.station.craft.near(x, z, 3.4)) z += 3.5 + Math.sin(x)
    const y = ground(x, z)
    shadeFoot(g, x, z, 2.6, 0.32)
    colliders.circle(x, z, 0.45)
    buildSpruceTree(cluster(x, z), x, y, z, 5.4 + rand() * 6.8, rand, true, close)
  }

  // Snow-dusted granite boulders across the valley slopes.
  for (let i = 0; i < 200; i++) {
    if (i % 12 === 0) yield
    const x = (rand() - 0.5) * 116
    const z = (rand() - 0.5) * 124
    if (Math.abs(x - 4.6) < 4.4) continue
    if (x > -9.2 && x < 3.6 && z > -23 && z < 12.6) continue
    if (Math.hypot(x - 24, z + 10) < 5.2) continue
    if (z > 8.2 && z < 35 && Math.abs(x - pathX(z)) < 2.8) continue
    const s = 0.45 + rand() * 1.25
    shadeFoot(g, x, z, 1 + s, 0.35)
    cluster(x, z).outcrop(x, z, s, rand() * 6, rand(), ground)
    if (s > 0.9) colliders.circle(x, z, s * 0.65)
  }

  // Evergreen undergrowth with snow gathered on the upper branches.
  // Keep the layout independent of the seed that sets tree and boulder positions.
  const bushes = random(106)
  for (let i = 0; i < 96; i++) {
    if (i % 12 === 0) yield
    const x = bushes() * 66 - 33,
      z = bushes() * 64 - 32
    if (
      Math.abs(x - 4.6) < 5 ||
      (x > -11 && x < 5 && z < 14 && z > -24) ||
      Math.abs(x - pathX(z)) < 4.6 ||
      Math.hypot(x - 24, z + 10) < 5 ||
      Math.hypot(x - 25.4, z + 13.2) < 4.4 ||
      eastWalk.near(x, z, 1.4) ||
      (z > 3 && z < 15 && x > 6)
    )
      continue
    const cell = cluster(x, z)
    const size = 0.41 + bushes() * 0.63,
      base = ground(x, z)
    for (let k = 0; k < 7; k++) {
      const a = 2.39 * k + i,
        r = size * (0.91 - k * 0.074)
      const tip: XYZ = [x + Math.sin(a) * r, base + (0.25 + k * 0.093) * size, z + Math.cos(a) * r]
      cell.snowPineSpray(0x375c51, [x, base + size * 0.24, z], tip, size * 0.31)
    }
    shadeFoot(g, x, z, size * 1.2, 0.37)
  }
  // Smaller generations of spruce gather on the lee side of the valley.
  // Keep the line from the fallen trunk back to the station windows open.
  const saplings = random(703)
  for (const [x, z, h] of [
    [-32.6, -11.2, 3.9],
    [-32, -12.7, 2.1],
    [-33.7, -10.5, 1.75],
    [-29.9, 22.2, 3.4],
    [-28.9, 21.1, 2.3],
    [-13.8, -26.5, 2.7],
    [34.6, -17.3, 3.1],
    [35.9, -16.3, 1.63],
    [25.6, 25.6, 3.6],
    [26.5, 24.4, 2],
  ]) {
    if (colliders.hits(x, z)) continue
    yield
    shadeFoot(g, x, z, h * 0.45, 0.27)
    colliders.circle(x, z, 0.35)
    buildSpruceTree(cluster(x, z), x, ground(x, z), z, h, saplings, true, false)
  }

  // Small banks left along the outer edge of the sleepers and the path.
  cluster(3, 18).drift(13, 32, () => 2.94, ground)
  cluster(6, 18).drift(13, 31, () => 6.26, ground)
  cluster(-2, 18).drift(12, 26, (z) => pathX(z) - 1.77, ground)
  // Snow gathers along the platform base and on the windward shoulder.
  // Stop before the crossing boards and leave the inner rails exposed.
  cluster(4, -4).drift(-21, 8, () => 2.69, ground)
  cluster(4, -4).drift(-28, 8, (z) => 6.55 + 0.14 * Math.sin(z * 0.43), ground)
  cluster(-3, -7).drift(-19, -8, () => -2.65, ground)
  shadeFoot(g, snowmanX, 18, 1.15, 0.32)

  // Short rustic snow-capped wooden roadside guide rails only along the entry lane (ZERO enclosing cages!).
  const fenceBatch = new Batch(true)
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

  const clock = { value: 0 }
  yield
  const snowCanopyMat = yield* createBiomeCanopyMaterial(clock, 'winter')
  const mat = createBarkMaterial()
  yield
  shade.mount(scene, 'grove-shadows')
  layered.mount(scene, clock)
  yield
  for (const batch of cells.values()) {
    yield
    batch.finish(scene, mat, snowCanopyMat)
  }

  // Dry golden winter sedge grass tufts poking organically through the snowdrifts.
  trailEdges(scene, 'station', clock, {
    ground,
    paths: [[pathX, 12.5, 38]],
    patches: [
      [-4.2, 23.3, 2.3],
      [8.9, 19, 2.4],
      [10, -8, 2],
      [-9.2, 13.92, 1.86],
      [21, -12.1, 1.6],
      [-9.5, -13, 1.42],
    ],
    clear: (x, z) =>
      Math.abs(x - 4.6) > 2.42 && Math.hypot(x - snowmanX, z - 18) > 1.67 && !(x > -8 && x < 3 && z < 12.3),
  })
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
    if (Math.hypot(x - snowmanX, z - 18) < 1.55) continue
    if (eastWalk.near(x, z, 0.72) || Math.hypot(x - 25.4, z + 13.2) < 2.8) continue
    dummy.updateMatrix()
    reedMesh.setMatrixAt(rCount, dummy.matrix)
    reedMesh.setColorAt(rCount++, col.set(reedCols[i % reedCols.length]))
  }
  reedMesh.count = rCount
  reedMesh.computeBoundingSphere()
  scene.add(reedMesh)

  return {
    extras: [reedGeo],
    update(time: number) {
      clock.value = time
    },
  }
}
