import { mistAtRim, type CloudField } from './bank'
import { trailEdges } from '../../core/verge'
import { GroveShadows } from '../../core/shade'
import { LeafLayers } from '../../core/leafLayers'
import { terrainEdge } from '../../core/extent'
import * as T from 'three'
import { pinwheelWalk, westRidgeWalk } from '../walks'
import { routes } from '../edges/routes'
import { buildOrganicStonePath, buildRusticFence, type ColliderSet } from '../../core/craft'
import { createBarkMaterial, createBiomeCanopyMaterial, FoliageCell } from '../../core/foliage'
import type { Surface } from '../../core/scene'
import { Batch, clamp, mix, random, smooth, type XYZ } from '../../core/shapes'
import { groundMaterial } from '../../core/soil'
import { shadeFoot } from '../../core/stone'
import { grassClump, meadowTexture } from '../../core/meadow'
import { RockBatch, stoneMaterial } from '../../core/outcrop'
import { buildBroadleafTree, buildSpruceTree } from '../../core/trees'

export function pathX(z: number): number {
  const t = clamp((z + 24.5) / 55.5)
  return Math.sin(t * Math.PI * 1.45) * 2.2 * smooth(0, 0.14, t)
}

export function onOverlook(x: number, z: number): boolean {
  return Math.abs(x) <= 4.8 && z >= -30.5 && z <= -24.5
}

export function inObservatory(x: number, z: number): boolean {
  return x >= 4.2 && x <= 9.6 && z >= -6.2 && z <= -0.8
}

export function pathDistance(x: number, z: number): number {
  if (z < -24.5 || z > 46) return 99
  return Math.abs(x - pathX(z))
}

// The blanket, cushions and kite reel share a small level spot beside the trail.
export const picnic = { x: -2, y: 32.05, z: -18 }
export const dandelionSpots: readonly [number, number][] = [
  [-5.8, 15.8],
  [4.2, -14.5],
]
function onBlanket(x: number, z: number, margin: number) {
  return Math.abs(x - picnic.x) < 1.24 + margin && Math.abs(z - picnic.z) < 1.15 + margin
}

// The same cool and sunlit patches run through the ground and blade colours.
function meadowLight(x: number, z: number) {
  return (
    0.48 + 0.22 * Math.sin(x * 0.18 + z * 0.14) + 0.15 * Math.cos(z * 0.26) + 0.12 * Math.sin(0.83 * x - 0.94 * z)
  )
}

function plateauEnvelope(x: number, z: number): number {
  // Spacious ~120m x 130m organic highland island plateau floating above the sea of clouds!
  const ang = Math.atan2(z - 4, x)
  const wobble = 1 + 0.12 * Math.sin(ang * 3 + 0.4) + 0.08 * Math.cos(ang * 5 - 0.7)
  const rx = 56 * wobble
  const rz = 62 * wobble
  const d = Math.hypot(x / rx, (z - 4) / rz)
  return 1 - smooth(0.76, 1.08, d)
}

function rawLand(x: number, z: number): number {
  const base = mix(32.2, 23.2, smooth(-24.5, 44.0, z))
  const env = plateauEnvelope(x, z)
  const roll =
    2.4 * Math.sin(x * 0.085 + z * 0.065) +
    1.5 * Math.cos(z * 0.11 - x * 0.09) +
    0.75 * Math.sin(x * 0.18 + z * 0.15)
  const pd = pathDistance(x, z)
  let ridgeY = base + roll * smooth(1.8, 9.0, pd)

  // Flat meadow plateaus around key landmarks.
  const cabinPad = smooth(7.8, 4.4, Math.hypot(x - 6.8, z + 3.5))
  const approach = smooth(13, 3, Math.abs(z + 3.5)) * smooth(5.5, 1.8, pd)
  ridgeY = mix(ridgeY, 29.0, Math.max(cabinPad, approach))
  ridgeY = mix(ridgeY, 32.2, smooth(8.6, 4.6, Math.hypot(x, z + 24.5)))
  ridgeY = mix(ridgeY, 29.6, smooth(8.5, 4.0, Math.hypot(x + 11.5, z - 4)))
  ridgeY = mix(ridgeY, 32.4, smooth(8.5, 3.8, Math.hypot(x - 17.5, z + 14)))
  // Sweeping west knoll for 3rd highland windmill [-34, -14].
  ridgeY = mix(ridgeY, 34.0, smooth(12.0, 5.2, Math.hypot(x + 34, z + 14)))
  ridgeY = mix(ridgeY, picnic.y, smooth(5.7, 2.88, Math.hypot(x - picnic.x, z - picnic.z)))

  // Natural dramatic alpine cliff drop-off ONLY at the true outer rocky cliff edge (zero invisible walls on green meadow!).
  let cliff = mix(7.0, ridgeY, smooth(0.02, 0.36, env))

  // The deck projects over a cove that widens towards the cloud sea.
  const bank = z + 25.6 - 0.012 * x * x + 0.32 * Math.sin(x * 0.45)
  const northCliff = smooth(0, -11.5, bank) * smooth(34, 13, Math.abs(x))
  cliff = mix(cliff, 11.0, northCliff)
  // Keep turf under the backing boards. A 5 cm lip stays below the
  // threshold for a stair step when running onto the platform.
  const underDeck = Math.abs(x) <= 5 && z >= -31 && z <= -24
  return underDeck ? Math.min(cliff, 32.15) : cliff
}

