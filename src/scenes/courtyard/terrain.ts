import { grassClump, meadowTexture } from '../../core/meadow'
import { trailEdges } from '../../core/verge'
import { GroveShadows } from '../../core/shade'
import { LeafLayers } from '../../core/leafLayers'
import { terrainEdge, valleyRim } from '../../core/extent'
import * as T from 'three'
import { bambooWalk, westWalk } from '../walks'
import { buildMountainRange } from '../../core/mountains'
import { buildOrganicStonePath, type ColliderSet } from '../../core/craft'
import type { Surface } from '../../core/scene'
import { Batch, clamp, mix, random, smooth, type XYZ } from '../../core/shapes'
import { groundMaterial } from '../../core/soil'
import { shadeFoot, WornFlagstones } from '../../core/stone'
import { buildGinkgoTree, buildMapleTree, buildSpruceTree } from '../../core/trees'
import { FoliageCell, createBarkMaterial, createBiomeCanopyMaterial } from '../../core/foliage'
import { createBank } from './shore'

export const waterY = 3.55
export const rainBasin = { x: -3.7, z: -25 }

export function pathX(z: number): number {
  if (z <= 5.2) return 0
  if (z >= 25.5) return 0
  const t = clamp((z - 5.2) / 20.3)
  return -2.1 * Math.sin(t * Math.PI) * smooth(0, 0.35, t)
}

/** Upper north hillside maple trail winding from behind the pavilion (z=-17) up to overlook (z=-52). */
export function upperTrailX(z: number): number {
  const t = clamp((-17 - z) / 35)
  return -11.5 * Math.sin(t * Math.PI * 0.85) + 4.5 * smooth(0.45, 1, t)
}

export function pondRadius(x: number, z: number): number {
  const ang = Math.atan2(z + 2.5, x)
  const wobble = 1 + 0.06 * Math.sin(ang * 3 + 0.5) + 0.04 * Math.cos(ang * 5 - 0.8)
  return Math.hypot(x / (9.5 * wobble), (z + 2.5) / (6.7 * wobble))
}

export function inPond(x: number, z: number): boolean {
  const radius = pondRadius(x, z)
  return radius < 0.99 || (radius < 1.13 && ground(x, z) < waterY + 0.01)
}

export function onBridge(x: number, z: number): boolean {
  return Math.abs(x) <= 1.75 && z >= -7.4 && z <= 4.7
}

export function onPavilion(x: number, z: number): boolean {
  return Math.abs(x) <= 4.5 && z >= -16.0 && z <= -8.6
}

export function onPavilionSteps(x: number, z: number): boolean {
  return Math.abs(x) <= 1.85 && z > -8.6 && z < -7.4
}

export const bridgePostZ = (x: number, i: number) => -7.4 + (i * (4.7 + 7.4)) / 8 - (x > 0 && i === 4 ? 0.22 : 0)

export function bridgeHeight(z: number): number {
  const t = clamp((z - -7.4) / (4.7 - -7.4))
  return 4.02 + Math.sin(t * Math.PI) * 0.72
}

