import * as T from 'three'
import {
  addWinterberryTwig,
  archedLeaf,
  cuppedBloom,
  snowPillow,
  winterBarkWoods,
  winterBerryGlaze,
} from '../../core/botany'
import { createBarkMaterial, createBiomeCanopyMaterial, FoliageCell, type BiomeAtlasKind } from '../../core/foliage'
import { haloDots, softDisc } from '../../core/halo'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { random, smooth, type XYZ } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { buildSpruceTree } from '../../core/trees'
import { outskirts, routes, type Place } from './routes'
import type { Site, Tick } from './site'

const flowers: Record<Place, number[]> = {
  island: [0xfff0df, 0xe8b04d, 0x7ea6bc],
  station: [0xc92b1e, 0xdf3d26, 0xa81f1a],
  courtyard: [0xe68428, 0xf0be3e, 0xb8381d],
  highland: [0xfff3c4, 0xdc965f, 0x886cba],
}

const vergeWoods = new Set([...winterBarkWoods, oak, pine, 0x78563c, 0x8f6647, 0x828647, 0x5d6134])
const vergeStones = new Set([0x78806b, 0x707362, 0x646656, 0x78818f, 0x8c806d, 0x9aaec0, 0xa29578])
const vergeGlaze = new Set([...winterBerryGlaze, 0xe66e37, 0x388385, 0xef782e, 0x2d7b7e, 0xd96134])
const vergeWeaves = new Set([0x58b6be, 0xf16839, 0x72af66, 0xbb341a, 0xa82d1c, 0xd8b470])

function makeVergeModel() {
  return new CraftModel({
    woods: vergeWoods,
    stones: vergeStones,
    glaze: vergeGlaze,
    weaves: vergeWeaves,
  })
}

/** Graceful curved trailside plant: glazed winterberry holly in winter, cupped blooms elsewhere. */
function sprig(m: CraftModel, site: Site, x: number, z: number, rng: () => number, scale = 1) {
  const { place, ground } = site
  const winter = place === 'station'
  const y = ground(x, z) - 0.022
  const root: Point = [x, y, z]
  if (winter) {
    const a = rng() * Math.PI * 2
    const reach = scale * (0.14 + 0.18 * rng())
    const h = scale * (0.28 + 0.34 * rng())
    addWinterberryTwig(m, root, Math.cos(a) * reach, h, Math.sin(a) * reach, rng, {
      dense: false,
      snowCap: rng() < 0.45,
      leaves: true,
      baseRadius: 0.0075 * scale,
    })
    return
  }
  const h = scale * (0.24 + 0.3 * rng())
  const yaw = rng() * Math.PI * 2
  const leanX = Math.cos(yaw) * (0.04 + 0.09 * rng()) * scale
  const leanZ = Math.sin(yaw) * (0.04 + 0.09 * rng()) * scale
  const mid: Point = [x + leanX * 0.42, y + h * 0.56, z + leanZ * 0.42]
  const top: Point = [x + leanX, y + h, z + leanZ]
  const green = place === 'courtyard' ? 0x6f7f38 : place === 'island' ? 0x678a47 : 0x6d9144
  const lightGreen = place === 'courtyard' ? 0x8f9d48 : 0x8fa852
  m.rod(green, root, mid, 0.007 * scale, 0.005 * scale, 4)
  m.rod(green, mid, top, 0.005 * scale, 0.0032 * scale, 4)
  for (let j = 0; j < 4; j++) {
    const d = 0.08 + j * 0.15
    const a = yaw + j * 2.399
    archedLeaf(
      m,
      j % 2 ? green : lightGreen,
      [x + leanX * d * 0.6, y + h * d, z + leanZ * d * 0.6],
      a,
      h * (0.48 - 0.24 * d),
      h * (0.12 + 0.22 * rng()),
      0.025 * scale,
    )
  }
  const tone = flowers[place][Math.floor(rng() * 3)]
  cuppedBloom(m, top, 0.052 * scale, tone, yaw)
}