const edge = terrainEdge
const size = edge * 2 + 1
// Grade only the ground beneath the benches. Let the meadow resume its
// original slope outside the footprint, including at the edge of the path.
export const meadowSeats = [
  [-4.1, 11.5],
  [-28.2, -16.5],
] as const
const pads = meadowSeats.map(([x, z]) => ({ x, z, height: rawLand(x, z) }))
const heights = new Float32Array(size * size)
for (let i = 0; i < size * size; i++) {
  const x = (i % size) - edge,
    z = Math.floor(i / size) - edge
  let height = rawLand(x, z)
  for (const pad of pads) height = mix(height, pad.height, smooth(3.85, 2.12, Math.hypot(x - pad.x, z - pad.z)))
  heights[i] = height
}

export function ground(x: number, z: number): number {
  if (Math.max(Math.abs(x), Math.abs(z)) >= edge) return 7.0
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
  if (onOverlook(x, z)) return 32.2
  if (inObservatory(x, z)) return 29.06
  return ground(x, z)
}

export function surface(x: number, z: number): Surface {
  if (onOverlook(x, z) || inObservatory(x, z)) return 'wood'
  if (pathDistance(x, z) < 1.9 || westRidgeWalk.near(x, z, 0.5)) return 'stone'
  return 'grass'
}

