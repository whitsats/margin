import type { GroveShadows } from './shade'
import type { Batch, XYZ } from './shapes'
import { bough, limb, type Section } from './bough'

type Rnd = () => number

// A grove can supply its own leaf renderer without duplicating the branch layout
// or changing the seeded placement of the trees that follow it.
export type TreeBatch = Batch & {
  readonly shade?: GroveShadows
  leafSpray?: (
    color: number,
    center: XYZ,
    radii: XYZ,
    angle: number,
    detailed: boolean,
    species: 'oak' | 'maple' | 'ginkgo',
  ) => void
  cypressSpray?: (color: number, center: XYZ, radii: XYZ, angle: number, detailed: boolean) => void
  pineSpray?: (color: number, root: XYZ, tip: XYZ, width: number, detailed?: boolean) => void
  snowPineSpray?: (color: number, root: XYZ, tip: XYZ, width: number, detailed?: boolean) => void
}

const pick = (arr: number[], rnd: Rnd) => arr[Math.floor(rnd() * arr.length)]

/** Preserve the original seed order while shaping roots, bole and leader as one tree. */
function buildRootedTrunk(
  b: TreeBatch,
  x: number,
  y: number,
  z: number,
  h: number,
  baseR: number,
  topR: number,
  leanX: number,
  leanZ: number,
  barkDark: number,
  barkMid: number,
  rnd: Rnd,
  detailed: boolean,
  leader: Section[] = [],
): { mid: XYZ; top: XYZ } {
  b.shade?.tree([x, y, z], baseR)
  if (detailed) {
    const rootBaseAngle = rnd() * Math.PI * 2
    for (let i = 0; i < 4; i++) {
      const a = rootBaseAngle + (i * Math.PI) / 2 + (rnd() - 0.5) * 0.45
      const spread = baseR * (2.1 + rnd() * 0.9)
      const foot = (distance: number, dy: number): XYZ => [
        x + Math.cos(a) * distance,
        y + baseR * dy,
        z + Math.sin(a) * distance,
      ]
      bough(
        b,
        [
          [foot(spread, -1.35), baseR * 0.15, barkDark],
          [foot(spread * 0.68, -0.09), baseR * 0.31, barkDark],
          [foot(baseR * 0.93, 0.75), baseR * 0.395, barkDark],
          [foot(baseR * 0.29, 1.94), baseR * 0.42, barkDark],
        ],
        7,
      )
    }
  }
  const mid: XYZ = [x + leanX * 0.42, y + h * 0.48, z + leanZ * 0.42]
  const top: XYZ = [x + leanX, y + h, z + leanZ]
  const shaft: Section[] = [[[x, y - 0.45, z], baseR * 1.26, barkDark]]
  if (detailed) {
    shaft.push(
      [[x, y + 0.024, z], baseR * 1.12, barkDark],
      [[x + leanX * 0.063, y + baseR * 1.65, z + leanZ * 0.063], baseR * 0.913, barkDark],
    )
  }
  shaft.push([mid, baseR * 0.68, barkDark], [top, topR, barkMid], ...leader)
  bough(b, shaft, detailed ? 15 : 7)
  return { mid, top }
}