/** Handcrafted curved swallowtail pennant cloth with subtle wind ripple. */
function curvedPennant(m: CraftModel, yTop: number, height: number, length: number, color: number, phase: number) {
  const base = new T.Color(color)
  const shade = base.clone().multiplyScalar(0.84)
  const c = new T.Color()
  const pt = (u: number, v: number): Point => {
    const taper = 1 - u * 0.88
    const midY = yTop - height * 0.5 - u * height * 0.18
    const py = midY + (v - 0.5) * height * taper
    const wave = u * (0.048 * Math.sin(u * 4.4 + phase) + 0.026 * u)
    return [u * length, py, wave]
  }
  m.patch(
    8,
    3,
    (u, v) => {
      c.copy(base).lerp(shade, 0.35 * (0.5 + 0.5 * Math.sin(u * 4.4 + phase)))
      return [pt(u, v), c]
    },
    false,
    color,
  )
  // Back face with reversed U ordering so both sides light cleanly under single-sided CraftModel.
  m.patch(
    8,
    3,
    (u, v) => {
      const ru = 1 - u
      c.copy(base).lerp(shade, 0.35 * (0.5 + 0.5 * Math.sin(ru * 4.4 + phase)))
      return [pt(ru, v), c]
    },
    false,
    color,
  )
}

/** Turned cage lantern matching the craft quality of the station warming hut lamps. */
function stationTrailLantern(m: CraftModel, glass: Model, x: number, y: number, z: number, tilt: number) {
  const topY = y + 0.6
  m.rod(bark, [x, y - 0.12, z], [x + tilt, topY, z - tilt * 0.5], 0.072, 0.058, 10)
  m.tube(iron, [x + tilt * 0.88, topY - 0.05, z - tilt * 0.44], 0.064, 0.066, 0.026, 12)
  const lx = x + tilt,
    ly = topY + 0.145,
    lz = z - tilt * 0.5
  m.lathe(
    iron,
    [lx, ly - 0.15, lz],
    [
      [0.118, 0],
      [0.128, 0.02],
      [0.102, 0.046],
      [0.112, 0.058],
    ],
    14,
  )
  m.tube(brass, [lx, ly - 0.095, lz], 0.106, 0.106, 0.011, 14)
  glass.tube(0xffcb72, [lx, ly, lz], 0.088, 0.08, 0.195, 14)
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI * 0.5 + Math.PI * 0.25
    const rx = Math.cos(a) * 0.091,
      rz = Math.sin(a) * 0.091
    m.rod(iron, [lx + rx, ly - 0.11, lz + rz], [lx + rx, ly + 0.115, lz + rz], 0.0085, 0.0085, 5)
  }
  m.lathe(
    iron,
    [lx, ly + 0.105, lz],
    [
      [0.155, 0],
      [0.146, 0.02],
      [0.092, 0.056],
      [0.045, 0.092],
      [0.018, 0.11],
      [0, 0.114],
    ],
    14,
  )
  snowPillow(m, [lx, ly + 0.175, lz], [0.135, 0.052, 0.138])
  snowPillow(m, [x, y + 0.015, z], [0.22, 0.072, 0.2], [0, tilt * 12, 0])
  return [lx, ly, lz] as const
}

