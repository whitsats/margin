import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { postFoot, pottery } from '../../core/details'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { bark, brass, iron, Model, oak, pine, type Point } from '../../core/model'
import { printedSheet } from '../../core/printedSheet'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { random } from '../../core/shapes'
import { steam } from '../../core/steam'
import { CraftModel } from '../../core/surface'
import { eastWalk } from '../walks'
import { ground } from './terrain'

const hutX = 25.4,
  hutZ = -13.2
const hutY = ground(hutX, hutZ)
const hutYaw = -0.35
const hutBase: Point = [hutX, hutY, hutZ]

const brazierLocal: Point = [-0.08, 0.14, 0.34]
const brazierWorld = offsetPoint(hutBase, hutYaw, brazierLocal[0], brazierLocal[2], brazierLocal[1] + 0.65)
export const brazierPoint: Point = brazierWorld

const roastLines = [
  '炭火噼啪亮起，烤红薯的甜香散进雪夜',
  '铜壶里的水微微咕嘟，风雪在檐外慢了下来',
  '炭灰下又泛出橘红，手心很快暖和了',
  '捧着热茶看山谷对面，列车灯光正好穿过雪林',
]

function paintBoard(c: CanvasRenderingContext2D) {
  const w = 512,
    h = 320
  // Warm slate-charcoal chalkboard with fine dusty chalk smudges & pine border.
  c.fillStyle = '#242c32'
  c.fillRect(0, 0, w, h)
  c.fillStyle = 'rgba(230,240,245,0.045)'
  for (let i = 0; i < 45; i++) {
    c.fillRect((i * 53) % w, (i * 29) % h, 90, 22)
  }
  c.strokeStyle = 'rgba(246,232,196,0.72)'
  c.lineWidth = 4
  c.strokeRect(20, 20, w - 40, h - 40)
  c.strokeStyle = 'rgba(246,232,196,0.34)'
  c.lineWidth = 1.5
  c.strokeRect(30, 30, w - 60, h - 60)

  // Hand-drawn chalk lettering.
  c.fillStyle = '#f8ecd0'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '600 54px "Noto Serif SC", "Songti SC", Georgia, serif'
  c.fillText('东坡暖亭', w * 0.5, 96)

  c.strokeStyle = 'rgba(246,204,132,0.68)'
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(118, 144)
  c.lineTo(w - 118, 144)
  c.stroke()

  c.fillStyle = '#f5d494'
  c.font = '500 34px "Noto Serif SC", "Songti SC", Georgia, serif'
  c.fillText('炭炉烤红薯 · 铜壶热茶', w * 0.5, 198)

  c.fillStyle = 'rgba(235,242,248,0.78)'
  c.font = '400 24px "Noto Serif SC", "Songti SC", Georgia, serif'
  c.fillText('雪夜慢行，敬请烤烤手', w * 0.5, 252)
}

