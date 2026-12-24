import * as T from 'three'
import { cushion, postFoot, pottery } from '../../core/details'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { bark, brass, iron, Model, oak, pine, type Point } from '../../core/model'
import { printedSheet } from '../../core/printedSheet'
import { book, flower, leaf } from '../../core/props'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { steam } from '../../core/steam'
import { CraftModel } from '../../core/surface'
import { hammockWalk } from '../walks'
import type { Obstacle } from './landmarks'
import { ground } from './terrain'

const cx = 2.6,
  cz = 20.6
const hammockYaw = 0.48
const span = 1.66
const cream = 0xf5ead0,
  teal = 0x2b6a70,
  coral = 0xc55238,
  ochre = 0xd69b49,
  straw = 0xe3c283,
  cord = 0xd4b279,
  cordDark = 0xb5915b

const postA = offsetPoint([cx, 0, cz], hammockYaw, -span, 0)
const postB = offsetPoint([cx, 0, cz], hammockYaw, span, 0)
const groundA = ground(postA[0], postA[2])
const groundB = ground(postB[0], postB[2])
const hookY = Math.max(groundA, groundB) + 1.56
const centerBase: Point = [cx, Math.min(groundA, groundB), cz]

export const hammockPoint: Point = [cx, hookY - 0.56, cz]

const swayLines = [
  '海风拂过吊床，视野轻轻荡开',
  '绳结微响，慢悠悠晃了一小会儿',
  '云影从海面飘过来，不必着急起身',
]

function weaveCanvas(c: CanvasRenderingContext2D) {
  // Warm unbleached cotton warp with finely loomed nautical stripes & stitched hems.
  c.fillStyle = '#f5e8cc'
  c.fillRect(0, 0, 512, 512)

  const bands: [number, number, string][] = [
    [14, 16, '#c55238'],
    [36, 26, '#265d63'],
    [68, 6, '#d69b49'],
    [106, 32, '#34787e'],
    [144, 6, '#c55238'],
    [156, 8, '#265d63'],
    [226, 12, '#d69b49'],
    [242, 28, '#23565d'],
    [274, 12, '#d69b49'],
    [348, 8, '#265d63'],
    [362, 6, '#c55238'],
    [374, 32, '#34787e'],
    [438, 6, '#d69b49'],
    [450, 26, '#265d63'],
    [482, 16, '#c55238'],
  ]
  for (const [y, h, color] of bands) {
    c.fillStyle = color
    c.fillRect(0, y, 512, h)
  }

  // Fine herringbone / twill linen weave texture across warp & weft.
  for (let x = 0; x < 512; x += 4) {
    c.fillStyle = x % 8 === 0 ? 'rgba(255,248,232,0.22)' : 'rgba(46,35,24,0.07)'
    c.fillRect(x, 0, 2, 512)
  }
  for (let y = 0; y < 512; y += 4) {
    c.fillStyle = y % 8 === 0 ? 'rgba(42,30,18,0.1)' : 'rgba(255,250,238,0.12)'
    c.fillRect(0, y, 512, 1.4)
  }

  // Reinforced stitched hems along both spreader-bar ends & outer selvages.
  c.fillStyle = 'rgba(72,49,31,0.22)'
  c.fillRect(0, 0, 18, 512)
  c.fillRect(494, 0, 18, 512)
  c.strokeStyle = '#efe0bc'
  c.lineWidth = 2
  c.setLineDash([7, 5])
  for (const x of [16, 496]) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, 512)
    c.stroke()
  }
  for (const y of [10, 502]) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(512, y)
    c.stroke()
  }
  c.setLineDash([])
}