// A few handcrafted hints in the same materials as the object at the end of the path.
function waymarks(m: CraftModel, site: Site) {
  const { path, place, ground } = site
  for (let i = 0, d = 2.6; d < path.length - 4; d += 7.8 + (i % 3) * 0.6, i++) {
    const { x, z, yaw } = path.at(d, i % 2 ? 1.05 : -1.05)
    m.at([x, ground(x, z), z], yaw + 0.14 * Math.cos(i), () => {
      if (place === 'island') {
        // Painted glass fishing floats slung in hemp twine on weathered driftwood.
        m.rod(0x8f6647, [0, -0.14, 0], [0.058, 0.86, 0], 0.054, 0.041, 10)
        m.tube(0x78563c, [0.058, 0.855, 0], 0.036, 0.041, 0.025, 10)
        m.lump(0xa29578, [0.02, 0.02, 0.04], [0.12, 0.055, 0.1], [0.1, i, 0.08], 1)
        for (let j = 0; j < 4; j++) m.tube(0xd8b470, [0.054, 0.725 + j * 0.022, 0], 0.052, 0.052, 0.019, 12)
        for (const s of [-1, 1]) {
          const v = 0.48 + 0.086 * s,
            u = 0.05 + 0.158 * s
          const col = s > 0 ? 0xd96134 : 0x2d7b7e
          m.curve(
            0xd8b470,
            [
              [0.054, 0.77, 0],
              [u * 0.72, v + 0.18, s * 0.02],
              [u, v + 0.118, 0],
            ],
            0.0085,
            8,
          )
          m.bead(col, [u, v, 0], [0.095, 0.132, 0.091], [0, 0, s * 0.08], 1, 0.14)
          m.tube(0xfff0d4, [u, v, 0], 0.097, 0.097, 0.042, 16)
          m.tube(brass, [u, v + 0.126, 0], 0.02, 0.032, 0.024, 12)
          for (let n = 0; n < 4; n++) {
            const a = (n * Math.PI) / 2 + 0.4
            m.curve(
              0xd8b470,
              [
                [u, v - 0.13, 0],
                [u + Math.cos(a) * 0.098, v, Math.sin(a) * 0.094],
                [u, v + 0.126, 0],
              ],
              0.0055,
              8,
            )
          }
        }
      } else if (place === 'courtyard') {
        // Paired cut green bamboo culms with raised nodes and a knotted vermilion cord tie.
        for (const s of [-1, 1]) {
          const h = 0.78 + s * 0.12
          const px = 0.058 * s
          m.tube(0x828647, [px, h * 0.5 - 0.06, 0], 0.046, 0.052, h + 0.12, 14)
          for (let j = 0; j < 3; j++) {
            const ny = h - 0.16 - 0.25 * j
            if (ny < 0.06) continue
            m.tube(0x5d6134, [px, ny, 0], 0.054, 0.055, 0.018, 14)
            m.tube(0xb9ab68, [px, ny + 0.011, 0], 0.052, 0.052, 0.007, 14)
          }
          m.tube(0xc9b468, [px, h + 0.006, 0], 0.047, 0.048, 0.01, 14)
          m.tube(0x463a28, [px, h + 0.012, 0], 0.034, 0.034, 0.006, 12)
        }
        // Layered braided vermilion cord wrapping both culms with a tied bow & hanging tails.
        for (let r = 0; r < 3; r++) {
          const cy = 0.55 + r * 0.022
          m.curve(
            r === 1 ? 0xa82d1c : 0xbb341a,
            [
              [-0.112, cy, 0],
              [-0.06, cy, 0.062],
              [0.06, cy, 0.062],
              [0.112, cy, 0],
              [0.06, cy, -0.062],
              [-0.06, cy, -0.062],
            ],
            0.011,
            20,
            true,
          )
        }
        m.bead(0xa82d1c, [0, 0.572, -0.064], [0.026, 0.024, 0.02], undefined, 0, 0.12)
        for (const s of [-1, 1]) {
          // Bow loops and gracefully curving hanging ribbon tails.
          m.curve(
            0xbb341a,
            [
              [0, 0.572, -0.064],
              [s * 0.052, 0.618, -0.078],
              [s * 0.078, 0.585, -0.074],
              [s * 0.042, 0.555, -0.07],
              [0, 0.572, -0.064],
            ],
            0.009,
            14,
          )
          m.curve(
            0xa82d1c,
            [
              [0, 0.568, -0.064],
              [s * 0.032, 0.48, -0.082],
              [s * 0.058, 0.37, -0.072],
            ],
            0.0085,
            10,
          )
          m.bead(brass, [s * 0.058, 0.365, -0.072], [0.011, 0.013, 0.011], undefined, 0, 0.12)
        }
      } else if (place === 'highland') {
        // Tapered cedar waymark post with brass collars, turned finial & curved wind-rippled pennant.
        const h = 1.06 + 0.14 * Math.sin(i * 2)
        m.rod(oak, [0, -0.14, 0], [0, h, 0], 0.036, 0.022, 10)
        m.lathe(
          brass,
          [0, h - 0.01, 0],
          [
            [0.026, 0],
            [0.034, 0.02],
            [0.032, 0.046],
            [0.015, 0.072],
            [0, 0.082],
          ],
          14,
        )
        const color = [0x58b6be, 0xf16839, 0x72af66][i % 3]
        curvedPennant(m, h - 0.045, 0.22, 0.41, color, i * 1.7)
        for (const y of [h - 0.045, h - 0.265]) m.tube(brass, [0, y, 0], 0.031, 0.031, 0.022, 12)
      }
    })
  }
}