function makeWindMaterial(clock: { value: number }, flowers = false) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float phase = dot(root.xz, vec2(.58,.29)) - clock * 1.37;
      float gust = sin(phase) + .32 * sin(dot(root.xz, vec2(-.63,1.24)) - clock * 1.81);
      float bladeHeight = max(position.y, 0.);
      // Preserve the shared wind direction even when individual tufts are rotated.
      mat3 axes = mat3(instanceMatrix);
      vec3 bend = vec3(.28 * gust, -.03 * gust * gust, .11 * sin(phase + .78));
      bend *= bladeHeight * bladeHeight * length(axes[1]) * ${flowers ? '.65' : '1.'};
      transformed += (bend * axes) / vec3(dot(axes[0], axes[0]), dot(axes[1], axes[1]), dot(axes[2], axes[2]));
      ${flowers ? '' : 'vColor.rgb *= 1. + .12 * gust * bladeHeight;'}
    `,
      )
    if (flowers) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n if (color.b < .999) vColor.xyz = color;',
      )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal *= faceDirection;',
    )
  }
  mat.customProgramCacheKey = () => (flowers ? 'highland-flowers' : 'highland-grass')
  return mat
}

function alpineFlower() {
  const b = new Batch()
  b.rod(0x557349, [0, -0.08, 0], [0.03, 0.72, 0], 0.008, 0.005, 3)
  for (const sign of [-1, 1]) {
    const root: XYZ = [0.012, 0.28 + sign * 0.07, 0]
    const tip: XYZ = [sign * 0.16, root[1] + 0.11, 0.045]
    const fold: XYZ = [sign * 0.092, root[1] + 0.096, 0.018]
    b.face(0x648545, root, fold, tip)
    b.face(0x89a855, root, tip, [fold[0], fold[1] - 0.028, fold[2] + 0.031])
  }
  const center: XYZ = [0.03, 0.72, 0]
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const edge = (angle: number, r: number, y: number): XYZ => [
      0.03 + Math.sin(a + angle) * r,
      y,
      Math.cos(a + angle) * r,
    ]
    const l = edge(-0.33, 0.078, 0.753)
    const r = edge(0.33, 0.078, 0.753)
    const end = edge(0, 0.113, 0.75 + 0.011 * Math.sin(i * 4))
    b.face(0xffffff, center, l, r)
    b.face(0xffffff, l, end, r)
  }
  b.lump(0xedaf36, [0.03, 0.739, 0], [0.038, 0.028, 0.038])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  g.computeVertexNormals()
  return g
}

export function* makeHighlandTerrain(scene: T.Scene, colliders: ColliderSet, bank: CloudField) {
  const g = new T.PlaneGeometry(edge * 2, edge * 2, size - 1, size - 1)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  const colors: number[] = []
  const rand = random(919)
  const c = new T.Color()
  const meadow = new T.Color(0x568562)
  const sunMeadow = new T.Color(0xb4be6c)
  const dirt = new T.Color(0xc9b493)
  const cliff = new T.Color(0x767c80)

  const mask = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    if (i % 4096 === 0) yield
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = heights[i]
    pos.setY(i, y)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    const pd = pathDistance(x, z)
    c.copy(meadow).lerp(sunMeadow, clamp(meadowLight(x, z) + rand() * 0.13))
    c.lerp(dirt, (1 - smooth(0.98, 2.34, pd + Math.sin(z * 1.42) * 0.14)) * 0.85)
    c.lerp(cliff, smooth(0.62, 1.25, steep) * 0.94)
    c.multiplyScalar(0.92 + rand() * 0.15)
    mask.set([smooth(2.29, 0.92, pd), smooth(0.62, 1.25, steep), 0], 3 * i)
    colors.push(c.r, c.g, c.b)
  }

  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const visible: number[] = [],
    rim: number[] = []
  const indices = g.index!.array
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      d = indices[i + 2]
    if (Math.max(heights[a], heights[b], heights[d]) <= 11) continue
    const group = Math.min(heights[a], heights[b], heights[d]) < 24.5 ? rim : visible
    group.push(a, b, d)
  }
  g.setIndex(visible.concat(rim))
  g.addGroup(0, visible.length, 0)
  g.addGroup(visible.length, rim.length, 1)
  g.computeVertexNormals()
  const land = groundMaterial(g, 'highland', mask)
  const terrain = new T.Mesh(g, [land, mistAtRim(land, bank)])
  terrain.renderOrder = -1
  shadeFoot(g, -11.5, 4, 5.6, 0.6)
  shadeFoot(g, 17.5, -14, 5.2, 0.6)
  shadeFoot(g, -34, -14, 5.2, 0.6)
  shadeFoot(g, picnic.x, picnic.z, 2.2, 0.32)
  terrain.name = 'highland-terrain'
  terrain.receiveShadow = true
  scene.add(terrain)
  yield

  // Beveled mineral-washed worn flagstones winding across the sunlit highland ridge!
  buildOrganicStonePath(scene, {
    zStart: 42.5,
    zEnd: -24.2,
    worn: true,
    pathX,
    ground,
    palette: [0xc9beab, 0xbab19f, 0xd4c9b6, 0xaba496, 0xc3b7a0, 0xd8cdb8],
    seed: 932,
    widthScale: 1.05,
  })

  // Weathered alpine wooden pasture fence flanking only the sheer cliff overlooks beside the north deck.
  const fenceBatch = new Batch(true)
  buildRusticFence(
    fenceBatch,
    colliders,
    [
      [-14.5, -24.8],
      [-10.2, -25.2],
      [-5.1, -24.7],
    ],
    ground,
    { postColor: 0x724b33, railColor: 0x9b6d46, seed: 941 },
  )
  buildRusticFence(
    fenceBatch,
    colliders,
    [
      [5.1, -24.7],
      [9.8, -25.1],
      [14.2, -24.6],
    ],
    ground,
    { postColor: 0x724b33, railColor: 0x9b6d46, seed: 942 },
  )
  fenceBatch.build(scene, true)

  // Lush wind-sculpted alpine trees with alpha leaf-atlas canopies & smooth-normal rooted trunks!
  yield
  const layered = new LeafLayers()
  const shade = new GroveShadows(ground)
  const cells = new Map<number, FoliageCell>()
  const cluster = (x: number, z: number) => {
    const key = Math.floor(x / 36) * 100 + Math.floor(z / 36)
    if (!cells.has(key)) cells.set(key, new FoliageCell(key, layered, shade))
    return cells.get(key)!
  }

  yield
  const heroTrees: [number, number, number, 'broad' | 'pine'][] = [
    [-16.5, 22, 6.2, 'broad'],
    [-14.2, 16, 5.8, 'pine'],
    [16.8, 22, 6.6, 'broad'],
    [18.2, 14, 6.0, 'pine'],
    [-21.2, -8, 6.4, 'broad'],
    [-15.5, -18, 5.8, 'pine'],
    [15.6, -2, 6.2, 'broad'],
    [12.8, -21, 6.4, 'pine'],
    [-27.5, -4, 6.8, 'broad'],
    [-40.5, -21, 7.2, 'pine'],
    [28.5, 6, 6.6, 'broad'],
    [32.5, -19, 7.0, 'pine'],
    [-22.5, 34, 6.8, 'broad'],
    [18.5, 36, 7.2, 'pine'],
  ]
  for (const [tx, tz, h, kind] of heroTrees) {
    yield
    const ty = ground(tx, tz)
    if (ty < 21) continue
    shadeFoot(g, tx, tz, 0.4 * h)
    colliders.circle(tx, tz, 0.36 + h * 0.032)
    const b = cluster(tx, tz)
    if (kind === 'broad') buildBroadleafTree(b, tx, ty, tz, h, rand, { detailed: true, windLeanX: 0.07 })
    else buildSpruceTree(b, tx, ty, tz, h, rand, false, true)
  }

  // Scattered outer plateau groves, cliff boulders & meadow shrubs across the full ~120m plateau.
  const rockCols = [0x858a8c, 0x73797d, 0x999d99, 0x6c7276]
  const shrubCols = [0x4c8244, 0x629948, 0x7ead4b, 0x3f7341]
  for (let i = 0; i < 65; i++) {
    if (i % 12 === 0) yield
    let x = (rand() - 0.5) * 98
    let z = (rand() - 0.5) * 105 + 4
    let y = ground(x, z)
    if (y < 21.5 || pathDistance(x, z) < 5.5 || onOverlook(x, z)) continue
    if (
      Math.hypot(x + 11.5, z - 4) < 7.5 ||
      Math.hypot(x - 17.5, z + 14) < 7.5 ||
      Math.hypot(x + 34, z + 14) < 7.5
    )
      continue
    if (x > 1.5 && x < 12.5 && z > -9 && z < 2) continue
    if (Math.abs(x) < 12 && z < -20) continue
    if (Math.hypot(x + 10.2, z + 10.0) < 5.5 || westRidgeWalk.near(x, z, 2.8)) {
      z += 13.0
      y = ground(x, z)
    }
    const close = Math.hypot(x, z) < 38
    // Leave room for the low boughs on either side of the bend. Keep
    // the same detail level so later trees use the same random sequence.
    if (routes.highland.craft.near(x, z, 3.2)) {
      x += z < 47 ? 3.2 : -3.2
      y = ground(x, z)
    }
    shadeFoot(g, x, z, 2.8)
    colliders.circle(x, z, 0.45)
    const b = cluster(x, z)
    if (rand() < 0.52)
      buildBroadleafTree(b, x, y, z, 4.8 + rand() * 3.4, rand, { detailed: close, windLeanX: 0.07 })
    else buildSpruceTree(b, x, y, z, 5.2 + rand() * 3.8, rand, false, close)
  }

  const rocks = new RockBatch()
  for (let i = 0; i < 290; i++) {
    if (i % 12 === 0) yield
    const x = (rand() - 0.5) * 106
    const z = (rand() - 0.5) * 112 + 4
    const y = ground(x, z)
    if (y < 20.5 || pathDistance(x, z) < 2.6 || onOverlook(x, z)) continue
    if (onBlanket(x, z, 1.18)) continue
    if (
      Math.hypot(x + 11.5, z - 4) < 5.2 ||
      Math.hypot(x - 17.5, z + 14) < 5.0 ||
      Math.hypot(x + 34, z + 14) < 5.0
    )
      continue
    if (x > 2.5 && x < 11.5 && z > -8 && z < 1) continue
    const s = 0.34 + rand() * 0.9
    const b = cluster(x, z)
    const isShrub = rand() < 0.56
    const keepClear =
      Math.hypot(x + 30.4, z - 26) < 3.3 ||
      Math.hypot(x + 10.2, z + 10.0) < 4.4 ||
      westRidgeWalk.near(x, z, 1.45) ||
      Math.hypot(x + 16.3, z + 5.2) < 2.6
    if (!keepClear) shadeFoot(g, x, z, 0.8 + s)
    for (let j = 0; j < 3; j++) {
      const a = s * (0.48 + j * 0.24)
      const palette = isShrub ? shrubCols : rockCols
      const shade = palette[Math.floor(rand() * palette.length)]
      const u = x + (rand() - 0.5) * s * 0.7,
        v = z + (rand() - 0.5) * s * 0.7
      const angle = rand() * 6,
        base = ground(u, v)
      if (keepClear) continue
      if (isShrub) {
        b.shrub(shade, [u, base, v], a, angle, Math.hypot(x, z) < 42)
      } else {
        rocks.stone(shade, [u, base + 0.07 * a, v], [a, 0.61 * a, 0.87 * a], [0.08, angle, 0.14])
      }
    }
    if (!keepClear && !isShrub && s > 0.78) colliders.circle(x, z, s * 0.65)
  }

  // Short tilted shelves where the turf breaks on the steep face below the west mill.
  // Leave both grassy shoulders clear so the knoll can still be approached from either side.
  const grit = random(615)
  for (const [x, z, r] of [
    [-38.2, -5.9, 0.88],
    [-36.9, -5.7, 1.41],
    [-35.6, -5.2, 1.13],
    [-36.2, -4.3, 0.72],
    [-33.8, -4, 0.56],
    [-32.9, -4.2, 0.91],
    [-31.6, -5.1, 1.42],
    [-30.4, -5.3, 0.8],
  ]) {
    shadeFoot(g, x, z, r * 1.6)
    if (r > 0.8) colliders.circle(x, z, r * 0.83)
    rocks.stone(0x8b8d87, [x, ground(x, z), z], [1.23 * r, 0.64 * r, 0.86 * r], [0.22, grit() * 0.42, 0.14])
    for (let i = 0; i < 6; i++) {
      const u = x + (grit() * 2.6 - 1.3) * r,
        v = z + (i % 2 ? 1 : -1) * (0.52 + grit() * 0.55) * r
      const h = ground(u, v),
        size = r * (0.16 + grit() * 0.32)
      if (i % 3 === 0) cluster(u, v).shrub(shrubCols[i], [u, h, v], size * 1.63, grit() * 6, true)
      else rocks.stone(rockCols[i % 4], [u, h, v], [size, 0.63 * size, 0.9 * size], [0.25, grit(), 0.18])
    }
  }

  const clock = { value: 0 }
  rocks.build(scene, true, stoneMaterial())
  yield
  const canopyMat = yield* createBiomeCanopyMaterial(clock, 'temperate')
  const mat = createBarkMaterial()
  yield
  shade.mount(scene, 'grove-shadows')
  layered.mount(scene, clock)
  yield
  for (const batch of cells.values()) {
    yield
    batch.finish(scene, mat, canopyMat)
  }

  // Expansive wind-swept alpine grass & 5-color wildflower clusters across the entire 120m meadow!
  trailEdges(scene, 'highland', clock, {
    ground,
    paths: [[pathX, -24.15, 42]],
    patches: [
      [-6.7, 9.2, 2.8],
      [-5.3, 7.5, 2.1],
      [-14, 17.15, 2.7],
      [-3.8, -19.8, 1.86],
      [3, -14, 1.74],
    ],
    clear: (x, z) =>
      !onOverlook(x, z) &&
      !onBlanket(x, z, 0.33) &&
      !inObservatory(x, z) &&
      pathDistance(x, z) > 0.63 &&
      pads.every((p) => Math.hypot(x - p.x, z - p.z) > 1.31),
  })
  const grassMat = makeWindMaterial(clock, false)
  const flowerMat = makeWindMaterial(clock, true)
  grassMat.map = meadowTexture()
  grassMat.alphaToCoverage = true
  grassMat.alphaTest = 0.32
  const blade = grassClump(true, 0.7)
  const tuft = grassClump(false)
  const blossom = alpineFlower()
  const grassShade = new T.Color(0x578861)
  const grassSun = new T.Color(0xc5ce71)
  const flowerPalette = [0xfffaf1, 0xb7ceef, 0xffdc73, 0xd7c7ef, 0xfff7d9]
  const dummy = new T.Object3D()
  const col = new T.Color()
  const up = new T.Vector3(0, 1, 0),
    slopeNormal = new T.Vector3()

  const grassGroups: T.InstancedMesh[] = []
  for (let gx = -3; gx <= 3; gx++) {
    yield
    for (let gz = -3; gz <= 3; gz++) {
      const x0 = gx * 18
      const z0 = gz * 18 + 4
      const baseCount = Math.abs(gx) <= 1 && Math.abs(gz) <= 1 ? 1250 : 780
      // Short, close turf at pillow height uses the existing picnic cell and LOD.
      const detail = gx === 0 && gz === -1 ? 670 : 0
      const mesh = new T.InstancedMesh(blade, grassMat, baseCount + detail)
      let count = 0
      for (let k = 0; k < mesh.count; k++) {
        const fine = k >= baseCount
        const x = fine ? picnic.x + (rand() - 0.5) * 7 : x0 + (rand() - 0.5) * 18
        const z = fine ? picnic.z - 1.2 + (rand() - 0.5) * 8 : z0 + (rand() - 0.5) * 18
        const y = ground(x, z)
        const dx = ground(x + 0.5, z) - ground(x - 0.5, z)
        const dz = ground(x, z + 0.5) - ground(x, z - 0.5)
        const pd = pathDistance(x, z)
        if (y < 20 || Math.hypot(dx, dz) > 0.85 || pd < 1.48 || onOverlook(x, z)) continue
        if (onBlanket(x, z, fine ? 0.19 : 0.35)) continue
        if (x > 3.6 && x < 10.2 && z > -6.8 && z < -0.2) continue
        if (
          Math.hypot(x + 11.5, z - 4) < 3.6 ||
          Math.hypot(x - 17.5, z + 14) < 3.4 ||
          Math.hypot(x + 34, z + 14) < 3.4
        )
          continue
        const patch = 0.5 + 0.29 * Math.sin(x * 1.56 + z * 0.85) + 0.21 * Math.cos(2.1 * z - x * 0.72)
        const verge = smooth(1.31, 2.48, pd + 0.19 * Math.sin(4.3 * z + x))
        const nearPicnic = smooth(5.5, 2.5, Math.hypot(x - picnic.x, z - picnic.z))
        const length = fine ? 0.1 + 0.1 * rand() + 0.09 * patch : 0.24 + 0.18 * rand() + 0.13 * patch
        let h = length * (0.33 + 0.67 * verge) * (1 - 0.13 * nearPicnic)
        if (pinwheelWalk.near(x, z, 0.78) || westRidgeWalk.near(x, z, 0.78)) h *= 0.36
        if (Math.hypot(x + 10.2, z + 10.0) < 2.4) h *= 0.25
        for (const [px, pz] of dandelionSpots) {
          const d = (x - px) ** 2 + (z - pz) ** 2
          if (d < 1.2) h *= mix(0.23, 1, smooth(0.22, 1.2, d))
        }
        for (const pad of pads) h *= mix(0.105, 1, smooth(1.02, 1.52, Math.hypot(x - pad.x, z - pad.z)))
        dummy.position.set(x, y - 0.008, z)
        dummy.quaternion.setFromUnitVectors(up, slopeNormal.set(-dx, 1, -dz).normalize())
        dummy.rotateY(rand() * Math.PI * 2)
        const width = (fine ? 0.4 : 0.64) * (0.81 + 0.36 * rand())
        dummy.scale.set(width, h, width)
        dummy.updateMatrix()
        mesh.setMatrixAt(count, dummy.matrix)
        const tint = clamp(meadowLight(x, z) + 0.21 * patch + (rand() - 0.5) * 0.43)
        mesh.setColorAt(count++, col.copy(grassShade).lerp(grassSun, tint))
      }
      mesh.count = count
      if (!count) continue
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      grassGroups.push(mesh)
      scene.add(mesh)
    }
  }

  // Low groups of daisies around the blanket. Keep the axis
  // between the pillow, the reel and the mountain skyline clear.
  const pockets = [
    [-1.82, -19.83, 0.23, 0],
    [-2.49, -20.25, 0.24, 2],
    [-4.27, -19.84, 0.4, 0],
    [-4.55, -19.1, 0.32, 1],
    [-3.53, -21.37, 0.42, 3],
    [-1.87, -21.65, 0.29, 4],
    [2.38, -21.71, 0.35, 0],
    [-3.91, -16.45, 0.34, 2],
    [-4.15, -17.05, 0.42, 4],
  ]
  const garden = random(388)
  const clusters = 105
  const flowerMesh = new T.InstancedMesh(blossom, flowerMat, 1400 + (pockets.length + clusters) * 7)
  let fCount = 0
  for (const [cx, cz, height, color] of pockets) {
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4 + rand() * 0.8
      const x = cx + Math.cos(angle) * i * 0.052,
        z = cz + Math.sin(angle) * i * 0.048
      if (pathDistance(x, z) < 1.53 || onBlanket(x, z, 0.28)) continue
      dummy.position.set(x, ground(x, z), z)
      dummy.rotation.set((rand() - 0.5) * 0.82, angle, (rand() - 0.5) * 0.68)
      dummy.scale.setScalar(height * (0.71 + rand() * 0.36))
      dummy.updateMatrix()
      flowerMesh.setMatrixAt(fCount, dummy.matrix)
      flowerMesh.setColorAt(fCount++, col.set(flowerPalette[i === 3 ? 4 : color]))
    }
  }
  for (let i = 0; i < 1400; i++) {
    const nearPath = i < 480
    const z = nearPath ? -22 + rand() * 62 : (rand() - 0.5) * 98 + 4
    const x = nearPath ? pathX(z) + (rand() < 0.5 ? -1 : 1) * (2.0 + rand() * 4.5) : (rand() - 0.5) * 94
    const y = ground(x, z)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    if (y < 21 || steep > 0.78 || pathDistance(x, z) < 1.9 || onOverlook(x, z)) continue
    if (Math.hypot(x - picnic.x, z - picnic.z) < 4.5) continue
    if (x > 3.6 && x < 10.2 && z > -6.8 && z < -0.2) continue
    if (
      Math.hypot(x + 11.5, z - 4) < 3.8 ||
      Math.hypot(x - 17.5, z + 14) < 3.5 ||
      Math.hypot(x + 34, z + 14) < 3.5
    )
      continue
    dummy.position.set(x, y, z)
    dummy.rotation.set((rand() - 0.5) * 0.28, rand() * 6.28, (rand() - 0.5) * 0.28)
    dummy.scale.setScalar(0.42 + rand() * 0.42)
    dummy.updateMatrix()
    const shade = flowerPalette[Math.floor(rand() * flowerPalette.length)]
    if (dandelionSpots.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.66)) continue
    if (westRidgeWalk.near(x, z, 0.78) || Math.hypot(x + 10.2, z + 10.0) < 2.4) continue
    flowerMesh.setMatrixAt(fCount, dummy.matrix)
    flowerMesh.setColorAt(fCount++, col.set(shade))
  }
  // Reuse the wind-animated flower mesh and preserve the original meadow's seed.
  for (let i = 0; i < clusters; i++) {
    const { x, z } = i < 47
      ? pinwheelWalk.at(2 + garden() * 31, (i % 2 ? 1 : -1) * (1.05 + garden() * 1.48))
      : { x: 29.7 + garden() * 7, z: 7.1 + garden() * 7.2 }
    const shade = flowerPalette[Math.floor(garden() * flowerPalette.length)]
    for (let k = 0; k < 7; k++) {
      const a = x + garden() - .5, b = z + garden() - .5
      if (pinwheelWalk.near(a,b,.83) || colliders.hits(a,b)) continue
      dummy.position.set(a, ground(a,b), b)
      dummy.rotation.set(garden() * .5 - .25, garden() * 6.28, garden() * .5 - .25)
      dummy.scale.setScalar(.38 + garden() * .45)
      dummy.updateMatrix()
      flowerMesh.setMatrixAt(fCount, dummy.matrix)
      flowerMesh.setColorAt(fCount++, col.set(shade))
    }
  }
  flowerMesh.count = fCount
  flowerMesh.computeBoundingSphere()
  flowerMesh.receiveShadow = true
  scene.add(flowerMesh)

  return {
    extras: [blade, tuft, blossom],
    update(time: number, eye: T.Vector3) {
      clock.value = time
      for (const grp of grassGroups) {
        const dist = grp.boundingSphere!.center.distanceTo(eye)
        grp.visible = dist < 60
        grp.geometry = dist < 27 ? blade : tuft
      }
    },
  }
}