function buildClothMesh() {
  const cols = 44,
    rows = 22
  const pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  const halfLen = 1.07,
    halfWid = 0.46
  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    const zNorm = v * 2 - 1
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const xNorm = u * 2 - 1
      const x = xNorm * halfLen
      const sag = 1 - xNorm * xNorm
      const cup = 1 - zNorm * zNorm
      // Subtle woven ripples along the hung fabric + rolled outer edge lip.
      const ripple = 0.008 * Math.sin(xNorm * 14 + zNorm * 2.5) * sag
      const lip = 0.026 * Math.pow(Math.abs(zNorm), 4) * (0.45 + 0.55 * sag)
      const y = -0.345 - 0.35 * sag - 0.09 * sag * cup + lip + ripple
      const z = zNorm * halfWid * (0.93 + 0.13 * sag)
      pos.push(x, y, z)
      uv.push(u, v)

      // Bake gentle cloth ambient occlusion under the pillow, folds & spreader hems.
      const pillowDist = Math.hypot((x - 0.56) / 0.28, z / 0.22)
      const pillowShade = 0.62 + 0.38 * smooth(0.55, 1.35, pillowDist)
      const throwDist = Math.hypot((x + 0.42) / 0.34, (z - 0.24) / 0.28)
      const throwShade = 0.72 + 0.28 * smooth(0.5, 1.35, throwDist)
      const foldShade = 0.88 + 0.12 * Math.abs(zNorm) - 0.08 * sag * cup + 0.04 * Math.sin(xNorm * 18)
      const shade = pillowShade * throwShade * foldShade
      rgb.push(shade, shade, shade)

      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i
        const b = a + cols + 1
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const map = printedSheet(512, 512, weaveCanvas)
  const mat = new T.MeshLambertMaterial({ map, vertexColors: true, color: 0xffffff, side: T.DoubleSide })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'hammock-canvas'
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function buildPost(m: CraftModel, shade: ContactShadows, side: -1 | 1, localGroundY: number, rnd: () => number) {
  const x = side * span
  const footY = localGroundY - hookY
  const wp = offsetPoint([cx, 0, cz], hammockYaw, x, 0)

  // Stepped dry-stone collar plinth + forged iron post shoe.
  m.lathe(
    0x887f74,
    [x, footY - 0.16, 0],
    [
      [0.27, 0],
      [0.25, 0.15],
      [0.21, 0.24],
      [0.16, 0.28],
      [0, 0.28],
    ],
    12,
  )
  postFoot(m, [x, footY + 0.1, 0], 0.155)

  // Heavy turned harbor-bollard oak timber post with grooved neck & mushroom finial.
  m.rod(oak, [x, footY + 0.08, 0], [x, 0.13, 0], 0.086, 0.078, 18)
  m.lathe(
    bark,
    [x, 0.12, 0],
    [
      [0.078, 0],
      [0.088, 0.02],
      [0.072, 0.055],
      [0.098, 0.095],
      [0.102, 0.135],
      [0.082, 0.165],
      [0.036, 0.185],
      [0, 0.19],
    ],
    22,
  )
  m.tube(brass, [x, 0.145, 0], 0.084, 0.084, 0.018, 22)
  m.lump(brass, [x, 0.315, 0], [0.028, 0.032, 0.028], undefined, 2)

  // Grounded angled rear tension strut with iron collar & brass bolt + granite anchor stone.
  const strutW = offsetPoint([cx, 0, cz], hammockYaw, x + side * 0.56, 0)
  const strutY = ground(strutW[0], strutW[2]) - hookY
  m.rod(bark, [x + side * 0.56, strutY - 0.12, 0], [x, -0.46, 0], 0.052, 0.048, 12)
  m.box(iron, [x + side * 0.05, -0.46, 0], [0.14, 0.09, 0.12])
  m.rod(brass, [x + side * 0.07, -0.46, -0.07], [x + side * 0.07, -0.46, 0.07], 0.012)
  m.stone(0x7d756b, [x + side * 0.56, strutY + 0.04, 0], [0.22, 0.11, 0.19], side * 1.1)

  // Genuine 5-turn helical hemp rope lashing spiraling smoothly around the post + knotted tail.
  const spiral: Point[] = []
  for (let i = 0; i <= 50; i++) {
    const t = i / 50
    const a = t * Math.PI * 10
    const r = 0.091
    spiral.push([x + Math.cos(a) * r, -0.075 + t * 0.125, Math.sin(a) * r])
  }
  m.curve(cord, spiral, 0.0125, 64)
  m.curve(
    cordDark,
    [
      [x + side * 0.09, -0.06, 0.03],
      [x + side * 0.11, -0.17, 0.05],
      [x + side * 0.09, -0.29, 0.02],
    ],
    0.011,
    10,
  )

  // Forged iron hook plate & heavy brass shackle ring on the inward face.
  m.box(iron, [x - side * 0.076, -0.01, 0], [0.036, 0.13, 0.078])
  m.rod(iron, [x - side * 0.08, -0.01, 0], [x - side * 0.13, -0.015, 0], 0.015)
  m.tube(brass, [x - side * 0.145, -0.022, 0], 0.044, 0.044, 0.016, 18, [0, 0, Math.PI * 0.5])
  m.rod(brass, [x - side * 0.145, 0.016, -0.026], [x - side * 0.145, 0.016, 0.026], 0.01)

  // Small coastal flowers, grass blades & flat sea pebbles grounding each post.
  for (let i = 0; i < 10; i++) {
    const a = i * 0.64 + side * 0.4 + rnd() * 0.25
    const r = 0.28 + rnd() * 0.22
    const px = x + Math.cos(a) * r
    const pz = Math.sin(a) * r
    const pWorld = offsetPoint([cx, 0, cz], hammockYaw, px, pz)
    const py = ground(pWorld[0], pWorld[2]) - hookY
    leaf(m, i % 3 === 0 ? 0x8ea94b : 0x568241, [px, py + 0.01, pz], a, 0.16 + rnd() * 0.12, 0.14 + rnd() * 0.12, 0.032)
    if (i % 3 === 0) flower(m, [px + Math.cos(a) * 0.09, py + 0.17, pz + Math.sin(a) * 0.09], 0.036, i % 2 ? 0xfff7dc : 0xffd058, a)
  }

  // Coiled nautical mooring rope resting on the grass beside the head (+1) post.
  if (side === 1) {
    const coilPts: Point[] = []
    for (let i = 0; i <= 42; i++) {
      const t = i / 42
      const a = t * Math.PI * 6.5
      const r = 0.075 + t * 0.17
      coilPts.push([x - 0.16 + Math.cos(a) * r, footY + 0.035 + 0.014 * Math.sin(t * Math.PI), 0.34 + Math.sin(a) * r])
    }
    m.curve(cord, coilPts, 0.017, 56)
  }

  shade.foot([wp[0], ground(wp[0], wp[2]), wp[2]], 0.29, 0.27, 0.3, 0.56, 0, true, ground)
  shade.foot([strutW[0], ground(strutW[0], strutW[2]), strutW[2]], 0.2, 0.18, 0.2, 0.48, 0, true, ground)
}

function buildDriftwoodStump(m: CraftModel) {
  // Organically flared weathered coastal stump with bark furrows & growth-ring top surface.
  const rows = 14,
    cols = 36,
    topH = 0.515
  const rind = new T.Color(0x6e4a37)
  const rim = (u: number, v: number): Point => {
    const a = u * Math.PI * 2
    const flare = Math.pow(1 - v, 2.3) * 0.115 * (0.7 + 0.45 * Math.cos(a * 5 + 0.8) + 0.25 * Math.sin(a * 3 - 0.4))
    const furrow = 0.012 * Math.sin(a * 17 + v * 3.1) + 0.007 * Math.cos(a * 29 - v * 2)
    const r = 0.315 + flare + furrow - 0.016 * v
    return [Math.sin(a) * r, -0.14 + v * (topH + 0.14), Math.cos(a) * r]
  }
  m.patch(
    cols,
    rows,
    (u, v) => {
      const a = u * Math.PI * 2
      const tone = 0.78 + 0.2 * Math.sin(a * 17 + v * 2.5) + 0.12 * Math.cos(a * 9 - v * 4)
      return [rim(u, v), rind.clone().multiplyScalar(tone * (0.86 + 0.14 * v))]
    },
    true,
    bark,
  )
  // Planed honey-wood cut face with concentric annual growth rings & subtle seasoning check.
  m.patch(
    cols,
    10,
    (u, v) => {
      const a = u * Math.PI * 2
      const outer = rim(u, 1)
      const r = 1 - v
      const ring = 0.91 + 0.08 * Math.sin(r * 34 + Math.sin(a * 4) * 0.65)
      const col = r > 0.91 ? rind : new T.Color(0xdca86e).lerp(new T.Color(0xb87e49), 0.35 * r).multiplyScalar(ring)
      return [[outer[0] * r, topH + 0.004 * (1 - r * r), outer[2] * r], col]
    },
    true,
    pine,
  )
  // Fine radial seasoning crack across the cut top.
  m.face(bark, [0, topH + 0.005, 0], [0.27, topH + 0.002, 0.09], [0.265, topH + 0.002, 0.105])
}

function buildSunhat(m: CraftModel, at: Point) {
  // Woven coastal straw sunhat with gently undulating wide brim & silk coral ribbon bow.
  m.at(at, 0.32, () => {
    const strawA = new T.Color(0xe6c788)
    const strawB = new T.Color(0xcba35e)
    // Undulating brim surface (top & underside so rim reads solid from every angle).
    m.patch(
      40,
      10,
      (u, v) => {
        const a = -u * Math.PI * 2
        const r = 0.118 + v * 0.135
        const wave = 0.015 * v * v * (Math.sin(a * 2 + 0.4) + 0.45 * Math.cos(a * 3 - 0.8))
        const droop = -0.022 * v * v
        const weave = 0.5 + 0.5 * Math.sin(v * 38) * Math.cos(a * 24)
        return [[Math.sin(a) * r, 0.032 + droop + wave, Math.cos(a) * r], strawA.clone().lerp(strawB, 0.32 * weave + 0.18 * v)]
      },
      true,
      straw,
    )
    // Domed crown with woven straw texture (outward-facing normal).
    m.patch(
      36,
      12,
      (u, v) => {
        const a = u * Math.PI * 2
        const r = v < 0.72 ? 0.122 - v * 0.02 : (0.107 * (1 - v)) / 0.28
        const h = v < 0.72 ? 0.028 + v * 0.145 : 0.132 + 0.014 * Math.sin(((v - 0.72) / 0.28) * Math.PI * 0.5)
        const weave = 0.5 + 0.5 * Math.sin(v * 32)
        return [[Math.sin(a) * r, h, Math.cos(a) * r], strawA.clone().lerp(strawB, 0.25 * weave)]
      },
      true,
      straw,
    )
    // Coral silk hatband + tied bow loops & trailing ribbon tails.
    m.tube(coral, [0, 0.055, 0], 0.123, 0.126, 0.032, 32)
    m.lump(coral, [0.124, 0.055, 0.015], [0.018, 0.016, 0.022], undefined, 1)
    for (const s of [-1, 1]) {
      m.curve(
        coral,
        [
          [0.124, 0.058, 0.015],
          [0.145, 0.072, 0.015 + s * 0.048],
          [0.138, 0.044, 0.015 + s * 0.042],
          [0.124, 0.052, 0.015],
        ],
        0.0085,
        12,
      )
      m.curve(
        coral,
        [
          [0.126, 0.05, 0.015],
          [0.175, 0.03, 0.015 + s * 0.032],
          [0.23, 0.016, 0.015 + s * 0.068],
        ],
        0.0065,
        10,
      )
    }
  })
}

function buildSeashell(m: CraftModel, at: Point) {
  // Small ribbed sea conch shell resting beside the book.
  m.at(at, -0.8, () => {
    m.patch(
      24,
      10,
      (u, v) => {
        const turns = u * Math.PI * 4.5
        const rBase = 0.008 + 0.042 * u * u
        const tubeA = v * Math.PI * 2
        const rib = 1 + 0.09 * Math.sin(turns * 6)
        const rad = rBase * (1 + 0.55 * Math.cos(tubeA)) * rib
        const x = (u - 0.5) * 0.095
        const y = 0.026 + Math.sin(tubeA) * rBase * 0.62
        const z = Math.sin(turns) * rad * 0.5 + Math.cos(tubeA) * rBase * 0.55
        const col = new T.Color(0xf6e6ce).lerp(new T.Color(0xdba084), 0.35 * Math.sin(turns * 3) + 0.35 * (1 - u))
        return [[x, y, z], col]
      },
      false,
    )
  })
}

function buildMaritimeLantern(m: CraftModel, glow: Model, halos: number[], worldBase: Point, yaw: number) {
  m.at(worldBase, yaw, () => {
    // Turned brass pedestal + hexagonal iron mullion cage + vented dome cap + carrying bail.
    m.lathe(
      brass,
      [0, 0, 0],
      [
        [0.082, 0],
        [0.086, 0.014],
        [0.072, 0.028],
        [0.068, 0.044],
        [0.076, 0.052],
        [0.064, 0.058],
      ],
      20,
    )
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      m.rod(iron, [Math.cos(a) * 0.062, 0.052, Math.sin(a) * 0.062], [Math.cos(a) * 0.066, 0.218, Math.sin(a) * 0.066], 0.0055)
    }
    m.lathe(
      iron,
      [0, 0.215, 0],
      [
        [0.088, 0],
        [0.082, 0.016],
        [0.055, 0.044],
        [0.036, 0.07],
        [0.042, 0.082],
        [0.022, 0.094],
        [0, 0.096],
      ],
      18,
    )
    m.tube(brass, [0, 0.222, 0], 0.087, 0.087, 0.009, 18)
    m.curve(
      brass,
      [
        [-0.078, 0.222, 0],
        [-0.084, 0.315, 0],
        [0, 0.352, 0],
        [0.084, 0.315, 0],
        [0.078, 0.222, 0],
      ],
      0.006,
      14,
    )
  })
  const bulbPt: Point = [worldBase[0], worldBase[1] + 0.135, worldBase[2]]
  glow.tube(0xffd785, bulbPt, 0.044, 0.04, 0.135, 16)
  halos.push(...bulbPt)
}