function rawLand(x: number, z: number): number {
  // Spacious ~120m x 130m autumn mountain estate with natural rolling terrain!
  const southBase = mix(4.0, 1.85, smooth(7.5, 25.5, z))
  // Gentle climb up the northern maple hillside behind the pavilion (z = -18 -> -56) from y=4 up to y=15.5!
  const northClimb = smooth(-17.5, -52, z) * 11.5
  const base = southBase + northClimb

  // Wide walkable basin (~58m radius) transitioning smoothly into steep rocky autumn mountainsides.
  const dOuter = Math.hypot(x / 58, (z + 8) / 66)
  const outerWall =
    smooth(0.94, 1.55, dOuter) * (21 + 6 * Math.sin(x * 0.07 + z * 0.06) + 4 * Math.cos(x * 0.1 - z * 0.09))

  // Gentle walkable hills in the outer east/west maple groves so roaming feels lush and organic.
  const groveHills =
    smooth(16, 46, Math.hypot(x, z + 2)) *
    (5.2 + 3.2 * Math.sin(x * 0.09 + z * 0.08) + 2.4 * Math.cos(z * 0.11 - x * 0.07))
  const ripples =
    0.65 * Math.sin(x * 0.16 + z * 0.13) +
    0.38 * Math.cos(z * 0.22 - x * 0.19) +
    0.18 * Math.sin(x * 0.38 - z * 0.34)

  const southPathFlat = smooth(2, 5, z) * smooth(44, 35, z) * (1 - smooth(2.6, 7.5, Math.abs(x - pathX(z))))
  const northPathFlat =
    smooth(-13, -17, z) * smooth(-64, -53, z) * (1 - smooth(2.5, 7, Math.abs(x - upperTrailX(z))))
  const gardenFlat = smooth(18, 12.5, Math.hypot(x, z + 2.5))
  const overlookFlat = smooth(10.5, 6.0, Math.hypot(x - upperTrailX(-50), z + 50))
  const flatMask = Math.max(gardenFlat, southPathFlat * 0.92, northPathFlat * 0.92, overlookFlat * 0.95)

  let y = base + (groveHills + ripples) * (1 - flatMask) + outerWall

  // Carve the organic pond basin below waterY = 3.55.
  const pr = pondRadius(x, z)
  const basin = smooth(1.12, 0.78, pr)
  y = mix(y, 2.45 + 0.22 * Math.sin(x * 0.55 + z * 0.42), basin)

  // Fill behind the approach planks, including the last sloped triangle before the bridge.
  y = mix(y, 4, smooth(3.5, 1.8, Math.abs(x)) * smooth(3, 4, z) * smooth(6, 5, z))

  // Keep tea pavilion terrace & upper overlook cleanly graded.
  y = mix(y, 4.0, smooth(9.2, 5.8, Math.hypot(x, z + 12.6)))
  const clearing = smooth(17, 6, Math.abs(x - upperTrailX(-50))) * smooth(-53, -46, z) * smooth(-23, -37, z)
  y = mix(y, base - 0.82, clearing)
  y = mix(y, 15.2, smooth(6.8, 2.2, Math.hypot(x - upperTrailX(-50), z + 50)))
  // Open the skyline behind the teahouse, keeping the maple walk and
  // the lip of the overlook at their original elevations.
  const ledges =
    3.1 * Math.sin(0.22 * x - 0.14 * z) +
    2.4 * Math.cos(0.31 * z + 0.085 * x) +
    0.83 * Math.sin(0.71 * x + 0.38 * z)
  return y + valleyRim(x, z) * 0.72 + smooth(62, 90, Math.hypot(x, z)) * (ledges - 0.46 * outerWall)
}

const edge = terrainEdge
const size = edge * 2 + 1
const heights = new Float32Array(size * size)
for (let i = 0; i < size * size; i++) {
  heights[i] = rawLand((i % size) - edge, Math.floor(i / size) - edge)
}

export function ground(x: number, z: number): number {
  if (Math.max(Math.abs(x), Math.abs(z)) >= edge) return 22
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
  if (onBridge(x, z)) return bridgeHeight(z)
  if (onPavilion(x, z)) return 4.28
  if (onPavilionSteps(x, z)) {
    const t = clamp((z - -8.6) / 1.2)
    return mix(4.28, 4.02, t)
  }
  return ground(x, z)
}

export function surface(x: number, z: number): Surface {
  if (onBridge(x, z) || onPavilion(x, z)) return 'wood'
  if (onPavilionSteps(x, z) || bambooWalk.near(x, z, 0.5) || westWalk.near(x, z, 0.5)) return 'stone'
  if (z >= 4.4 && z <= 34 && Math.abs(x - pathX(z)) < 2.2) return 'stone'
  if (z <= -17 && z >= -53 && Math.abs(x - upperTrailX(z)) < 2.2) return 'stone'
  if (pondRadius(x, z) < 1.5 && pondRadius(x, z) >= 0.99) return 'gravel'
  return 'grass'
}