/** Split firewood billet with rough bark, flat cream split face & annual growth rings. */
function splitLog(m: CraftModel, seed: number, roll: number) {
  const c = Math.cos(roll),
    s = Math.sin(roll)
  const len = 0.24 + 0.025 * Math.sin(seed * 3.1)
  const pt = (x: number, y: number, z: number): Point => [c * x - s * y, s * x + c * y, z]
  const rim = (u: number, v: number, r = 1): Point => {
    const a = -0.5 + (Math.PI + 1.0) * u
    const rough = 1 + 0.04 * Math.sin(11 * a + seed)
    const x = 0.058 * Math.cos(a) * rough
    const y = 0.056 * Math.sin(a) * rough - 0.012
    return pt(x * r, -0.04 + (y + 0.04) * r, -len + v * len * 2)
  }
  const rind = new T.Color([0x6b4333, 0x7f4f37, 0x563830][seed % 3])
  m.patch(
    14,
    4,
    (u, v) => [rim(u, v), rind.clone().multiplyScalar(0.84 + 0.2 * Math.sin(54 * u + seed + v))],
    false,
    bark,
  )
  m.patch(
    8,
    2,
    (u, v) => {
      const a = rim(1, v),
        b = rim(0, v)
      return [
        [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
        new T.Color(0xd7a068).multiplyScalar(0.92 + 0.08 * Math.sin(24 * u + seed)),
      ]
    },
    false,
    pine,
  )
  for (const side of [0, 1]) {
    m.patch(
      14,
      8,
      (u, v) => {
        const wave = Math.sin(v * 20 + seed)
        const wood = new T.Color(seed % 2 ? 0xf2c88a : 0xe5b87c)
        return [rim(side ? 1 - u : u, side, v), v > 0.9 ? rind : wood.multiplyScalar(0.9 + 0.08 * wave)]
      },
      false,
      pine,
    )
  }
}

/** Sculpted spindle sweet potato with roasted skin blisters; optionally split open showing golden honey flesh. */
function buildSweetPotato(m: CraftModel, at: Point, yaw: number, scale: number, split = false) {
  m.at(at, yaw, () => {
    const skinDark = new T.Color(0x5f2125)
    const skinWarm = new T.Color(0x9a4134)
    const char = new T.Color(0x2a1816)
    const flesh = new T.Color(0xf6b83e)
    const fleshEdge = new T.Color(0xd87822)
    if (!split) {
      m.patch(
        22,
        16,
        (u, v) => {
          const a = -u * Math.PI * 2
          const t = v * 2 - 1 // -1..1 along potato length
          const bulge = Math.sqrt(Math.max(0.0001, 1 - t * t)) * (1 - 0.16 * Math.abs(t))
          const crinkle = 1 + 0.045 * Math.sin(a * 5 + t * 4) + 0.025 * Math.cos(a * 9 - t * 7)
          const r = 0.052 * scale * bulge * crinkle
          const bend = 0.018 * scale * (1 - t * t)
          const p: Point = [t * 0.125 * scale, r * Math.sin(a) + 0.046 * scale, r * Math.cos(a) + bend]
          const roast = 0.5 + 0.5 * Math.sin(a * 3 + t * 6)
          const col = skinDark.clone().lerp(skinWarm, 0.45 + 0.4 * roast)
          if (Math.sin(a * 7 + t * 11) > 0.72) col.lerp(char, 0.65)
          return [p, col]
        },
        true,
      )
    } else {
      // Two halves broken slightly apart on a folded warm parchment corner, revealing golden steamed flesh!
      m.patch(
        8,
        8,
        (u, v) => {
          const x = (0.5 - u) * 0.25 * scale
          const z = (v - 0.5) * 0.17 * scale
          const curl = 0.018 * (Math.abs(u - 0.5) ** 2 + Math.abs(v - 0.5) ** 2) * 4
          return [[x, 0.005 + curl, z], new T.Color(0xead6b0).multiplyScalar(0.92 + 0.08 * u)]
        },
        false,
      )
      for (const s of [-1, 1]) {
        m.at([s * 0.058 * scale, 0.01, s * 0.008 * scale], s * 0.22, () => {
          // Outer skin dome (outward normal).
          m.patch(
            18,
            10,
            (u, v) => {
              const a = -s * u * Math.PI * 2
              const t = v // 0 (broken face) -> 1 (tapered tip)
              const r = 0.049 * scale * Math.sqrt(Math.max(0.0001, 1 - t * t)) * (1 + 0.04 * Math.sin(a * 5))
              const x = s * t * 0.095 * scale
              return [
                [x, r * Math.sin(a) + 0.042 * scale, r * Math.cos(a)],
                skinDark.clone().lerp(skinWarm, 0.4 + 0.45 * Math.cos(a * 2 + t * 4)),
              ]
            },
            true,
          )
          // Steaming golden-amber broken inner cross-section facing outward from the break (-s along X).
          m.patch(
            18,
            6,
            (u, v) => {
              const a = -s * u * Math.PI * 2
              const r = 0.048 * scale * v
              const col = flesh.clone().lerp(fleshEdge, v * v * 0.65).multiplyScalar(0.94 + 0.06 * Math.sin(a * 7 + v * 5))
              return [[s * 0.002, 0.042 * scale + r * Math.sin(a), r * Math.cos(a)], col]
            },
            true,
          )
        })
      }
    }
  })
}

export function buildRoast(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const snow = 0xebf3fc,
    roofSlate = 0x3b4a59,
    slateDark = 0x2f3c49,
    timber = 0x5c3e32,
    enamel = 0x2a5458,
    lip = 0x1c2b32,
    bronze = 0xb5864c,
    copper = 0xc67642,
    icicle = 0xc8e4f7,
    tartan = 0x9b3e34,
    cream = 0xf4e4be

  const m = new CraftModel({
    woods: new Set([timber, oak, pine, bark, 0x7c5742, 0x8a644c, 0x694737]),
    stones: new Set([0x4c535b, 0x616770]),
    glaze: new Set([enamel, 0x9b4538, copper, 0x3b6c6e]),
    weaves: new Set([tartan, cream, 0x31525a]),
  })
  const shade = new ContactShadows()
  const lights = new Model(true)
  const halos: number[] = []
  const rnd = random(619)

  const addCageLamp = (x: number, y: number, z: number) => {
    m.lathe(
      iron,
      [x, y - 0.19, z],
      [
        [0.145, 0],
        [0.155, 0.025],
        [0.125, 0.055],
        [0.135, 0.072],
      ],
      16,
    )
    m.tube(brass, [x, y - 0.13, z], 0.132, 0.132, 0.012, 16)
    lights.tube(0xffc36e, [x, y, z], 0.106, 0.095, 0.25, 16)
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const rx = Math.cos(a) * 0.108,
        rz = Math.sin(a) * 0.108
      m.rod(iron, [x + rx, y - 0.14, z + rz], [x + rx, y + 0.15, z + rz], 0.01)
    }
    m.lathe(
      iron,
      [x, y + 0.135, z],
      [
        [0.185, 0],
        [0.175, 0.022],
        [0.11, 0.068],
        [0.055, 0.115],
        [0.024, 0.135],
        [0, 0.14],
      ],
      16,
    )
    m.lump(snow, [x, y + 0.225, z], [0.165, 0.07, 0.172], undefined, 1, 0.06)
    halos.push(x, y, z)
  }

  // Five warm snow-capped lantern stakes guiding along the snowy hillside like the mailbox trail.
  for (const [idx, [d, side, h]] of [
    [2.8, 1.15, 0.68],
    [8.8, -1.18, 0.52],
    [15.2, 1.12, 0.64],
    [21.4, -1.14, 0.56],
    [26.8, 1.18, 0.72],
  ].entries()) {
    const { x, z } = eastWalk.at(d, side)
    const y = ground(x, z)
    const leanX = (idx % 2 ? 1 : -1) * 0.03
    const leanZ = ((idx + 1) % 3 - 1) * 0.025
    m.rod(idx % 2 ? oak : timber, [x, y - 0.14, z], [x + leanX, y + h, z + leanZ], 0.118, 0.088, 14)
    m.tube(iron, [x + leanX * 0.9, y + h - 0.08, z + leanZ * 0.9], 0.096, 0.096, 0.035, 14)
    addCageLamp(x + leanX, y + h + 0.09, z + leanZ)
    m.lump(snow, [x, y, z], [0.28 + (idx % 3) * 0.04, 0.12 + (idx % 2) * 0.03, 0.26 + ((idx + 1) % 3) * 0.03], [0, idx * 1.1, 0], 1, 0.07)
    shade.add([x, y, z], 0.34, 0.28, 0.42, 0, true, ground)
    colliders.circle(x, z, 0.34)
  }

  // Handcrafted snow-roofed timber warming shelter on the east overlook knoll.
  m.at(hutBase, hutYaw, () => {
    // Timber substructure & planked floor with individual iron nail heads + drifted snow corners.
    m.box(timber, [0, -0.1, 0], [2.46, 0.48, 1.92])
    m.box(0x4b3329, [0, 0.05, 0.96], [2.52, 0.12, 0.1])
    for (let i = 0; i < 7; i++) {
      const z = -0.82 + i * 0.275
      m.box(i % 2 ? 0x7c5742 : 0x8a644c, [0, 0.14, z], [2.48, 0.058, 0.25])
      for (const nx of [-1.06, 0, 1.06]) m.tube(iron, [nx, 0.171, z], 0.013, 0.013, 0.006, 8)
    }
    m.lump(snow, [-1.18, 0.17, 0.88], [0.24, 0.08, 0.18], undefined, 1, 0.06)
    m.lump(snow, [1.18, 0.17, 0.86], [0.22, 0.075, 0.17], undefined, 1, 0.06)

    // Four heavy mortised posts with iron shoes, corner iron gussets & curved knee braces.
    const corners: [number, number, number][] = [
      [-1.08, -0.78, 2.02],
      [1.08, -0.78, 2.02],
      [-1.08, 0.78, 2.5],
      [1.08, 0.78, 2.5],
    ]
    for (const [px, pz, ph] of corners) {
      m.box(timber, [px, 0.14 + ph * 0.5, pz], [0.145, ph, 0.145])
      postFoot(m, [px, 0.14, pz], 0.145)
      m.box(iron, [px, 0.14 + ph - 0.14, pz], [0.16, 0.08, 0.16])
      m.rod(brass, [px, 0.14 + ph - 0.14, pz - 0.09], [px, 0.14 + ph - 0.14, pz + 0.09], 0.012)
    }

    // Wainscoted back windbreak wall with overlapping clapboards, molding rails & vertical trim.
    m.box(timber, [0, 0.22, -0.78], [2.14, 0.12, 0.11])
    m.box(timber, [0, 0.88, -0.78], [2.14, 0.09, 0.11])
    m.box(timber, [0, 2.06, -0.78], [2.14, 0.11, 0.11])
    for (let k = 0; k < 5; k++) {
      m.box(k % 2 ? 0x694737 : timber, [-0.88 + k * 0.44, 0.55, -0.78], [0.42, 0.62, 0.068])
    }
    for (let k = 0; k < 6; k++) {
      m.box(k % 2 ? 0x7c5742 : oak, [0, 0.99 + k * 0.185, -0.785], [2.12, 0.178, 0.055], [0.06, 0, 0])
    }
    // Framed wooden chalk plaque mounting frame on the upper back wall.
    m.box(timber, [-0.14, 1.54, -0.73], [0.84, 0.54, 0.04])
    for (const s of [-1, 1]) {
      m.box(oak, [-0.14, 1.54 + s * 0.265, -0.718], [0.86, 0.036, 0.048])
      m.box(oak, [-0.14 + s * 0.415, 1.54, -0.718], [0.036, 0.56, 0.048])
      m.rod(brass, [-0.14 + s * 0.36, 1.76, -0.72], [-0.14 + s * 0.36, 1.76, -0.695], 0.01)
    }

    // Forged iron charcoal tongs hanging on a brass peg to the right of the plaque!
    m.rod(brass, [0.58, 1.58, -0.74], [0.58, 1.58, -0.68], 0.011)
    m.tube(iron, [0.58, 1.57, -0.7], 0.024, 0.024, 0.01, 12, [Math.PI * 0.5, 0, 0])
    for (const s of [-1, 1]) {
      m.curve(
        iron,
        [
          [0.58, 1.56, -0.7],
          [0.58 + s * 0.025, 1.38, -0.7],
          [0.58 + s * 0.042, 1.15, -0.7],
          [0.58 + s * 0.024, 1.07, -0.7],
        ],
        0.008,
        12,
      )
    }

    // Side half-walls with beveled top cap rails & diagonal knee braces.
    for (const s of [-1, 1]) {
      m.rod(oak, [s * 1.08, 1.88, 0.78], [s * 0.54, 2.5, 0.78], 0.056)
      m.rod(oak, [s * 1.08, 2.08, -0.78], [s * 1.08, 2.54, 0.78], 0.068)
      for (let k = 0; k < 3; k++) {
        m.box(k % 2 ? 0x7c5742 : oak, [s * 1.08, 0.3 + k * 0.21, -0.14], [0.06, 0.195, 1.24])
      }
      m.box(timber, [s * 1.08, 0.84, -0.14], [0.11, 0.06, 1.32])
    }

    // Front/back purlins + 7 exposed sloping roof rafters + 7 overlapping slate shingle courses!
    m.box(timber, [0, 2.58, 0.78], [2.62, 0.13, 0.14])
    m.box(timber, [0, 2.1, -0.78], [2.62, 0.13, 0.14])
    const pitch = -Math.atan2(0.48, 1.56)
    for (let i = -3; i <= 3; i++) {
      m.box(0x694737, [i * 0.41, 2.36, 0.04], [0.072, 0.11, 2.42], [pitch, 0, 0])
    }
    // Tiered overlapping slate shingles.
    for (let row = 0; row < 7; row++) {
      const f = row / 6
      const rz = -1.04 + f * 2.16
      const ry = 2.06 + f * 0.67
      m.box(row % 2 ? roofSlate : slateDark, [0, ry, rz], [2.94, 0.065, 0.38], [pitch + 0.04, 0, 0])
    }
    // Sculpted undulating thick snow blanket draping softly over the slate roof (upward normal)!
    m.patch(
      26,
      14,
      (u, v) => {
        const x = (0.5 - u) * 2.98
        const z = -1.16 + v * 2.38
        const baseSlopeY = 2.09 + v * 0.73
        const edgeFade = Math.sin(u * Math.PI) ** 0.35 * Math.sin(v * Math.PI) ** 0.3
        const drift = 0.08 + 0.13 * edgeFade + 0.032 * Math.sin(x * 3.1 + z * 2.4) + 0.02 * Math.cos(x * 6.2 - z * 3)
        const eaveCurl = v > 0.9 ? -(v - 0.9) * 0.65 : 0
        const shadeCol = new T.Color(snow).lerp(new T.Color(0xcce0f4), 0.25 * (1 - edgeFade))
        return [[x, baseSlopeY + drift + eaveCurl, z], shadeCol]
      },
      false,
    )
    // Varied translucent icicles hanging along the sunlit front snow eave.
    for (let i = -5; i <= 5; i++) {
      const len = 0.16 + 0.14 * ((Math.sin(i * 2.7) + 1) * 0.5)
      m.rod(icicle, [i * 0.26, 2.77, 1.18], [i * 0.26, 2.77 - len, 1.18], 0.018, 0.003, 7)
    }

    // Enamel station-style hanging eave pendant lamp matching station/architecture.ts!
    m.rod(iron, [0.78, 2.58, 0.86], [0.78, 2.18, 0.86], 0.016)
    m.lathe(
      enamel,
      [0.78, 2.13, 0.86],
      [
        [0.24, -0.008],
        [0.252, 0.002],
        [0.238, 0.018],
        [0.148, 0.044],
        [0.082, 0.092],
        [0.068, 0.132],
        [0.048, 0.148],
        [0.022, 0.152],
      ],
      28,
    )
    m.tube(brass, [0.78, 2.26, 0.86], 0.072, 0.074, 0.016, 20)
    m.lathe(
      0xf5dca2,
      [0.78, 2.13, 0.86],
      [
        [0.035, 0.072],
        [0.135, 0.036],
        [0.238, -0.006],
      ],
      24,
    )

    // --- MASTERPIECE CAST-IRON SWEET-POTATO CHARCOAL BRAZIER (hearth.ts quality) ---
    const [bx, by, bz] = brazierLocal
    // Stepped beveled slate hearth pad.
    m.box(0x4c535b, [bx, by + 0.035, bz], [1.02, 0.07, 1.02])
    m.box(0x616770, [bx, by + 0.075, bz], [0.95, 0.018, 0.95])

    // Four curved cabriole forged-iron legs with flared foot pads.
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const ca = Math.cos(a),
        sa = Math.sin(a)
      m.curve(
        lip,
        [
          [bx + ca * 0.355, by + 0.095, bz + sa * 0.355],
          [bx + ca * 0.315, by + 0.21, bz + sa * 0.315],
          [bx + ca * 0.24, by + 0.36, bz + sa * 0.24],
        ],
        0.026,
        12,
      )
      m.tube(iron, [bx + ca * 0.355, by + 0.092, bz + sa * 0.355], 0.042, 0.048, 0.022, 12)
    }

    // 36-segment heavy cast-iron brazier cauldron + raised lip bands + bronze pinstripe collars + 16 rivets!
    m.lathe(
      iron,
      [bx, by + 0.28, bz],
      [
        [0, 0],
        [0.25, 0.018],
        [0.33, 0.095],
        [0.372, 0.21],
        [0.388, 0.33],
        [0.415, 0.41],
        [0.442, 0.445],
        [0.436, 0.466],
        [0.388, 0.466],
        [0.365, 0.35],
      ],
      36,
    )
    for (const [ry, rr] of [
      [0.43, 0.378],
      [0.62, 0.402],
      [0.715, 0.444],
    ]) {
      m.lathe(
        lip,
        [bx, by + ry, bz],
        [
          [rr - 0.028, -0.018],
          [rr + 0.005, -0.008],
          [rr + 0.005, 0.01],
          [rr - 0.028, 0.018],
        ],
        36,
      )
      m.lathe(
        bronze,
        [bx, by + ry, bz],
        [
          [rr + 0.006, -0.006],
          [rr + 0.008, -0.002],
          [rr + 0.006, 0.002],
        ],
        36,
      )
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      m.lump(bronze, [bx + Math.cos(a) * 0.406, by + 0.62, bz + Math.sin(a) * 0.406], [0.012, 0.012, 0.012], undefined, 1)
    }
    // Front cast-iron draft vent frame with slotted grate bars.
    m.box(lip, [bx, by + 0.51, bz + 0.378], [0.22, 0.14, 0.04])
    for (let k = -2; k <= 2; k++) m.rod(iron, [bx + k * 0.034, by + 0.46, bz + 0.398], [bx + k * 0.034, by + 0.56, bz + 0.398], 0.006)
    // Forged side handles with turned oak wooden grips.
    for (const s of [-1, 1]) {
      m.curve(
        brass,
        [
          [bx + s * 0.4, by + 0.64, bz - 0.1],
          [bx + s * 0.495, by + 0.635, bz - 0.07],
          [bx + s * 0.495, by + 0.635, bz + 0.07],
          [bx + s * 0.4, by + 0.64, bz + 0.1],
        ],
        0.013,
        14,
      )
      m.rod(bark, [bx + s * 0.495, by + 0.635, bz - 0.065], [bx + s * 0.495, by + 0.635, bz + 0.065], 0.022, 0.022, 12)
    }

    // Open hollow forged-iron grill hoop + bars so glowing embers shine straight through!
    m.lathe(
      lip,
      [bx, by + 0.736, bz],
      [
        [0.376, 0],
        [0.402, 0],
        [0.402, 0.018],
        [0.376, 0.018],
        [0.376, 0],
      ],
      36,
    )
    for (let k = -3; k <= 3; k++) {
      const len = Math.sqrt(Math.max(0.02, 0.382 * 0.382 - (k * 0.098) ** 2))
      m.rod(iron, [bx - len, by + 0.748, bz + k * 0.098], [bx + len, by + 0.748, bz + k * 0.098], 0.0075)
    }
    m.rod(iron, [bx, by + 0.742, bz - 0.38], [bx, by + 0.742, bz + 0.38], 0.009)

    // Sculpted roasted sweet potatoes (two whole + one split open revealing golden honey flesh!) + small chestnut pan!
    buildSweetPotato(m, [bx - 0.15, by + 0.752, bz + 0.14], 0.38, 1.0, false)
    buildSweetPotato(m, [bx - 0.18, by + 0.752, bz - 0.06], -0.55, 0.92, false)
    buildSweetPotato(m, [bx + 0.04, by + 0.752, bz + 0.18], 0.18, 0.96, true)

    // Small cast-iron chestnut roasting saucer holding roasted chestnuts on the rear-left grill.
    m.lathe(
      lip,
      [bx - 0.08, by + 0.752, bz - 0.21],
      [
        [0, 0],
        [0.09, 0.002],
        [0.11, 0.024],
        [0.102, 0.026],
        [0.084, 0.008],
      ],
      22,
    )
    for (const [cxOff, czOff] of [
      [-0.035, 0.02],
      [0.03, 0.025],
      [0, -0.028],
      [-0.04, -0.025],
      [0.042, -0.018],
    ]) {
      m.lump(0x52261c, [bx - 0.08 + cxOff, by + 0.772, bz - 0.21 + czOff], [0.021, 0.016, 0.019], [0.2, cxOff * 20, 0], 1, 0.08)
      m.lump(0xe6b655, [bx - 0.08 + cxOff, by + 0.784, bz - 0.21 + czOff], [0.012, 0.005, 0.006], [0, cxOff * 20, 0], 1, 0.04)
    }

    // 36-segment hammered copper tea kettle matching station/hearth.ts detail!
    const kx = bx + 0.16,
      ky = by + 0.75,
      kz = bz - 0.08
    m.at([kx, ky, kz], -0.35, () => {
      m.tube(lip, [0, 0.004, 0], 0.145, 0.15, 0.01, 32)
      m.lathe(
        copper,
        [0, 0, 0],
        [
          [0.098, 0.008],
          [0.125, 0.018],
          [0.142, 0.052],
          [0.146, 0.098],
          [0.132, 0.138],
          [0.105, 0.166],
          [0.076, 0.176],
          [0.064, 0.174],
        ],
        36,
      )
      m.lathe(
        brass,
        [0, 0.048, 0],
        [
          [0.14, -0.005],
          [0.146, 0],
          [0.145, 0.006],
        ],
        36,
      )
      m.tube(lip, [0, 0.178, 0], 0.082, 0.085, 0.016, 28)
      m.tube(copper, [0, 0.19, 0], 0.024, 0.078, 0.015, 28)
      m.lump(bark, [0, 0.212, 0], [0.028, 0.02, 0.028], undefined, 2)
      m.curve(
        copper,
        [
          [0.118, 0.062, 0],
          [0.175, 0.102, 0],
          [0.205, 0.172, 0],
          [0.228, 0.192, 0],
        ],
        0.014,
        14,
      )
      m.curve(
        iron,
        [
          [0, 0.125, -0.128],
          [0, 0.275, -0.108],
          [0, 0.322, 0],
          [0, 0.275, 0.108],
          [0, 0.125, 0.128],
        ],
        0.009,
        20,
      )
      m.curve(
        bark,
        [
          [0, 0.292, -0.082],
          [0, 0.322, 0],
          [0, 0.292, 0.082],
        ],
        0.017,
        14,
      )
    })

    // --- RIGHT SIDE MORTISED TEA BENCH WITH WOVEN RUNNER, MUGS & TEA CADDY ---
    const tx = 0.74,
      tz = -0.2
    m.box(oak, [tx, 0.565, tz], [0.56, 0.048, 0.5])
    m.box(timber, [tx, 0.535, tz], [0.5, 0.026, 0.44])
    for (const dx of [-0.22, 0.22]) {
      for (const dz of [-0.19, 0.19]) m.rod(timber, [tx + dx, 0.14, tz + dz], [tx + dx, 0.55, tz + dz], 0.026, 0.029, 10)
      m.rod(oak, [tx + dx, 0.26, tz - 0.19], [tx + dx, 0.26, tz + 0.19], 0.016)
    }
    m.rod(oak, [tx - 0.22, 0.26, tz], [tx + 0.22, 0.26, tz], 0.016)
    // Woven wool table runner draped slightly over the front and back lip (upward normal).
    m.patch(
      14,
      14,
      (u, v) => {
        const lx = tx + 0.14 - u * 0.28
        const edge = Math.max(0, Math.abs(v - 0.5) - 0.42) / 0.08
        const lz = tz + (v - 0.5) * 0.54
        const ly = 0.593 - edge * 0.095 + 0.003 * Math.sin(u * 12)
        const stripe = Math.floor(u * 8) % 3 === 0 ? cream : Math.floor(v * 10) % 2 === 0 ? tartan : 0x31525a
        return [[lx, ly, lz], stripe]
      },
      false,
      tartan,
    )
    pottery(m, [tx - 0.08, 0.594, tz + 0.08], enamel, 0x623922, true)
    pottery(m, [tx + 0.11, 0.594, tz - 0.08], 0x9b4538, 0x623922, true)
    // Glazed teal ceramic tea caddy with brushed brass lid.
    m.lathe(
      0x3b6c6e,
      [tx - 0.13, 0.592, tz - 0.12],
      [
        [0.044, 0],
        [0.056, 0.018],
        [0.06, 0.072],
        [0.052, 0.115],
        [0.042, 0.126],
      ],
      22,
    )
    m.lathe(
      brass,
      [tx - 0.13, 0.715, tz - 0.12],
      [
        [0.045, 0],
        [0.047, 0.02],
        [0.035, 0.028],
        [0.014, 0.04],
        [0, 0.044],
      ],
      20,
    )

    // --- LEFT CORNER FORGED-IRON FIREWOOD RACK WITH REAL SPLIT BILLETS ---
    const rx = -0.82,
      rz = -0.34
    m.box(bark, [rx, 0.175, rz], [0.46, 0.055, 0.5])
    for (const s of [-1, 1]) {
      for (const z of [-0.19, 0.19]) m.box(iron, [rx + s * 0.21, 0.33, rz + z], [0.026, 0.34, 0.028])
      m.rod(oak, [rx + s * 0.21, 0.5, rz - 0.21], [rx + s * 0.21, 0.5, rz + 0.21], 0.018, 0.018, 10)
    }
    const logCoords: [number, number, number, number][] = [
      [-0.1, 0.245, 1, 0.06],
      [0.0, 0.245, 2, -0.08],
      [0.1, 0.245, 3, 0.14],
      [-0.05, 0.338, 4, Math.PI + 0.12],
      [0.06, 0.338, 5, Math.PI - 0.15],
    ]
    for (const [lx, ly, seed, roll] of logCoords) {
      m.at([rx + lx, ly, rz], 0.02 * Math.cos(seed * 3), () => splitLog(m, seed, roll))
    }
  })

  // Mounted chalk-lettered menu plaque on the interior back wall.
  const boardMap = printedSheet(512, 320, paintBoard)
  const boardMesh = new T.Mesh(
    new T.PlaneGeometry(0.79, 0.49),
    new T.MeshLambertMaterial({ map: boardMap, color: 0xffffff }),
  )
  boardMesh.name = 'roast-menu-board'
  const boardPos = offsetPoint(hutBase, hutYaw, -0.14, -0.706, 1.54)
  boardMesh.position.set(...boardPos)
  boardMesh.rotation.y = hutYaw
  scene.add(boardMesh)

  // Glowing charcoal bed inside the brazier + crimson ember glow peeking behind front draft grate!
  const coalModel = new Model(true)
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      r = 0.04 + 0.29 * Math.sqrt(i / 34)
    const cp = offsetPoint(
      hutBase,
      hutYaw,
      brazierLocal[0] + r * Math.sin(a),
      brazierLocal[2] + r * Math.cos(a),
      brazierLocal[1] + 0.65 + 0.022 * Math.sin(i * 3),
    )
    coalModel.lump([0xc62d10, 0xf25d18, 0xff922d, 0xa8210a][i % 4], cp, [0.044, 0.025, 0.036], [0.2, a, 0.1], 1, 0.05)
  }
  // Glowing crimson slot backing the front draft vent.
  const ventGlowPt = offsetPoint(hutBase, hutYaw, brazierLocal[0], brazierLocal[2] + 0.386, brazierLocal[1] + 0.51)
  coalModel.at(ventGlowPt, hutYaw, () => {
    coalModel.box(0xe84814, [0, 0, 0], [0.16, 0.085, 0.01])
  })
  const coalMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const coals = coalModel.build(scene, false, coalMat)
  coals.name = 'roast-coals'

  // Hanging lantern bulb + halos + warm local firelight.
  const eaveLamp = offsetPoint(hutBase, hutYaw, 0.78, 0.86, 2.09)
  lights.lump(0xffdf94, eaveLamp, [0.062, 0.072, 0.062], undefined, 2)
  halos.push(...eaveLamp)

  const brazierHalo = haloDots([brazierWorld[0], brazierWorld[1] + 0.1, brazierWorld[2]], 1.48, 0xff7b28)
  const pathHalos = haloDots(halos, 2.2, 0xffb35a)
  const fireLight = new T.PointLight(0xff8e3c, 2.8, 12.0, 1.5)
  fireLight.position.set(brazierWorld[0], brazierWorld[1] + 0.45, brazierWorld[2])
  const eaveLight = new T.PointLight(0xffca7a, 2.0, 9.0, 1.55)
  eaveLight.position.set(eaveLamp[0], eaveLamp[1] - 0.1, eaveLamp[2])

  // Rising warm sparks over the brazier embers.
  const sparkGeo = new T.SphereGeometry(0.014, 5, 4)
  const sparkMat = new T.MeshBasicMaterial({ color: 0xffb44c, toneMapped: false })
  const sparks = new T.InstancedMesh(sparkGeo, sparkMat, 22)
  sparks.name = 'roast-sparks'
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sparks.boundingSphere = new T.Sphere(new T.Vector3(...brazierWorld), 1.7)
  const dummy = new T.Object3D()

  // Kettle spout, split sweet potato & steaming winter mugs wisps!
  const kettleSteamPt = offsetPoint(hutBase, hutYaw, brazierLocal[0] + 0.38, brazierLocal[2] - 0.01, brazierLocal[1] + 0.96)
  const yamSteamPt = offsetPoint(hutBase, hutYaw, brazierLocal[0] + 0.04, brazierLocal[2] + 0.18, brazierLocal[1] + 0.84)
  const mugSteamPt = offsetPoint(hutBase, hutYaw, 0.66, -0.12, 0.74)
  const hutSteam = steam(scene, [kettleSteamPt, yamSteamPt, mugSteamPt], 0.44)

  colliders.box(hutX, hutZ, 1.38, 1.08, hutYaw)
  shade.foot(hutBase, 1.36, 1.04, 0.42, 0.56, hutYaw, false, ground)
  m.mount(scene).name = 'east-warming-hut'
  shade.mount(scene, 'roast-shadows')
  const lightMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  lights.build(scene, false, lightMat)
  scene.add(pathHalos, brazierHalo, fireLight, eaveLight, sparks)

  let stoke = 0
  let line = 0
  const fireOrigin = new T.Vector3(...brazierWorld)

  interactions.add({
    point: fireOrigin,
    range: 3.3,
    radius: 0.76,
    label: () => '拨炭烤红薯',
    use: () => {
      stoke = 1
      return {
        kind: 'toast',
        stamp: 'roast',
        text: roastLines[line++ % roastLines.length],
        sound: { kind: 'sizzle' },
      }
    },
  })

  return (dt: number, time: number, night: number, eye: T.Vector3) => {
    stoke = Math.max(0, stoke - dt * 0.22)
    const flicker = 1 + 0.08 * Math.sin(time * 7.2) + 0.05 * Math.cos(time * 12.1)
    const boost = 1 + stoke * 0.85
    fireLight.intensity = (1.05 + night * 1.65) * flicker * boost
    eaveLight.intensity = 0.38 + night * 1.95
    pathHalos.material.opacity = 0.14 + 0.66 * night
    brazierHalo.material.opacity = (0.2 + 0.24 * night + 0.28 * stoke) * flicker
    coalMat.color.setRGB(1 + stoke * 0.25, 0.88 + stoke * 0.22, 0.8)
    lightMat.color.setScalar(0.75 + 0.45 * night)
    const dist = eye.distanceTo(fireOrigin)
    const near = dist < 38
    hutSteam(time, near)
    sparks.visible = near
    if (near) {
      for (let i = 0; i < sparks.count; i++) {
        const speed = 0.36 + 0.24 * (i % 4) + stoke * 0.45
        const t = (time * speed + i * 0.173) % 1
        const angle = i * 2.4 + time * 1.4
        const rad = 0.08 + 0.19 * t
        dummy.position.set(
          brazierWorld[0] + Math.cos(angle) * rad,
          brazierWorld[1] + 0.05 + t * (0.65 + stoke * 0.55),
          brazierWorld[2] + Math.sin(angle) * rad,
        )
        const s = Math.sin(t * Math.PI) * (0.65 + stoke * 0.75)
        dummy.scale.setScalar(s)
        dummy.updateMatrix()
        sparks.setMatrixAt(i, dummy.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
    return dist
  }
}