export function buildHammock(scene: T.Scene, blocks: Obstacle[], interactions: InteractionList) {
  const m = new CraftModel({
    woods: new Set([oak, pine, bark, 0x9c724b, 0x7b5539]),
    stones: new Set([0x887f74, 0x7d756b, 0x766c63]),
    weaves: new Set([cream, teal, coral, ochre, straw, cord, cordDark]),
    glaze: new Set([0x4d8a86]),
  })
  const shade = new ContactShadows()
  const glow = new Model(true)
  const halos: number[] = []
  const rnd = random(247)

  // Three nautical rope-bollard lanterns softly marking the grassy south cove slope at dusk.
  for (const [d, side] of [
    [3.8, 1.15],
    [9.4, -1.12],
    [13.8, 1.08],
  ]) {
    const { x, z } = hammockWalk.at(d, side)
    const y = ground(x, z)
    m.at([x, y, z], d, () => {
      m.lathe(
        0x887f74,
        [0, -0.1, 0],
        [
          [0.19, 0],
          [0.17, 0.11],
          [0.13, 0.15],
        ],
        10,
      )
      m.tube(oak, [0, 0.44, 0], 0.084, 0.098, 0.78, 14)
      m.tube(brass, [0, 0.81, 0], 0.09, 0.09, 0.016, 16)
      const wrap: Point[] = []
      for (let i = 0; i <= 32; i++) {
        const t = i / 32
        const a = t * Math.PI * 8
        wrap.push([Math.cos(a) * 0.098, 0.42 + t * 0.12, Math.sin(a) * 0.098])
      }
      m.curve(cord, wrap, 0.011, 40)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        leaf(m, i % 2 ? 0x6f9242 : 0x4f783b, [Math.cos(a) * 0.19, 0.02, Math.sin(a) * 0.19], a, 0.13, 0.11, 0.026)
      }
    })
    buildMaritimeLantern(m, glow, halos, [x, y + 0.82, z], d)
    shade.foot([x, y, z], 0.2, 0.2, 0.24, 0.5, 0, true, ground)
    blocks.push([x, z, 0.32])
  }

  // Harbor-bollard hammock frame grounded accurately on both ends of the slope.
  m.at([cx, hookY, cz], hammockYaw, () => {
    buildPost(m, shade, -1, groundA, rnd)
    buildPost(m, shade, 1, groundB, rnd)
  })
  blocks.push([postA[0], postA[2], 0.58], [postB[0], postB[2], 0.58])

  // Sculpted coastal driftwood stump side table with sunhat, book, pebble, conch, steaming mug & brass lantern.
  const tbl = offsetPoint([cx, 0, cz], hammockYaw, 0.78, -1.18)
  const tblY = ground(tbl[0], tbl[2])
  const tblYaw = hammockYaw - 0.22
  const mugWorld = offsetPoint([tbl[0], tblY + 0.66, tbl[2]], tblYaw, -0.15, 0.05)
  const lanternWorld = offsetPoint([tbl[0], tblY + 0.518, tbl[2]], tblYaw, -0.11, -0.15)
  m.at([tbl[0], tblY, tbl[2]], tblYaw, () => {
    buildDriftwoodStump(m)
    book(m, [0.06, 0.518, -0.05], 0.35, teal, 0.28, 0.21, 0.048)
    // Flat sea-smoothed pebble paperweight resting on the book + spiral conch shell.
    m.lump(0x8c877c, [0.1, 0.578, -0.02], [0.044, 0.017, 0.036], [0, 0.6, 0], 2, 0.07)
    buildSeashell(m, [-0.02, 0.518, 0.17])
    pottery(m, [-0.15, 0.518, 0.05], 0x4d8a86, 0x7c482a, true)
    buildSunhat(m, [0.12, 0.518, 0.16])
    for (let i = 0; i < 9; i++) {
      const a = i * 0.71 + 0.2
      const r = 0.36 + (i % 3) * 0.06
      leaf(m, i % 2 ? 0x5c8440 : 0x89a248, [Math.cos(a) * r, 0.02, Math.sin(a) * r], a, 0.15, 0.14, 0.03)
    }
  })
  buildMaritimeLantern(m, glow, halos, lanternWorld, tblYaw + 0.5)
  shade.foot([tbl[0], tblY, tbl[2]], 0.4, 0.4, 0.28, 0.58, 0, true, ground)
  blocks.push([tbl[0], tbl[2], 0.5])

  const frameMesh = m.mount(scene)
  frameMesh.name = 'coastal-hammock-frame'
  shade.add(centerBase, 1.58, 0.62, 0.34, hammockYaw, false, ground)
  shade.mount(scene, 'hammock-shadows')

  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  glow.build(scene, false, glowMat)
  const haloMesh = haloDots(halos, 1.9, 0xffb156)
  const lampLight = new T.PointLight(0xffb460, 1.2, 7.8, 1.6)
  lampLight.position.set(lanternWorld[0], lanternWorld[1] + 0.2, lanternWorld[2])
  scene.add(haloMesh, lampLight)

  // Dynamic swinging hammock cradle pivoted directly along the line between the two brass shackles.
  const cradle = new T.Group()
  cradle.name = 'coastal-hammock'
  cradle.position.set(cx, hookY, cz)
  cradle.rotation.y = hammockYaw
  cradle.add(buildClothMesh())

  const rig = new CraftModel({
    woods: new Set([oak, pine, bark]),
    weaves: new Set([cream, teal, coral, ochre, cord, cordDark]),
  })

  for (const s of [-1, 1]) {
    const ringX = s * (span - 0.145)
    const barX = s * 1.07
    // Tapered carved oak spreader bar with brass end ferrules and 9 drilled brass eyelets.
    rig.rod(oak, [barX, -0.345, -0.46], [barX, -0.345, 0.46], 0.024, 0.024, 14)
    rig.rod(pine, [barX, -0.345, -0.4], [barX, -0.345, 0.4], 0.027, 0.027, 14)
    for (const endZ of [-0.47, 0.47]) {
      rig.tube(brass, [barX, -0.345, endZ], 0.026, 0.026, 0.028, 14, [Math.PI * 0.5, 0, 0])
      rig.lump(brass, [barX, -0.345, endZ + Math.sign(endZ) * 0.018], [0.025, 0.025, 0.025], undefined, 2)
    }

    // Authentic 2-tier macrame diamond clew-line webbing from shackle ring to spreader bar!
    const midX = ringX + (barX - ringX) * 0.56
    const midY = -0.18
    const nCords = 9
    for (let k = 0; k < nCords; k++) {
      const z = -0.4 + (k / (nCords - 1)) * 0.8
      rig.tube(brass, [barX, -0.345, z], 0.013, 0.013, 0.056, 10, [0, 0, Math.PI * 0.5])
      // Direct fan cord + criss-cross diamond web between mid-tier knot beads.
      const midZ = z * 0.64
      rig.rod(cord, [ringX, -0.022, 0], [midX, midY, midZ], 0.0068, 0.0068, 6)
      rig.rod(cord, [midX, midY, midZ], [barX, -0.345, z], 0.0068, 0.0068, 6)
      rig.lump(cordDark, [midX, midY, midZ], [0.013, 0.013, 0.013], undefined, 1)
      if (k < nCords - 1) {
        const nextZ = -0.4 + ((k + 1) / (nCords - 1)) * 0.8
        const nextMidZ = nextZ * 0.64
        rig.rod(cordDark, [midX, midY, midZ], [barX, -0.345, nextZ], 0.0046, 0.0046, 5)
        rig.rod(cordDark, [midX, midY, nextMidZ], [barX, -0.345, z], 0.0046, 0.0046, 5)
      }
    }

    // Rolled cream cotton piping trim + 12 knotted macrame fringe tassels along each long border!
    const hemPts: Point[] = []
    for (let i = -12; i <= 12; i++) {
      const x = (i / 12) * 1.07
      const xNorm = x / 1.07
      const sag = 1 - xNorm * xNorm
      const y = -0.345 - 0.35 * sag + 0.026 * (0.45 + 0.55 * sag)
      const z = s * 0.46 * (0.93 + 0.13 * sag)
      hemPts.push([x, y, z])
      if (Math.abs(i) <= 10 && i % 2 === 0) {
        rig.lump(cordDark, [x, y - 0.022, z + s * 0.008], [0.013, 0.015, 0.013], undefined, 1)
        for (const dt of [-0.014, 0.014]) {
          rig.rod(cream, [x + dt * 0.4, y - 0.026, z + s * 0.008], [x + dt, y - 0.135, z + s * 0.024], 0.0065, 0.0045, 5)
        }
      }
    }
    rig.curve(cream, hemPts, 0.011, 28)
  }

  // Piped coastal bolster pillow at the head (+X) end.
  cushion(rig, [0.56, -0.525, 0], 0.07, [0.48, 0.155, 0.37], coral, cream)

  // Softly folded sea-teal & cream linen throw blanket casually draped over the foot-side border.
  rig.patch(
    18,
    14,
    (u, v) => {
      const x = -0.12 - u * 0.58
      const xNorm = x / 1.07
      const sag = 1 - xNorm * xNorm
      const over = smooth(0.56, 1.0, v)
      const zIn = -0.06 + v * 0.56 * (0.94 + 0.12 * sag)
      const z = zIn + over * 0.07
      const bedY = -0.34 - 0.35 * sag - 0.08 * sag * (1 - Math.min(1, z / 0.46) ** 2)
      const y = bedY + 0.036 * (1 - over) - over * 0.26 + 0.012 * Math.sin(u * 14 + v * 4)
      const stripe = (Math.floor(u * 9) + Math.floor(v * 7)) % 3 === 0 ? ochre : Math.floor(u * 9) % 2 === 0 ? teal : cream
      const shade = 0.86 + 0.14 * Math.cos(u * 11) - 0.12 * over
      return [[x, y, z], new T.Color(stripe).multiplyScalar(shade)]
    },
    false,
    teal,
  )

  rig.mount(cradle)
  scene.add(cradle)

  const mugSteam = steam(scene, [mugWorld], 0.24)

  // Smooth damped pendulum state shared between the 3D hammock mesh and the resting eye!
  let angle = 0
  let vel = 0
  let occupied = false
  let swayLine = 0

  const swingRadius = 0.62
  const headX = 0.52
  const cosY = Math.cos(hammockYaw),
    sinY = Math.sin(hammockYaw)

  function stepPendulum(dt: number, time: number) {
    const breeze = (occupied ? 0.045 : 0.035) * Math.sin(time * 0.85) + 0.018 * Math.cos(time * 1.43)
    const acc = -3.4 * (angle - breeze) - (occupied ? 0.42 : 0.9) * vel
    vel += acc * dt
    angle = T.MathUtils.clamp(angle + vel * dt, -0.28, 0.28)
    cradle.rotation.x = angle
  }

  function eyeAtAngle(a: number, out: T.Vector3) {
    const ly = -swingRadius * Math.cos(a) + 0.36
    const lz = -swingRadius * Math.sin(a)
    out.set(cx + headX * cosY + lz * sinY, hookY + ly, cz - headX * sinY + lz * cosY)
  }

  const restYaw = Math.atan2(cosY, -sinY)
  const initialEye = new T.Vector3()
  eyeAtAngle(0, initialEye)

  interactions.add({
    point: new T.Vector3(...hammockPoint),
    range: 3.3,
    radius: 0.92,
    label: () => '躺进树荫吊床',
    use: () => {
      occupied = true
      vel = 0.24
      eyeAtAngle(angle, initialEye)
      return {
        kind: 'sit',
        eye: initialEye.clone(),
        yaw: restYaw,
        pitch: 0.11,
        rest: {
          exitLabel: '从吊床起身',
          posture: 'reclining',
          extra: {
            label: '轻轻晃一下',
            use: () => {
              vel += vel >= 0 ? 0.32 : -0.32
              return {
                kind: 'toast',
                text: swayLines[swayLine++ % swayLines.length],
                sound: { kind: 'rustle' },
              }
            },
          },
          advance(dt, clock, eye) {
            stepPendulum(dt, clock)
            eyeAtAngle(angle, eye)
            return 0
          },
          leave() {
            occupied = false
          },
        },
      }
    },
  })

  return (dt: number, time: number, night: number) => {
    if (!occupied) stepPendulum(dt, time)
    mugSteam(time)
    haloMesh.material.opacity = 0.14 + 0.62 * night
    lampLight.intensity = 0.35 + 2.6 * night
    glowMat.color.setScalar(0.65 + 0.65 * night)
  }
}