function alongBranch(a: XYZ, b: XYZ, t: number): XYZ {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

// The terminal section runs from the last elbow to the tip. Each spray
// grows from that section or from one of its short lateral shoots.
function addLeafCluster(
  b: TreeBatch,
  tip: XYZ,
  elbow: XYZ,
  scale: number,
  flatten: number,
  shadeCols: number[],
  midCols: number[],
  sunCols: number[],
  rnd: Rnd,
  detailed: boolean,
  species: 'oak' | 'maple' | 'ginkgo' = 'oak',
) {
  const [cx, cy, cz] = tip
  const tuft = (color: number, center: XYZ, radii: XYZ, rotation: XYZ, shade: number) => {
    if (b.leafSpray) b.leafSpray(color, center, radii, rotation[1], detailed, species)
    else b.lump(color, center, radii, rotation, 0, shade)
  }
  tuft(
    pick(shadeCols, rnd),
    tip,
    [scale * 0.88, scale * 0.72 * flatten, scale * 0.84],
    [0.08, rnd() * 6.28, 0.08],
    0.34,
  )
  const satellites = detailed ? 4 : 2
  const a0 = rnd() * Math.PI * 2
  const shoots: { root: XYZ; end: XYZ; angle: number }[] = []
  for (let i = 0; i < satellites; i++) {
    const a = a0 + i * 2.399 + (rnd() - 0.5) * 0.48
    const dist = scale * (0.48 + rnd() * 0.29)
    const lift = scale * (0.14 + 0.084 * i + (rnd() - 0.5) * 0.31) * flatten
    const r = scale * ((detailed ? 0.51 : 0.68) + rnd() * 0.24)
    const col = pick(i === satellites - 1 ? sunCols : midCols, rnd)
    // The last straight run of a rounded limb spans 78% of the distance
    // back to the elbow. Keep every branch junction on that run.
    const root = alongBranch(tip, elbow, 0.68 - i * (detailed ? 0.18 : 0.5))
    const end: XYZ = detailed ? [cx + Math.cos(a) * dist, cy + lift, cz + Math.sin(a) * dist] : root
    if (detailed && b.leafSpray) {
      // Three tapering faces per shoot fit the old outer sprigs' budget.
      b.rod(0x664836, root, end, scale * (0.022 - i * 0.003), 0, 3)
      shoots.push({ root, end, angle: a })
    }
    tuft(col, end, [r * 1.12, r * 0.78 * flatten, r * 0.96], [0.12 * (rnd() - 0.5), a, 0.12 * (rnd() - 0.5)], 0.3)
  }
  if (detailed) {
    for (let s = 0; s < 3; s++) {
      const shoot = shoots[s]
      const a = shoot ? shoot.angle + (rnd() - 0.5) * 0.94 : rnd() * Math.PI * 2
      const dist = scale * (0.72 + rnd() * 0.35)
      const sx = cx + Math.cos(a) * dist
      const sy = cy + (rnd() - 0.2) * scale * 0.45 * flatten
      const sz = cz + Math.sin(a) * dist
      const leafSize = scale * (0.3 + rnd() * 0.18)
      const col = pick(sunCols, rnd)
      const middle = pick(midCols, rnd)
      if (b.leafSpray && shoot) {
        const radius = leafSize * 0.73
        const root = alongBranch(shoot.root, shoot.end, 0.51 + s * 0.08)
        const end: XYZ = [sx, sy - radius * 0.38, sz]
        b.rod(0x634833, root, end, scale * 0.009, 0, 3)
        b.leafSpray(s === 0 ? col : middle, end, [radius, radius * 0.65, radius], a, false, species)
      } else {
        const cos = Math.cos(a),
          sin = Math.sin(a)
        const p0: XYZ = [sx - cos * leafSize * 0.4, sy - leafSize * 0.12, sz - sin * leafSize * 0.4]
        const p1: XYZ = [sx + cos * leafSize * 0.85, sy + leafSize * 0.2, sz + sin * leafSize * 0.85]
        const p2: XYZ = [sx - sin * leafSize * 0.55, sy + leafSize * 0.1, sz + cos * leafSize * 0.55]
        const p3: XYZ = [sx + sin * leafSize * 0.55, sy - leafSize * 0.08, sz - cos * leafSize * 0.55]
        b.face(col, p0, p1, p2)
        b.face(middle, p0, p3, p1)
      }
    }
  }
}

/** Open, wind-shaped crowns along the coast and in the mountain meadow. */
export function buildBroadleafTree(
  b: TreeBatch,
  x: number,
  y: number,
  z: number,
  h: number,
  rnd: Rnd,
  options: {
    detailed?: boolean
    windLeanX?: number
    shadeCols?: number[]
    midCols?: number[]
    sunCols?: number[]
  } = {},
) {
  const {
    detailed = true,
    windLeanX = 0.04,
    shadeCols = [0x2c6b49, 0x35764c, 0x3f824b],
    midCols = [0x599242, 0x6ea042, 0x82ac44],
    sunCols = [0x9eba47, 0xb3c44d, 0x8cb345],
  } = options

  const leanX = h * (windLeanX + (rnd() - 0.5) * 0.06)
  const leanZ = (rnd() - 0.5) * h * 0.08
  const bend = x * 0.71 + z * 1.35
  const crown: XYZ = [x + leanX * 1.22, y + h * 0.86, z + leanZ * 1.18]
  const { mid, top } = buildRootedTrunk(
    b,
    x,
    y,
    z,
    h * 0.47,
    h * 0.052,
    h * 0.023,
    leanX * 0.61 + 0.024 * h * Math.cos(bend),
    leanZ * 0.61 + 0.024 * h * Math.sin(bend),
    0x573d2e,
    0x6d4e3a,
    rnd,
    detailed,
    [[crown, h * 0.003, 0x785640]],
  )

  const limbs = detailed ? 6 : 4
  const a0 = rnd() * Math.PI * 2
  for (let k = 0; k < limbs; k++) {
    const level = k / (limbs - 1)
    const a = a0 + k * 2.399 + (rnd() - 0.5) * 0.25
    const reach = h * (0.235 + rnd() * 0.13) * (1 - 0.33 * level * level)
    // Spiral up the actual trunk, including the transition onto the leader.
    const f = -0.45 + level * 0.87 + 0.05 * Math.sin(a * 2.3)
    const start = alongBranch(top, f < 0 ? mid : crown, Math.abs(f))
    const rise = h * (0.172 + 0.07 * rnd() + 0.055 * level)
    const curve = a + 0.27 * Math.sin(a + 1.53 * k + bend)
    const elbow: XYZ = [
      start[0] + Math.cos(curve) * reach * 0.48,
      start[1] + rise * (0.56 + 0.16 * Math.cos(a)),
      start[2] + Math.sin(curve) * reach * 0.48,
    ]
    const tip: XYZ = [
      start[0] + Math.cos(a) * reach + leanX * 0.15,
      start[1] + rise,
      start[2] + Math.sin(a) * reach,
    ]
    limb(
      b,
      [start, h * (0.019 - 0.009 * level), 0x634633],
      [elbow, h * (0.011 - 0.005 * level), 0x704f3b],
      [tip, h * 0.003, 0x785640],
      detailed,
      h * (0.023 - (f < 0 ? 0.012 : 0.02) * f),
    )

    const scale = h * (0.163 + rnd() * 0.052)
    addLeafCluster(b, tip, elbow, scale, 0.78 + 0.08 * Math.sin(a), shadeCols, midCols, sunCols, rnd, detailed)
  }
  // Upper sunlit crown cluster uniting the canopy organically.
  addLeafCluster(b, crown, top, h * 0.18, 0.78, midCols, sunCols, sunCols, rnd, detailed)
}

// Secondary limbs turn up along the leader. Their fans follow the same
// axis from the lowest branch to the top of the tree.
export function buildCypressTree(
  b: TreeBatch,
  x: number,
  y: number,
  z: number,
  h: number,
  rnd: Rnd,
  detailed = true,
) {
  const shade = [0x315f4e, 0x3e704e, 0x3b6d52]
  const sun = [0x447854, 0x51844d, 0x648849]
  const leanX = (0.026 + (rnd() - 0.5) * 0.066) * h
  const leanZ = (rnd() - 0.5) * h * 0.068
  buildRootedTrunk(b, x, y, z, h * 0.8, h * 0.034, h * 0.006, leanX, leanZ, 0x533d2f, 0x65503b, rnd, detailed, [
    [[x + leanX * 1.2, y + h * 0.945, z + leanZ * 1.2], h * 0.0018, 0x695740],
  ])
  const branches = detailed ? 21 : 10
  const a0 = rnd() * Math.PI * 2
  for (let j = 0; j < branches; j++) {
    const f = j / (branches - 1)
    const a = a0 + 2.39996 * j
    const vigor = 0.85 + 0.3 * rnd()
    const col = pick(f > 0.65 || j % 4 === 1 ? sun : shade, rnd)
    const level = 0.185 + f * 0.613 + (rnd() - 0.5) * 0.028
    const spread = h * vigor * (0.62 + 0.38 * Math.sin(1.1 * Math.PI * f)) * (1 - f ** 2.8)
    const base: XYZ = [x + (leanX * level) / 0.8, y + level * h, z + (leanZ * level) / 0.8]
    const ux = Math.cos(a),
      uz = Math.sin(a)
    const root: XYZ = [base[0] + ux * spread * 0.075, base[1] + 0.052 * h, base[2] + uz * spread * 0.075]
    const end: XYZ = [base[0] + ux * spread * 0.111, base[1] + 0.152 * h, base[2] + uz * spread * 0.111]
    const girth = h * (0.009 - 0.006 * f)
    bough(
      b,
      [
        [base, girth, 0x523d2d],
        [root, girth * 0.54, 0x604c36],
        [end, girth * 0.16, 0x74633e],
      ],
      detailed ? 6 : 4,
    )
    const width = 0.074 * spread + 0.034 * h
    const height = h * (0.229 - 0.075 * f) * vigor
    if (b.cypressSpray) b.cypressSpray(col, root, [width, height, spread * 0.064], a, detailed)
    else
      b.lump(col, [root[0], root[1] + height * 0.45, root[2]], [width, height * 0.52, width], [0, a, 0], 0, 0.38)
  }
}

/**
 * Natural Japanese Maple (红枫):
 * Gnarled dark limbs carrying sweeping horizontal multi-scale crimson/vermilion foliage layers.
 */
export function buildMapleTree(b: Batch, x: number, y: number, z: number, h: number, rnd: Rnd, detailed = true) {
  const shadeCols = [0x8c2224, 0xa22826, 0x992c27]
  const midCols = [0xc93828, 0xdb492b, 0xbf3226]
  const sunCols = [0xe8612f, 0xf27d3a, 0xde4e2c]

  const leanX = (rnd() - 0.5) * h * 0.16
  const leanZ = (rnd() - 0.5) * h * 0.16
  const crook = 1.04 * x + 0.5 * z
  const leader: XYZ = [x + leanX * 1.13, y + h * 0.63, z + leanZ * 1.29]
  const crown: XYZ = [x + leanX * 0.83, y + h * 0.84, z + leanZ * 0.83]
  const { top: fork, mid } = buildRootedTrunk(
    b,
    x,
    y,
    z,
    h * 0.4,
    h * 0.045,
    h * 0.024,
    leanX * 0.55 + h * 0.024 * Math.cos(crook),
    leanZ * 0.55 + h * 0.024 * Math.sin(crook),
    0x563b30,
    0x5a3e30,
    rnd,
    detailed,
    [
      [leader, h * 0.012, 0x593d32],
      [crown, h * 0.003, 0x684537],
    ],
  )

  const limbs = detailed ? 6 : 4
  const a0 = rnd() * Math.PI * 2
  for (let i = 0; i < limbs; i++) {
    const level = i / (limbs - 1)
    const a = a0 + i * 2.399 + (rnd() - 0.5) * 0.28
    const reach = h * (0.256 + rnd() * 0.16) * (1 - 0.2 * level * level)
    const rise = h * (0.152 + level * 0.22 + rnd() * 0.06)
    const f = -0.32 + level * 1.03 + 0.047 * Math.sin(a)
    const start = alongBranch(fork, f < 0 ? mid : leader, Math.abs(f))
    const turn = a + 0.32 * Math.sin(a * 1.7 + crook)
    const elbow: XYZ = [
      start[0] + Math.cos(turn) * reach * 0.46,
      start[1] + (fork[1] + rise - start[1]) * (0.65 + 0.14 * Math.cos(a)),
      start[2] + Math.sin(turn) * reach * 0.46,
    ]
    const tip: XYZ = [fork[0] + Math.cos(a) * reach, fork[1] + rise, fork[2] + Math.sin(a) * reach]
    limb(
      b,
      [start, h * (0.017 - 0.006 * level), 0x553d31],
      [elbow, h * (0.009 - 0.003 * level), 0x604134],
      [tip, h * 0.0035, 0x63483a],
      detailed,
      h * (0.024 - 0.012 * f),
    )
    const scale = h * (0.165 + rnd() * 0.05)
    addLeafCluster(
      b,
      tip,
      elbow,
      scale,
      0.64 + 0.06 * Math.sin(a),
      shadeCols,
      midCols,
      sunCols,
      rnd,
      detailed,
      'maple',
    )
  }
  addLeafCluster(b, crown, leader, h * 0.19, 0.65, midCols, sunCols, sunCols, rnd, detailed, 'maple')
}

/**
 * Stately Autumn Ginkgo (银杏):
 * Tall upright rooted trunk, ascending V-shaped limbs, layered sunlit golden micro-clusters.
 */
export function buildGinkgoTree(b: Batch, x: number, y: number, z: number, h: number, rnd: Rnd, detailed = true) {
  const shadeGold = [0xc78920, 0xd89c28]
  const midGold = [0xecb935, 0xf3c741]
  const tipGold = [0xfbe26e, 0xf7d452]

  const leanX = (rnd() - 0.5) * h * 0.07
  const leanZ = (rnd() - 0.5) * h * 0.07
  const crown: XYZ = [x + leanX * 1.21, y + h * 0.88, z + leanZ * 1.21]
  const { top, mid } = buildRootedTrunk(
    b,
    x,
    y,
    z,
    h * 0.72,
    h * 0.048,
    h * 0.016,
    leanX,
    leanZ,
    0x564334,
    0x68513f,
    rnd,
    detailed,
    [[crown, h * 0.002, 0x68513f]],
  )

  const limbs = detailed ? 7 : 4
  const a0 = rnd() * Math.PI * 2
  for (let k = 0; k < limbs; k++) {
    const f = k / Math.max(1, limbs - 1)
    const a = a0 + k * 2.399
    const reach = h * (0.22 - f * 0.12) * (0.85 + rnd() * 0.3)
    const origin = alongBranch(mid, top, f + 0.038 * Math.sin(Math.PI * f) * Math.sin(a))
    const rise = reach * (0.62 + 0.56 * f + 0.11 * Math.sin(a))
    const tip: XYZ = [origin[0] + Math.cos(a) * reach, origin[1] + rise, origin[2] + Math.sin(a) * reach]
    const turn = a + 0.21 * Math.sin(1.7 * a)
    const bend: XYZ = [
      origin[0] + Math.cos(turn) * reach * 0.61,
      origin[1] + rise * 0.42,
      origin[2] + Math.sin(turn) * reach * 0.61,
    ]
    limb(
      b,
      [origin, h * 0.016 * (1 - f * 0.45), 0x634d3b],
      [bend, h * (0.008 - 0.003 * f), 0x654b39],
      [tip, h * 0.0025, 0x674d39],
      detailed,
      h * (0.034 - 0.018 * f),
    )
    const scale = h * (0.155 - f * 0.045) * (0.88 + rnd() * 0.25)
    addLeafCluster(b, tip, bend, scale, 0.85, shadeGold, midGold, tipGold, rnd, detailed, 'ginkgo')
  }
  addLeafCluster(b, crown, top, h * 0.13, 0.85, midGold, tipGold, tipGold, rnd, detailed, 'ginkgo')
}

/**
 * Organic Conifer / Snow-Laden Spruce (松柏 / 挂雪云杉):
 * 7 staggered whorls of 3D faceted drooping radial pine bough fronds around a solid inner core,
 * with sculpted snow blankets clinging naturally to the upper faceted ridges in winter.
 */
export function buildSpruceTree(
  b: TreeBatch,
  x: number,
  y: number,
  z: number,
  h: number,
  rnd: Rnd,
  snowy = false,
  detailed = true,
) {
  const deepNeedle = snowy ? [0x1a3633, 0x1f3f3a, 0x244842] : [0x1f4537, 0x26523e, 0x2d5e43]
  const topNeedle = snowy ? [0x2a5248, 0x336053] : [0x387049, 0x457d4d]
  const snowCol = 0xeaf2fb
  const snowShade = 0xd3e3f2

  const leanX = (rnd() - 0.5) * h * 0.06
  const leanZ = (rnd() - 0.5) * h * 0.06
  buildRootedTrunk(b, x, y, z, h * 0.86, h * 0.044, h * 0.01, leanX, leanZ, 0x453128, 0x553d31, rnd, detailed, [
    [[x + leanX, y + h * 0.948, z + leanZ], h * 0.002, 0x553d31],
  ])

  const whorls = detailed ? 7 : 5
  const startAngle = rnd() * Math.PI * 2
  // Interpolate the actual tapered trunk at each bough's height. The
  // uppermost branches start on the thin vertical leader above the fork.
  const onTrunk = (level: number): XYZ => {
    const t = Math.min(1, level / 0.86)
    const drift = t < 0.48 ? (t * 0.42) / 0.48 : 0.42 + ((t - 0.48) * 0.58) / 0.52
    return [x + leanX * drift, y + h * level, z + leanZ * drift]
  }
  for (let w = 0; w < whorls; w++) {
    const f = w / (whorls - 1)
    const level = 0.2 + f * 0.68
    const [wx, wy, wz] = onTrunk(level)
    const spread = h * (0.3 * (1 - f * 0.74) + 0.03)
    const droop = spread * (0.19 + (1 - f) * 0.19)
    const boughs = w >= whorls - 2 ? 4 : detailed ? 6 : 5

    const coreR = spread * 0.5
    const interior = pick(deepNeedle, rnd)
    if (b.pineSpray) {
      for (let j = 0; j < 3; j++) {
        const a = startAngle + w * 1.1 + j * 2.094
        b.pineSpray(
          interior,
          onTrunk(Math.min(0.937, level + 0.08)),
          [wx + coreR * Math.sin(a), wy - h * 0.06, wz + coreR * Math.cos(a)],
          coreR * 0.76,
          false,
        )
      }
    } else b.lump(interior, [wx, wy - droop * 0.14, wz], [coreR, h * 0.1, coreR], [0, w * 1.1, 0], 0, 0.3)

    for (let j = 0; j < boughs; j++) {
      const a = startAngle + (j * Math.PI * 2) / boughs + w * 0.72 + (rnd() - 0.5) * 0.26
      const len = spread * (0.82 + rnd() * 0.36)
      const width = len * (0.37 + rnd() * 0.14)
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      const px = -sin
      const pz = cos

      const stagger = 0.014 * Math.sin(2.67 * a + 1.3 * w)
      const rootPt = onTrunk(level + 0.04 + stagger)
      const tipPt: XYZ = [wx + cos * len, wy + h * stagger - droop * (0.78 + rnd() * 0.42), wz + sin * len]
      const midPt: XYZ = [wx + cos * len * 0.55, wy - droop * 0.26, wz + sin * len * 0.55]
      const leftPt: XYZ = [midPt[0] + px * width, midPt[1] - droop * 0.2, midPt[2] + pz * width]
      const rightPt: XYZ = [midPt[0] - px * width, midPt[1] - droop * 0.2, midPt[2] - pz * width]
      const ridgePt: XYZ = [midPt[0], midPt[1] + h * (0.042 - f * 0.014), midPt[2]]
      const bellyPt: XYZ = [midPt[0], midPt[1] - h * 0.032, midPt[2]]

      const topC = pick(topNeedle, rnd)
      const botC = pick(deepNeedle, rnd)
      if (detailed && b.pineSpray) {
        const elbow: XYZ = [
          (rootPt[0] + tipPt[0]) * 0.5 + cos * width * 0.055,
          (rootPt[1] + tipPt[1]) * 0.5 + width * 0.114,
          (rootPt[2] + tipPt[2]) * 0.5 + sin * width * 0.055,
        ]
        b.rod(0x524134, rootPt, elbow, h * 0.005, h * 0.0018, 5)
      }
      if (b.snowPineSpray && snowy) {
        b.snowPineSpray(botC, rootPt, tipPt, width, detailed)
        continue
      }
      if (b.pineSpray && !snowy) {
        b.pineSpray(topC, rootPt, tipPt, width, detailed)
        continue
      }
      b.face(topC, rootPt, leftPt, ridgePt)
      b.face(topC, rootPt, ridgePt, rightPt)
      b.face(topC, ridgePt, leftPt, tipPt)
      b.face(topC, ridgePt, tipPt, rightPt)
      b.face(botC, rootPt, bellyPt, leftPt)
      b.face(botC, rootPt, rightPt, bellyPt)
      b.face(botC, bellyPt, tipPt, leftPt)
      b.face(botC, bellyPt, rightPt, tipPt)

      if (snowy) {
        const sLift = 0.032 + (1 - f) * 0.024
        const sRoot: XYZ = [rootPt[0], rootPt[1] + sLift * 0.7, rootPt[2]]
        const sRidge: XYZ = [ridgePt[0], ridgePt[1] + sLift, ridgePt[2]]
        const sLeft: XYZ = [midPt[0] + px * width * 0.78, leftPt[1] + sLift * 0.65, midPt[2] + pz * width * 0.78]
        const sRight: XYZ = [midPt[0] - px * width * 0.78, rightPt[1] + sLift * 0.65, midPt[2] - pz * width * 0.78]
        const sTip: XYZ = [wx + cos * len * 0.9, tipPt[1] + sLift * 0.6 + droop * 0.08, wz + sin * len * 0.9]
        b.face(snowCol, sRoot, sLeft, sRidge)
        b.face(snowShade, sRoot, sRidge, sRight)
        b.face(snowCol, sRidge, sLeft, sTip)
        b.face(snowShade, sRidge, sTip, sRight)
      }
    }
  }

  const tipX = x + leanX
  const tipZ = z + leanZ
  const tipColor = pick(topNeedle, rnd)
  const spray = snowy ? b.snowPineSpray : b.pineSpray
  if (spray) {
    for (let i = 0; i < 4; i++) {
      const a = startAngle + i * 1.571
      spray.call(
        b,
        tipColor,
        [tipX, y + h * 0.86, tipZ],
        [tipX + Math.sin(a) * h * 0.027, y + h * (0.97 + i * 0.014), tipZ + Math.cos(a) * h * 0.027],
        h * 0.046,
      )
    }
    return
  }
  b.tube(tipColor, [tipX, y + h * 0.94, tipZ], 0.01, h * 0.072, h * 0.16, 6)
  if (snowy) {
    b.tube(snowCol, [tipX, y + h * 0.96, tipZ], 0.01, h * 0.054, h * 0.12, 6)
  }
}