export function trail(scene: T.Scene, site: Site) {
  const { path, place, kind, ground } = site
  const m = makeVergeModel()
  const rng = random(Math.floor(path.length * 131))
  const snow = place === 'station'
  const glass = new Model(true)
  const bits: number[] = []
  if (kind === 'craft' && !snow) waymarks(m, site)
  for (let d = 0.6, side = 1; d < path.length - 1.55; d += 2.35 + rng() * 2.05, side *= -1) {
    const { x, z, yaw } = path.at(d, side * (0.78 + 0.34 * rng()))
    const y = ground(x, z)
    const stone = place === 'courtyard' ? 0x78806b : snow ? 0x9aaec0 : 0xa29578
    const clusterCount = snow ? 2 : 3
    for (let i = 0; i < clusterCount; i++) {
      const px = x + (rng() - 0.5) * 0.95,
        pz = z + (rng() - 0.5) * 0.95
      const r = 0.065 + 0.145 * rng()
      const py = ground(px, pz)
      m.lump(stone, [px, py, pz], [r, 0.58 * r, 0.8 * r], [0.1, yaw + i * 1.7, 0.12], 1)
      if (snow && r > 0.12) snowPillow(m, [px, py + 0.48 * r, pz], [r * 0.82, 0.24 * r, r * 0.68], [0, yaw + i, 0])
      sprig(m, site, px + 0.18, pz + 0.12, rng, 0.94)
    }
    if (side < 0 || (kind === 'craft' && !snow)) continue
    if (snow) {
      const [lx, ly, lz] = stationTrailLantern(m, glass, x, y, z, (rng() - 0.5) * 0.04)
      bits.push(lx, ly, lz)
    } else if (place === 'island') {
      m.rod(0x8f6647, [x, y - 0.12, z], [x + 0.048, y + 0.8, z], 0.044, 0.036, 10)
      for (let r = 0; r < 3; r++) m.tube(0xd8b470, [x + 0.045, y + 0.72 + r * 0.018, z], 0.043, 0.043, 0.015, 10)
      m.bead(0xef782e, [x + 0.042, y + 0.61, z], [0.112, 0.138, 0.112], undefined, 1, 0.14)
      m.tube(0xfff1cc, [x + 0.042, y + 0.61, z], 0.114, 0.114, 0.048, 16)
      m.tube(brass, [x + 0.042, y + 0.745, z], 0.022, 0.034, 0.022, 12)
    } else if (place === 'courtyard') {
      // Flat mossy garden river stones stacked neatly at the verge.
      for (const [h, w, col] of [
        [0.11, 0.27, 0x707362],
        [0.29, 0.185, 0x78806b],
        [0.415, 0.112, 0x646656],
      ]) {
        m.lump(col, [x, y + h, z], [w, 0.48 * w, 0.86 * w], [0.04, h * 4.5, 0.06], 2)
        m.bead(0x6b7d39, [x + w * 0.2, y + h + 0.44 * w, z], [w * 0.42, 0.02, w * 0.34], [0, h * 3, 0], 0, 0.1)
      }
    } else {
      for (let j = 0; j < 4; j++) sprig(m, site, x + (rng() - 0.5) * 1.4, z + (rng() - 0.5) * 0.9, rng, 1.24)
    }
  }
  m.mount(scene, false).name = 'trail-' + kind
  if (bits.length) {
    glass.build(scene, false, new T.MeshBasicMaterial({ vertexColors: true }))
    scene.add(haloDots(bits, 1.32, 0xffaa47))
  }
}