function makeWindMat(clock: { value: number }, flowers = false) {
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
      float phase = dot(root.xz, vec2(.65, .48));
      float breeze = sin(phase - clock * 1.65) + .35 * cos(clock * 2.5 - phase * 2.1);
      transformed.x += position.y * position.y * breeze * ${flowers ? '.07' : '.16'};
      transformed.z += position.y * .05 * sin(phase - clock * 1.5);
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
  mat.customProgramCacheKey = () => (flowers ? 'courtyard-flowers' : 'courtyard-grass')
  return mat
}

function gardenBlossom() {
  const b = new Batch()
  b.rod(0x4a7438, [0, -0.08, 0], [0.02, 0.64, 0], 0.012, 0.008, 3)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const center: XYZ = [0.02, 0.64, 0]
    const l: XYZ = [0.02 + Math.sin(a - 0.42) * 0.14, 0.68, Math.cos(a - 0.42) * 0.14]
    const r: XYZ = [0.02 + Math.sin(a + 0.42) * 0.14, 0.68, Math.cos(a + 0.42) * 0.14]
    b.face(0xffffff, center, l, r)
  }
  b.lump(0xffc93c, [0.02, 0.67, 0], [0.055, 0.045, 0.055])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  g.computeVertexNormals()
  return g
}

export function* makeCourtyardTerrain(scene: T.Scene, colliders: ColliderSet) {
  const g = new T.PlaneGeometry(edge * 2, edge * 2, size - 1, size - 1)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  const colors: number[] = []
  const rand = random(512)
  const c = new T.Color()
  const mossDeep = new T.Color(0x557038)
  const mossSun = new T.Color(0x8aa14a)
  const fallenMaple = new T.Color(0xc46032)
  const fallenGold = new T.Color(0xdba13b)
  const gravel = new T.Color(0xd2cab8)
  const shoreGravel = new T.Color(0xc0af8b)
  const shoreMoss = new T.Color(0x69843f)
  const pondBed = new T.Color(0x3a4d4a)
  const cliffRock = new T.Color(0x6c6862)

  const mask = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    if (i % 4096 === 0) yield
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = heights[i]
    pos.setY(i, y)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    const pr = pondRadius(x, z)
    const onSouth = z >= 4.2 && z <= 35 ? 1 - smooth(1.5, 2.8, Math.abs(x - pathX(z))) : 0
    const onNorth = z <= -16.5 && z >= -53 ? 1 - smooth(1.5, 2.8, Math.abs(x - upperTrailX(z))) : 0

    c.copy(mossDeep).lerp(mossSun, clamp(0.45 + 0.26 * Math.sin(x * 0.24 + z * 0.19) + rand() * 0.18))
    const maplePatch = clamp(0.5 + 0.5 * Math.sin(x * 0.24 - z * 0.21) + (rand() - 0.5) * 0.3)
    const goldPatch = clamp(0.5 + 0.5 * Math.cos(x * 0.19 + z * 0.24) + (rand() - 0.5) * 0.3)
    c.lerp(fallenMaple, smooth(0.6, 0.94, maplePatch) * 0.52)
    c.lerp(fallenGold, smooth(0.66, 0.96, goldPatch) * 0.38)
    const bank = pr + 0.035 * Math.sin(z * 2.1 - x) + 0.025 * Math.sin(x * 2.7)
    const shoreBand = smooth(1.03, 1.22, bank) * (1 - smooth(1.29, 1.55, bank))
    c.lerp(shoreMoss, smooth(1.24, 1.02, bank) * 0.76)
    c.lerp(shoreGravel, shoreBand * 0.65)
    c.lerp(gravel, Math.max(onSouth * 0.55, onNorth * 0.52))
    c.lerp(pondBed, smooth(1.03, 0.84, pr) * 0.92)
    c.lerp(cliffRock, smooth(0.65, 1.32, steep) * 0.9)
    c.multiplyScalar(0.91 + rand() * 0.16)
    mask.set([Math.max(onSouth, onNorth), smooth(0.65, 1.32, steep), shoreBand], 3 * i)
    colors.push(c.r, c.g, c.b)
  }

  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const terrain = new T.Mesh(g, groundMaterial(g, 'courtyard', mask))
  terrain.name = 'courtyard-terrain'
  terrain.receiveShadow = true
  scene.add(terrain)
  yield

  // Hand-laid 8-corner chipped stone steps: south approach AND upper north maple mountain trail!
  const stonePal = [0x8b8980, 0x9c988e, 0x7d7e77, 0xa8a295, 0x8d887d, 0x979388]
  buildOrganicStonePath(scene, {
    zStart: 35.5,
    worn: true,
    zEnd: 4.8,
    pathX,
    ground,
    palette: stonePal,
    seed: 519,
    widthScale: 1.08,
  })
  buildOrganicStonePath(scene, {
    zStart: -17.4,
    worn: true,
    zEnd: -50.0,
    pathX: upperTrailX,
    ground,
    palette: stonePal,
    seed: 527,
    widthScale: 1.0,
  })

  // Mossy stepping stones curving around both banks & behind the tea pavilion.
  const stepping = new WornFlagstones()
  const stepCols = [0x928f86, 0x85847c, 0xa19d92, 0x7c7b74]
  const slab = (x: number, z: number, r: number, tint: number) => {
    const spin = rand() * 6
    const corners = Array.from({ length: 9 }, (_, j): XYZ => {
      const a = spin + (j * Math.PI * 2) / 9
      const radius = r * (1 + 0.12 * Math.cos(a * 3 - spin))
      const px = x + Math.sin(a) * radius,
        pz = z + Math.cos(a) * radius
      return [px, ground(px, pz) + 0.047, pz]
    })
    stepping.add([x, ground(x, z) + 0.055, z], corners, tint, ground)
  }
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2
    const sx = Math.cos(a) * 11.4
    const sz = -2.5 + Math.sin(a) * 8.4
    if (Math.abs(sx) < 2.3 && sz > 3.2) continue
    if (onPavilion(sx, sz) || onPavilionSteps(sx, sz) || inPond(sx, sz)) continue
    if (sz < -8.2 && Math.abs(sx) < 5.3) continue
    const r = 0.36 + rand() * 0.18
    slab(sx, sz, r, stepCols[i % stepCols.length])
  }
  for (let x = -7.5; x <= 7.5; x += 1.25) {
    const sz = -17.3 - 0.5 * Math.cos(x * 0.35)
    slab(x, sz, 0.45, stepCols[Math.abs(Math.round(x)) % stepCols.length])
  }
  stepping.build(scene)

  // Distant multi-ridge misty autumn mountain silhouettes.
  yield* buildMountainRange(
    scene,
    [
      [-155, -145, 89, 122],
      [-45, -172, 89, 135],
      [78, -155, 86, 114],
      [165, -36, 79, 108],
      [-162, -32, 76, 111],
      [-105, 148, 74, 48],
      [115, 142, 76, 52],
    ],
    {
      base: 0x625a5d,
      mid: 0x86574c,
      cap: 0xa66b46,
      baseY: 4,
      grain:terrain.material.map!,
      seed: 540,
    },
  )

  yield
  const layered = new LeafLayers()
  const shade = new GroveShadows(ground)
  const cells = new Map<number, FoliageCell>()
  const cluster = (x: number, z: number) => {
    const key = Math.floor(x / 34) * 100 + Math.floor(z / 34)
    if (!cells.has(key)) cells.set(key, new FoliageCell(key, layered, shade))
    return cells.get(key)!
  }

  const addBambooClump = (cx: number, cz: number, stalks: number, rng = rand) => {
    const b = cluster(cx, cz)
    const bamCols = [0x4c7c3d, 0x5c8e45, 0x3f6e37]
    for (let i = 0; i < stalks; i++) {
      const x = cx + (rng() - 0.5) * 2.1
      const z = cz + (rng() - 0.5) * 2.1
      const y = ground(x, z)
      const h = 5.5 + rng() * 4.0
      const leanX = (rng() - 0.5) * 0.6
      const leanZ = (rng() - 0.5) * 0.6
      const col = bamCols[i % bamCols.length]
      b.rod(col, [x, y - 0.1, z], [x + leanX, y + h, z + leanZ], 0.052, 0.03, 5)
      for (let j = 0; j < 6; j++) {
        const lift = 0.34 + (i % 3) * 0.11 + j * 0.56
        const t = (lift + 0.1) / (h + 0.1)
        const r = 0.058 - 0.022 * t
        const joint: XYZ = [x + leanX * t, y + lift, z + leanZ * t]
        b.tube(0x839950, joint, r, r + 0.002, 0.032, 7)
        if (j === 3 && i % 3 === 0) {
          const tip: XYZ = [joint[0] + 0.41 * Math.sin(i + cx), joint[1] + 0.35, joint[2] + 0.42 * Math.cos(i + cx)]
          b.rod(col, joint, tip, 0.014, 0.005)
          b.bamboo(tip, i + cx)
        }
      }
      for (let k = 0; k < 4; k++) {
        const ly = y + h * (0.62 + k * 0.12)
        const t = (ly - y) / h
        const tip: XYZ = [x + leanX * t + (rng() - 0.5) * 0.55, ly, z + leanZ * t + (rng() - 0.5) * 0.55]
        b.rod(col, [x + leanX * (t - 0.035), ly - h * 0.035, z + leanZ * (t - 0.035)], tip, 0.017, 0.006, 5)
        b.bamboo(tip, rng() * 6)
      }
    }
    colliders.circle(cx, cz, 0.92)
  }

  // Hero multi-branch detailed trees framing gate, pond, pavilion, and upper mountain maple trail!
  yield
  const heroTrees: [number, number, number, 'maple' | 'ginkgo' | 'cedar'][] = [
    [-5.8, 22.8, 6.4, 'maple'],
    [6.2, 22.2, 8.2, 'ginkgo'],
    [-7.4, 14.8, 6.8, 'maple'],
    [7.8, 14.5, 6.6, 'maple'],
    [-12.2, 5.2, 7.0, 'maple'],
    [13.6, 4.4, 8.4, 'ginkgo'],
    [-14.6, -1.8, 8.2, 'ginkgo'],
    [-12.6, -5.8, 7.2, 'maple'],
    [13.4, -6.2, 6.8, 'maple'],
    [-8.6, -13.6, 7.8, 'maple'],
    [8.8, -14.0, 9.2, 'ginkgo'],
    [-6.2, -20.5, 9.6, 'cedar'],
    [5.8, -20.8, 10.2, 'cedar'],
    [-11.5, -27.5, 7.4, 'maple'],
    [-5.2, -35.5, 8.6, 'ginkgo'],
    [-16.2, -39.0, 7.8, 'maple'],
    [-1.5, -45.5, 7.6, 'maple'],
    [11.8, -50.2, 8.8, 'ginkgo'],
  ]
  for (const [x, z, h, kind] of heroTrees) {
    yield
    const y = ground(x, z)
    shadeFoot(g, x, z, 0.38 * h, 0.62)
    const b = cluster(x, z)
    colliders.circle(x, z, 0.34 + h * 0.03)
    if (kind === 'maple') buildMapleTree(b, x, y, z, h, rand, true)
    else if (kind === 'ginkgo') buildGinkgoTree(b, x, y, z, h, rand, true)
    else buildSpruceTree(b, x, y, z, h, rand, false, true)
  }

  for (const [bx, bz, n] of [
    [-18.5, 8.5, 9],
    [-21.2, -9.8, 10],
    [-10.4, -19.2, 8],
    [10.2, -19.5, 9],
    [18.8, 8.2, 8],
    [26.5, -24.0, 10],
    [-28.0, 2.5, 9],
  ]) {
    addBambooClump(bx, bz, n)
  }

  // Expansive surrounding autumn mountain forest across the full ~160m valley!
  for (let i = 0; i < 360; i++) {
    if (i % 12 === 0) yield
    let x = (rand() - 0.5) * 185
    const z = (rand() - 0.5) * 185 - 8
    if (pondRadius(x, z) < 1.65) continue
    if (Math.abs(x) < 9.5 && z < -6 && z > -19) continue
    if (z > 3.5 && z < 38 && Math.abs(x - pathX(z)) < 5.0) continue
    if (z < -16 && z > -55 && Math.abs(x - upperTrailX(z)) < 5.0) continue
    if (Math.hypot(x - upperTrailX(-50), z + 50) < 8.5) continue
    // Keep the NW maple swing terrace, bamboo spring, and sightline toward the pavilion clear without reseeding.
    if (
      Math.hypot(x + 19.5, z + 16.2) < 6.8 ||
      Math.hypot(x + 18.2, z + 7.8) < 4.5 ||
      westWalk.near(x, z, 2.4)
    )
      x -= 8.5
    const y = ground(x, z)
    const b = cluster(x, z)
    const close = Math.hypot(x, z + 6) < 48
    shadeFoot(g, x, z, 2.7)
    colliders.circle(x, z, 0.45)
    const r = rand()
    if (r < 0.45) buildMapleTree(b, x, y, z, 5.4 + rand() * 4.4, rand, close)
    else if (r < 0.72) buildGinkgoTree(b, x, y, z, 6.2 + rand() * 4.8, rand, close)
    else buildSpruceTree(b, x, y, z, 6.8 + rand() * 5.2, rand, false, close)
  }

  // Mossy shore rocks & garden shrubs throughout the estate.
  const shrubCols = [0x4c7036, 0x5d823b, 0x6f8e3d, 0x9c4b2d, 0xb86d32]
  const bank = createBank(waterY, ground)
  for (let i = 0; i < 64; i++) {
    if (i % 12 === 0) yield
    const a = (i / 64) * Math.PI * 2 + rand() * 0.08
    const wobble = 1 + 0.06 * Math.sin(a * 3 + 0.5) + 0.04 * Math.cos(a * 5 - 0.8)
    const rad = 0.99 + rand() * 0.1
    const x = Math.cos(a) * 9.5 * wobble * rad
    const z = -2.5 + Math.sin(a) * 6.7 * wobble * rad
    if (Math.abs(x) < 2.6 && (z > 2.2 || z < -6.5)) continue
    const s = 0.34 + rand() * 0.62
    shadeFoot(g, x, z, 0.72 + s)
    bank.place(x, z, s, rand() * 6, rand())
    if (s > 0.72) colliders.circle(x, z, s * 0.6)
  }
  // Loose gravel continues below the wet line. Keep its seed independent
  // so the boulders, lanterns and collision volumes stay in place.
  const shoreRand = random(882)
  for (let i = 0; i < 88; i++) {
    if (i % 12 === 0) yield
    const a = shoreRand() * Math.PI * 2
    const u = 9.5 * Math.cos(a),
      v = 6.7 * Math.sin(a)
    const r = 0.82 + shoreRand() * 0.29
    for (let j = 0; j < 5; j++) {
      const x = u * r + 0.72 * (shoreRand() - 0.5),
        z = v * r - 2.5 + 0.72 * (shoreRand() - 0.5)
      const h = ground(x, z)
      if (h > waterY + 0.27 || h < waterY - 0.69 || onBridge(x, z) || onPavilion(x, z)) continue
      const radius = 0.036 + 0.113 * shoreRand() ** 2
      bank.gravel(x, z, radius, shoreRand() * 6.28)
    }
  }
  bank.build(scene, terrain.material)
  for (let i = 0; i < 380; i++) {
    if (i % 12 === 0) yield
    const x = (rand() - 0.5) * 115
    const z = (rand() - 0.5) * 120 - 8
    if (pondRadius(x, z) < 1.48 || onPavilion(x, z) || onPavilionSteps(x, z)) continue
    if (z > 3.5 && z < 36 && Math.abs(x - pathX(z)) < 2.6) continue
    if (z < -16.5 && z > -54 && Math.abs(x - upperTrailX(z)) < 2.6) continue
    if (Math.abs(x) < 8 && z < -15.5 && z > -18.8) continue
    const y = ground(x, z)
    const s = 0.24 + rand() * 0.58
    const b = cluster(x, z)
    const isShrub = rand() < 0.74
    const skipSwing =
      Math.hypot(x + 19.5, z + 16.2) < 4.6 ||
      Math.hypot(x + 18.2, z + 7.8) < 2.8 ||
      westWalk.near(x, z, 1.35)
    if (!skipSwing) {
      shadeFoot(g, x, z, 0.8 + s)
      if (!isShrub && s > 0.72) colliders.circle(x, z, s * 0.68)
    }
    for (let j = 0; j < 3; j++) {
      const a = s * (0.52 + j * 0.22)
      const shade = isShrub ? shrubCols[Math.floor(rand() * shrubCols.length)] : 0x73736b
      const u = x + (rand() - 0.5) * s * 0.8,
        v = z + (rand() - 0.5) * s * 0.8
      const spin = rand() * 6
      if (skipSwing) continue
      if (isShrub) b.shrub(shade, [u, ground(u, v), v], a, spin, Math.hypot(x, z) < 42, 'maple')
      else b.lump(shade, [u, y + a * 0.18, v], [a * 1.1, a * 0.55, a], [0.08, spin, 0.1], 1, 0.26)
    }
  }

  const grove = random(5679)
  for (const [x,z,n] of [[11,7.55,5],[17.5,14,6],[22,8.4,5],[27.6,4.1,7],[21,2.4,4],
    [20.1,-3.8,7],[22.1,-6,8],[24.7,-5.8,7],[26.1,-2.5,6]]) {
    addBambooClump(x, z, n, grove)
  }
  // Low canopies on the uphill side let the visitor see the fallen leaves underneath.
  const saplings = random(502)
  for (const [x, z, h] of [
    [36.7, -13.2, 4.3],
    [37.9, -12.3, 2.8],
    [-28.6, 12.5, 3.6],
    [-22.8, 10.3, 2.4],
    [17.4, 22, 3.65],
    [14.3, -28.1, 3.1],
    [-21.6, 25.7, 2.8],
  ]) {
    if (colliders.hits(x, z)) continue
    yield
    shadeFoot(g, x, z, h * 0.41)
    colliders.circle(x, z, 0.36)
    buildMapleTree(cluster(x, z), x, ground(x, z), z, h, saplings, false)
  }
  const clock = { value: 0 }
  yield
  const leaves = yield* createBiomeCanopyMaterial(clock, 'autumn')
  const mat = createBarkMaterial()
  yield
  shade.mount(scene, 'grove-shadows')
  layered.mount(scene, clock)
  yield
  for (const batch of cells.values()) {
    yield
    batch.finish(scene, mat, leaves)
  }

  // Wind-swaying moss grass, shoreline reeds & autumn wildflowers across the expanded 110m valley!
  const grassMat = makeWindMat(clock, false)
  const flowerMat = makeWindMat(clock, true)
  trailEdges(scene, 'courtyard', clock, {
    ground,
    paths: [
      [pathX, 5.31, 35],
      [upperTrailX, -50, -17.6],
    ],
    patches: [
      [-7.42, 14.74, 3],
      [7.7, 14.4, 2.5],
      [-5.81, 22.8, 2.7],
      [6.3, 22.27, 2.95],
      [-11.6, -27.31, 2.7],
      [-9.83, 0.6, 2.3],
      [9.2, 0.36, 2.45],
    ],
    clear: (x, z) => pondRadius(x, z) > 1.025 && !onPavilion(x, z) && !onPavilionSteps(x, z),
  })
  grassMat.map = meadowTexture()
  grassMat.alphaToCoverage = true
  grassMat.alphaTest = 0.32
  const blade = grassClump(true, 0.61)
  const tuft = grassClump(false)
  const blossom = gardenBlossom()
  const slope = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const grassPalette = [0x6e8d3e, 0x809d44, 0x5c7d38, 0x99ab4b, 0xa89242]
  const flowerPalette = [0xfff8e2, 0xe85a3a, 0xffd24c, 0xf7e3d4, 0xd9462f]
  const dummy = new T.Object3D()
  const col = new T.Color()

  const grassGroups: T.InstancedMesh[] = []
  for (let gx = -3; gx <= 3; gx++) {
    yield
    for (let gz = -3; gz <= 2; gz++) {
      const x0 = gx * 18
      const z0 = gz * 18 + 2
      const mesh = new T.InstancedMesh(blade, grassMat, Math.abs(gx) <= 1 && gz >= -2 ? 1200 : 750)
      let count = 0
      for (let k = 0; k < mesh.count; k++) {
        const x = x0 + (rand() - 0.5) * 18
        const z = z0 + (rand() - 0.5) * 18
        const pr = pondRadius(x, z)
        if (pr < 1.04 || (pr > 1.09 && pr < 1.38)) continue
        if (onPavilion(x, z) || onPavilionSteps(x, z)) continue
        if (z > 4 && z < 36 && Math.abs(x - pathX(z)) < 1.75) continue
        if (z < -16.5 && z > -53 && Math.abs(x - upperTrailX(z)) < 1.75) continue
        const y = ground(x, z)
        const isReed = pr <= 1.09
        const d = z > 4 ? Math.abs(x - pathX(z)) : z < -16.5 ? Math.abs(x - upperTrailX(z)) : 5
        const verge = smooth(1.63, 2.89, d + 0.18 * Math.cos(z * 3.71 + x))
        const h = isReed ? 0.52 + rand() * 0.45 : (0.125 + rand() * 0.206) * (0.44 + 0.56 * verge)
        dummy.position.set(x, y - 0.02, z)
        slope
          .set(ground(x - 0.12, z) - ground(x + 0.12, z), 0.24, ground(x, z - 0.12) - ground(x, z + 0.12))
          .normalize()
        dummy.quaternion.setFromUnitVectors(up, slope)
        dummy.rotateY(rand() * Math.PI * 2)
        const width = isReed ? 0.52 : 0.37 + 0.26 * verge
        dummy.scale.set(width, h, width)
        dummy.updateMatrix()
        const tint = grassPalette[Math.floor(rand() * grassPalette.length)]
        if (
          Math.hypot(x - rainBasin.x, z - rainBasin.z) < 0.82 ||
          bambooWalk.near(x, z, 0.68) ||
          westWalk.near(x, z, 0.68) ||
          Math.hypot(x + 19.5, z + 16.2) < 2.8 ||
          Math.hypot(x + 18.2, z + 7.8) < 1.8
        )
          continue
        mesh.setMatrixAt(count, dummy.matrix)
        mesh.setColorAt(count++, col.set(tint))
      }
      mesh.count = count
      if (!count) continue
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      grassGroups.push(mesh)
      scene.add(mesh)
    }
  }

  const flowerMesh = new T.InstancedMesh(blossom, flowerMat, 900)
  let fCount = 0
  for (let i = 0; i < 900; i++) {
    const x = (rand() - 0.5) * 95
    const z = (rand() - 0.5) * 105 - 6
    const pr = pondRadius(x, z)
    if (pr < 1.42 || onPavilion(x, z) || onPavilionSteps(x, z)) continue
    if (z > 4 && z < 36 && Math.abs(x - pathX(z)) < 1.9) continue
    if (z < -16.5 && z > -53 && Math.abs(x - upperTrailX(z)) < 1.9) continue
    const y = ground(x, z)
    dummy.position.set(x, y, z)
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * 6.28, (rand() - 0.5) * 0.25)
    dummy.scale.setScalar(0.36 + rand() * 0.38)
    const tint = flowerPalette[Math.floor(rand() * flowerPalette.length)]
    if (
      Math.hypot(x - rainBasin.x, z - rainBasin.z) < 0.72 ||
      bambooWalk.near(x, z, 0.7) ||
      westWalk.near(x, z, 0.7) ||
      Math.hypot(x - 22.85, z + 3.65) < 1.65 ||
      Math.hypot(x + 19.5, z + 16.2) < 2.8 ||
      Math.hypot(x + 18.2, z + 7.8) < 1.8
    )
      continue
    dummy.updateMatrix()
    flowerMesh.setMatrixAt(fCount, dummy.matrix)
    flowerMesh.setColorAt(fCount++, col.set(tint))
  }
  flowerMesh.count = fCount
  flowerMesh.computeBoundingSphere()
  flowerMesh.receiveShadow = true
  scene.add(flowerMesh)

  return {
    stones: bank.stones,
    extras: [blade, tuft, blossom],
    update(time: number, eye: T.Vector3) {
      clock.value = time
      for (const grp of grassGroups) {
        const dist = grp.boundingSphere!.center.distanceTo(eye)
        grp.visible = dist < 56
        grp.geometry = dist < 25 ? blade : tuft
      }
    },
  }
}