// Untended pockets beyond the last path. Reuse the biome's own FoliageCell
// (spruce needle sprays, curved bamboo culms, leafy shrubs) so outskirts blend
// seamlessly with the hero groves while staying spatially culled per pocket.
export function* margins(scene: T.Scene, site: Site, clock: { value: number }): Generator<void, Tick> {
  const { place, ground } = site
  const winter = place === 'station',
    tea = place === 'courtyard',
    sea = place === 'island'
  const rng = random(8537)
  const paths = Object.values(routes[place])
  const centers: T.Vector3[] = []

  const atlasKind: BiomeAtlasKind = winter ? 'winter' : tea ? 'autumn' : 'temperate'
  const canopyMat = yield* createBiomeCanopyMaterial(clock, atlasKind)
  const barkMat = createBarkMaterial()
  const shrubCols = sea
    ? [0x3b7854, 0x4b874e, 0x6c9646]
    : tea
      ? [0x5d7e39, 0x768b3e, 0xa8552d]
      : [0x4c8244, 0x649748, 0x7ea84c]
  const bamCols = [0x4c7c3d, 0x5c8e45, 0x3f6e37]

  // Batch outskirts into 4 spatial quadrants so turning away culls 75% of the
  // perimeter without adding 30+ tiny draw calls per scene.
  const quadrants = new Map<number, { cell: FoliageCell; accents: CraftModel }>()
  const quadrant = (x: number, z: number) => {
    const key = (x >= 0 ? 1 : 0) + (z >= 0 ? 2 : 0)
    let entry = quadrants.get(key)
    if (!entry) {
      entry = { cell: new FoliageCell(500 + key * 29), accents: makeVergeModel() }
      quadrants.set(key, entry)
    }
    return entry
  }

  for (const [cx, cz] of outskirts[place]) {
    if ((sea && ground(cx, cz) < 0.75) || (place === 'highland' && ground(cx, cz) < 18)) continue
    const { cell, accents } = quadrant(cx, cz)
    centers.push(new T.Vector3(cx, ground(cx, cz), cz))
    const a0 = rng() * Math.PI * 2
    for (let i = 0; i < 6; i++) {
      const a = a0 + i * 2.4,
        r = 0.85 + Math.sqrt(i) * 1.95
      const x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a),
        y = ground(x, z)
      const s = 0.3 + rng() * 0.52
      if (paths.some((path) => path.near(x, z, s + 1.15))) continue

      // Mineral-textured outcrop rock with biome-matched moss or soft snow pillow.
      accents.lump(
        winter ? 0x78818f : tea ? 0x646656 : 0x8c806d,
        [x, y - 0.05, z],
        [s, s * 0.56, 0.82 * s],
        [0.14, a, 0.11],
        2,
      )
      if (winter) {
        snowPillow(accents, [x, y + 0.32 * s, z], [s * 0.84, 0.25 * s, s * 0.72], [0.06, a, 0.08])
      } else if (tea) {
        accents.bead(0x6e803b, [x, y + 0.31 * s, z], [s * 0.74, 0.18 * s, s * 0.64], [0.05, a, 0.08], 0, 0.14)
      }

      if (winter) {
        // Real winter snow-laden spruces & dwarf evergreen juniper shrubs (zero stacked cones!).
        if (i < 3) {
          const sx = x + Math.cos(a + 1.2) * 0.9,
            sz = z + Math.sin(a + 1.2) * 0.9
          buildSpruceTree(cell, sx, ground(sx, sz), sz, 2.05 + rng() * 1.85, rng, true, false)
        } else {
          const bSize = 0.45 + rng() * 0.48
          for (let k = 0; k < 6; k++) {
            const ba = 2.39 * k + i
            const br = bSize * (0.9 - k * 0.08)
            const tip: XYZ = [x + Math.sin(ba) * br, y + (0.24 + k * 0.09) * bSize, z + Math.cos(ba) * br]
            cell.snowPineSpray(0x2f5349, [x, y + bSize * 0.2, z], tip, bSize * 0.3, false)
          }
        }
      } else if (tea) {
        // Graceful tapering bamboo culms with raised internodes & alpha-atlas bamboo foliage.
        const stalks = i < 3 ? 3 : 2
        for (let st = 0; st < stalks; st++) {
          const bx = x + (rng() - 0.5) * 1.2,
            bz = z + (rng() - 0.5) * 1.2
          const by = ground(bx, bz)
          const h = 3.2 + rng() * 2.4
          const leanX = (rng() - 0.5) * 0.48,
            leanZ = (rng() - 0.5) * 0.48
          const col = bamCols[(i + st) % bamCols.length]
          cell.rod(col, [bx, by - 0.1, bz], [bx + leanX, by + h, bz + leanZ], 0.045, 0.026, 6)
          for (let j = 1; j <= 4; j++) {
            const t = j * 0.2
            const r = 0.049 - 0.018 * t
            cell.tube(0x839950, [bx + leanX * t, by + h * t, bz + leanZ * t], r, r + 0.002, 0.026, 7)
          }
          for (let k = 0; k < 2; k++) {
            const t = 0.68 + k * 0.22
            const tip: XYZ = [bx + leanX * t + (rng() - 0.5) * 0.36, by + h * t, bz + leanZ * t + (rng() - 0.5) * 0.36]
            cell.bamboo(tip, rng() * 6.28)
          }
        }
      } else {
        // Lush coastal / alpine foliage shrubs matching the hero groves.
        const col = shrubCols[i % shrubCols.length]
        cell.shrub(col, [x, y, z], 0.42 + rng() * 0.42, a, false)
      }

      // Sparse handcrafted accents (winterberry twigs or cupped wildflowers).
      if (winter && i % 2 !== 0) continue
      const accentCount = winter ? 2 : 2
      for (let j = 0; j < accentCount; j++) {
        const u = x + Math.cos(a + j * 2.4) * (0.56 + 0.32 * j),
          v = z + Math.sin(a + j * 2.4) * (0.56 + 0.32 * j)
        sprig(accents, site, u, v, rng, 1.08)
      }
    }
    yield
  }
  for (const { cell, accents } of quadrants.values()) {
    cell.finish(scene, barkMat, canopyMat, false)
    accents.mount(scene, false).name = 'wild-verge'
    yield
  }

  // GPU-animated floating meadow lights / winter sparkles (zero CPU buffer uploads per frame).
  const count = centers.length * 14
  const anchorPos = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 3)
  let ptr = 0
  for (const center of centers) {
    for (let i = 0; i < 14; i++) {
      const a0 = i * 2.4
      const r0 = 1.34 + i * 0.28
      const px = center.x + Math.cos(a0) * r0
      const pz = center.z + Math.sin(a0) * r0
      anchorPos[ptr * 3] = center.x
      anchorPos[ptr * 3 + 1] = ground(px, pz)
      anchorPos[ptr * 3 + 2] = center.z
      seeds[ptr * 3] = i
      seeds[ptr * 3 + 1] = r0
      seeds[ptr * 3 + 2] = a0
      ptr++
    }
  }
  const dotGeo = new T.BufferGeometry()
  dotGeo.setAttribute('position', new T.BufferAttribute(anchorPos, 3))
  dotGeo.setAttribute('seed', new T.BufferAttribute(seeds, 3))
  const uniforms = {
    time: clock,
    night: { value: 0 },
    eye: { value: new T.Vector3() },
    tint: { value: new T.Color(winter ? 0xccf5ff : 0xffdb6d) },
    map: { value: softDisc },
  }
  const dots = new T.Points(
    dotGeo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        uniform float time;
        uniform vec3 eye;
        attribute vec3 seed;
        varying float vFade;
        void main() {
          float idx = seed.x;
          float a = seed.z + time * .31;
          float r = seed.y + .49 * sin(time * .7 + idx);
          vec3 p = vec3(
            position.x + cos(a) * r,
            position.y + .91 + .46 * cos(time * 1.27 + 3. * idx),
            position.z + sin(a) * r
          );
          float dist = length(eye - position);
          vFade = 1. - smoothstep(32., 45., dist);
          vec4 mv = viewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(projectionMatrix[1][1] * ${winter ? '68.' : '82.'} / max(.6, -mv.z), 2., 22.) * step(.001, vFade);
        }
      `,
      fragmentShader: `
        uniform sampler2D map;
        uniform vec3 tint;
        uniform float night;
        varying float vFade;
        void main() {
          float a = texture2D(map, gl_PointCoord).a * vFade * (.23 + .76 * smoothstep(.14, .91, night));
          if (a < .004) discard;
          gl_FragColor = vec4(tint, a);
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  dots.name = 'meadow-lights'
  dots.frustumCulled = false
  scene.add(dots)
  return (_dt, _t, night, eye) => {
    uniforms.night.value = night
    uniforms.eye.value.copy(eye)
  }
}
