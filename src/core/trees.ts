import type { Batch, XYZ } from './shapes'

type Rnd = () => number

const pick = (arr: number[], rnd: Rnd) => arr[Math.floor(rnd() * arr.length)]

/** Flared roots + subtly curved 2-segment trunk so trees grow organically out of slopes. */
function buildRootedTrunk(
  b: Batch,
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
): { mid: XYZ; top: XYZ } {
  if (detailed) {
    const rootBaseAngle = rnd() * Math.PI * 2
    for (let i = 0; i < 4; i++) {
      const a = rootBaseAngle + (i * Math.PI) / 2 + (rnd() - 0.5) * 0.45
      const spread = baseR * (2.3 + rnd() * 0.9)
      b.rod(
        barkDark,
        [x + Math.cos(a) * spread, y - 0.34, z + Math.sin(a) * spread],
        [x + Math.cos(a) * baseR * 0.35, y + h * 0.14, z + Math.sin(a) * baseR * 0.35],
        baseR * 0.46,
        baseR * 0.28,
        5,
      )
    }
  }
  const mid: XYZ = [x + leanX * 0.42, y + h * 0.48, z + leanZ * 0.42]
  const top: XYZ = [x + leanX, y + h, z + leanZ]
  b.rod(barkDark, [x, y - 0.32, z], mid, baseR, baseR * 0.68, detailed ? 7 : 5)
  b.rod(barkMid, mid, top, baseR * 0.68, topR, detailed ? 6 : 5)
  return { mid, top }
}

/**
 * Adds a delicate multi-scale organic foliage sub-cluster (1 shaded core + 3-4 smaller
 * irregular offset leaf puffs + angled faceted leaf sprigs) so canopies feel airy & feathery
 * rather than big blocky dodecahedron spheres.
 */
function addLeafCluster(
  b: Batch,
  cx: number,
  cy: number,
  cz: number,
  scale: number,
  flatten: number,
  shadeCols: number[],
  midCols: number[],
  sunCols: number[],
  rnd: Rnd,
  detailed: boolean,
) {
  // Inner core tuft (slightly darker for volumetric self-shadow depth).
  b.lump(
    pick(shadeCols, rnd),
    [cx, cy - scale * 0.12 * flatten, cz],
    [scale * 0.88, scale * 0.72 * flatten, scale * 0.84],
    [0.08, rnd() * 6.28, 0.08],
    0,
    0.34,
  )
  const satellites = detailed ? 4 : 2
  const a0 = rnd() * Math.PI * 2
  for (let i = 0; i < satellites; i++) {
    const a = a0 + (i * Math.PI * 2) / satellites + (rnd() - 0.5) * 0.5
    const dist = scale * (0.48 + rnd() * 0.32)
    const lift = scale * (0.12 + (i % 2) * 0.22 + (rnd() - 0.3) * 0.14) * flatten
    const r = scale * (0.48 + rnd() * 0.26)
    const col = i === 0 ? pick(midCols, rnd) : i >= satellites - 1 ? pick(sunCols, rnd) : pick(midCols, rnd)
    b.lump(
      col,
      [cx + Math.cos(a) * dist, cy + lift, cz + Math.sin(a) * dist],
      [r * 1.12, r * 0.78 * flatten, r * 0.96],
      [0.12 * (rnd() - 0.5), a, 0.12 * (rnd() - 0.5)],
      0,
      0.3,
    )
  }
  if (detailed) {
    // Crisp sunlit outer leaf sprigs breaking the silhouette edge into delicate foliage tips.
    for (let s = 0; s < 3; s++) {
      const a = rnd() * Math.PI * 2
      const dist = scale * (0.72 + rnd() * 0.35)
      const sx = cx + Math.cos(a) * dist
      const sy = cy + (rnd() - 0.2) * scale * 0.45 * flatten
      const sz = cz + Math.sin(a) * dist
      const leafSize = scale * (0.3 + rnd() * 0.18)
      const cos = Math.cos(a),
        sin = Math.sin(a)
      const p0: XYZ = [sx - cos * leafSize * 0.4, sy - leafSize * 0.12, sz - sin * leafSize * 0.4]
      const p1: XYZ = [sx + cos * leafSize * 0.85, sy + leafSize * 0.2, sz + sin * leafSize * 0.85]
      const p2: XYZ = [sx - sin * leafSize * 0.55, sy + leafSize * 0.1, sz + cos * leafSize * 0.55]
      const p3: XYZ = [sx + sin * leafSize * 0.55, sy - leafSize * 0.08, sz - cos * leafSize * 0.55]
      const col = pick(sunCols, rnd)
      b.face(col, p0, p1, p2)
      b.face(pick(midCols, rnd), p0, p3, p1)
    }
  }
}

/**
 * Refined Broadleaf Tree (used for coastal island & alpine meadow broadleaves):
 * Multi-forked branches carrying airy, small-faceted overlapping leaf clusters with sky gaps.
 */
export function buildBroadleafTree(
  b: Batch,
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
  const { mid, top } = buildRootedTrunk(
    b,
    x,
    y,
    z,
    h * 0.54,
    h * 0.052,
    h * 0.024,
    leanX,
    leanZ,
    0x573d2e,
    0x6d4e3a,
    rnd,
    detailed,
  )

  const limbs = detailed ? 6 : 4
  const a0 = rnd() * Math.PI * 2
  for (let k = 0; k < limbs; k++) {
    const a = a0 + k * 2.399 + (rnd() - 0.5) * 0.25
    const reach = h * (0.19 + rnd() * 0.16)
    const rise = h * (0.16 + (k % 3) * 0.09 + rnd() * 0.06)
    const start: XYZ = k < 2 ? [mid[0], y + h * 0.36, mid[2]] : top
    const elbow: XYZ = [
      start[0] + Math.cos(a) * reach * 0.58,
      start[1] + rise * 0.62,
      start[2] + Math.sin(a) * reach * 0.58,
    ]
    const tip: XYZ = [start[0] + Math.cos(a) * reach + leanX * 0.15, start[1] + rise, start[2] + Math.sin(a) * reach]
    b.rod(0x6b4b38, start, elbow, h * 0.023, h * 0.014, 5)
    if (detailed) b.rod(0x785640, elbow, tip, h * 0.014, h * 0.008, 4)

    const scale = h * (0.155 + rnd() * 0.055)
    addLeafCluster(b, tip[0], tip[1], tip[2], scale, 0.82, shadeCols, midCols, sunCols, rnd, detailed)
  }
  // Upper sunlit crown cluster uniting the canopy organically.
  addLeafCluster(
    b,
    top[0] + leanX * 0.22,
    y + h * 0.86,
    top[2] + leanZ * 0.18,
    h * 0.18,
    0.78,
    midCols,
    sunCols,
    sunCols,
    rnd,
    detailed,
  )
}

/**
 * Natural Coastal Cypress / Tapered Cedar (柏树 / 山杉):
 * Replaces stacked vertical sausages with sculpted flame-shaped swirling foliage whorls.
 */
export function buildCypressTree(
  b: Batch,
  x: number,
  y: number,
  z: number,
  h: number,
  rnd: Rnd,
  detailed = true,
) {
  const darkCols = [0x1c453c, 0x225144, 0x285b4a]
  const brightCols = [0x366f4d, 0x48804e, 0x568d50]
  const leanX = (rnd() - 0.5) * h * 0.05
  const leanZ = (rnd() - 0.5) * h * 0.05
  buildRootedTrunk(b, x, y, z, h * 0.78, h * 0.042, h * 0.012, leanX, leanZ, 0x4c362a, 0x5c4133, rnd, detailed)

  const tiers = detailed ? 6 : 4
  const a0 = rnd() * Math.PI * 2
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1)
    // Classic slender flame taper profile: widest at ~28% height, gracefully narrowing to spire tip.
    const profile = Math.sin(Math.pow(f, 0.72) * Math.PI * 0.88 + 0.28) * (1 - f * 0.58)
    const ty = y + h * (0.24 + f * 0.66)
    const tx = x + leanX * f
    const tz = z + leanZ * f
    const puffs = t === tiers - 1 ? 1 : detailed ? 4 : 3
    for (let j = 0; j < puffs; j++) {
      const a = a0 + (j * Math.PI * 2) / puffs + t * 1.15
      const off = puffs === 1 ? 0 : h * 0.068 * profile
      const r = h * (0.095 + 0.075 * profile) * (0.85 + rnd() * 0.28)
      const col = f > 0.55 || j === 0 ? pick(brightCols, rnd) : pick(darkCols, rnd)
      b.lump(
        col,
        [tx + Math.cos(a) * off, ty + (rnd() - 0.4) * h * 0.03, tz + Math.sin(a) * off],
        [r * 0.9, r * (1.28 + f * 0.35), r * 0.88],
        [0.08 * Math.sin(a), a, -0.08 * Math.cos(a)],
        0,
        0.38,
      )
    }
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
  const { top: fork } = buildRootedTrunk(
    b,
    x,
    y,
    z,
    h * 0.4,
    h * 0.052,
    h * 0.028,
    leanX * 0.55,
    leanZ * 0.55,
    0x463229,
    0x583f33,
    rnd,
    detailed,
  )

  const limbs = detailed ? 6 : 4
  const a0 = rnd() * Math.PI * 2
  for (let i = 0; i < limbs; i++) {
    const a = a0 + i * 2.399 + (rnd() - 0.5) * 0.28
    const reach = h * (0.24 + rnd() * 0.18)
    const rise = h * (0.16 + (i % 3) * 0.11 + rnd() * 0.07)
    const elbow: XYZ = [
      fork[0] + Math.cos(a) * reach * 0.58,
      fork[1] + rise * 0.62,
      fork[2] + Math.sin(a) * reach * 0.58,
    ]
    const tip: XYZ = [fork[0] + Math.cos(a) * reach, fork[1] + rise, fork[2] + Math.sin(a) * reach]
    b.rod(0x553d31, fork, elbow, h * 0.023, h * 0.014, 5)
    b.rod(0x63483a, elbow, tip, h * 0.014, h * 0.007, 4)

    const scale = h * (0.165 + rnd() * 0.05)
    addLeafCluster(b, tip[0], tip[1], tip[2], scale, 0.56, shadeCols, midCols, sunCols, rnd, detailed)
  }
  addLeafCluster(
    b,
    fork[0] + leanX * 0.28,
    y + h * 0.84,
    fork[2] + leanZ * 0.28,
    h * 0.19,
    0.58,
    midCols,
    sunCols,
    sunCols,
    rnd,
    detailed,
  )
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
  const { top } = buildRootedTrunk(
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
  )

  const limbs = detailed ? 7 : 4
  const a0 = rnd() * Math.PI * 2
  for (let k = 0; k < limbs; k++) {
    const f = k / Math.max(1, limbs - 1)
    const a = a0 + k * 2.399
    const branchY = y + h * (0.36 + f * 0.44)
    const reach = h * (0.22 - f * 0.12) * (0.85 + rnd() * 0.3)
    const bx = x + leanX * (0.4 + f * 0.5)
    const bz = z + leanZ * (0.4 + f * 0.5)
    const px = bx + Math.cos(a) * reach
    const pz = bz + Math.sin(a) * reach
    const py = branchY + reach * 0.46
    b.rod(0x634d3b, [bx, branchY - h * 0.06, bz], [px, py, pz], h * 0.019 * (1 - f * 0.45), h * 0.008, 4)
    const scale = h * (0.155 - f * 0.045) * (0.88 + rnd() * 0.25)
    addLeafCluster(b, px, py, pz, scale, 0.78, shadeGold, midGold, tipGold, rnd, detailed)
  }
  addLeafCluster(b, top[0], top[1] + h * 0.16, top[2], h * 0.13, 0.85, midGold, tipGold, tipGold, rnd, detailed)
}

/**
 * Organic Conifer / Snow-Laden Spruce (松柏 / 挂雪云杉):
 * 7 staggered whorls of 3D faceted drooping radial pine bough fronds around a solid inner core,
 * with sculpted snow blankets clinging naturally to the upper faceted ridges in winter.
 */
export function buildSpruceTree(
  b: Batch,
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
  buildRootedTrunk(b, x, y, z, h * 0.86, h * 0.044, h * 0.01, leanX, leanZ, 0x453128, 0x553d31, rnd, detailed)

  const whorls = detailed ? 7 : 5
  const startAngle = rnd() * Math.PI * 2
  for (let w = 0; w < whorls; w++) {
    const f = w / (whorls - 1)
    const wy = y + h * (0.2 + f * 0.68)
    const wx = x + leanX * (0.2 + f * 0.72)
    const wz = z + leanZ * (0.2 + f * 0.72)
    const spread = h * (0.3 * (1 - f * 0.74) + 0.03)
    const droop = spread * (0.42 + (1 - f) * 0.2)
    const boughs = w >= whorls - 2 ? 4 : detailed ? 6 : 5

    const coreR = spread * 0.5
    b.lump(pick(deepNeedle, rnd), [wx, wy - droop * 0.14, wz], [coreR, h * 0.1, coreR], [0, w * 1.1, 0], 0, 0.3)

    for (let j = 0; j < boughs; j++) {
      const a = startAngle + (j * Math.PI * 2) / boughs + w * 0.72 + (rnd() - 0.5) * 0.26
      const len = spread * (0.82 + rnd() * 0.36)
      const width = len * (0.37 + rnd() * 0.14)
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      const px = -sin
      const pz = cos

      const rootPt: XYZ = [wx + cos * coreR * 0.22, wy + h * 0.04, wz + sin * coreR * 0.22]
      const tipPt: XYZ = [wx + cos * len, wy - droop * (0.85 + rnd() * 0.3), wz + sin * len]
      const midPt: XYZ = [wx + cos * len * 0.55, wy - droop * 0.26, wz + sin * len * 0.55]
      const leftPt: XYZ = [midPt[0] + px * width, midPt[1] - droop * 0.2, midPt[2] + pz * width]
      const rightPt: XYZ = [midPt[0] - px * width, midPt[1] - droop * 0.2, midPt[2] - pz * width]
      const ridgePt: XYZ = [midPt[0], midPt[1] + h * (0.042 - f * 0.014), midPt[2]]
      const bellyPt: XYZ = [midPt[0], midPt[1] - h * 0.032, midPt[2]]

      const topC = pick(topNeedle, rnd)
      const botC = pick(deepNeedle, rnd)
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
        const sLeft: XYZ = [
          midPt[0] + px * width * 0.78,
          leftPt[1] + sLift * 0.65,
          midPt[2] + pz * width * 0.78,
        ]
        const sRight: XYZ = [
          midPt[0] - px * width * 0.78,
          rightPt[1] + sLift * 0.65,
          midPt[2] - pz * width * 0.78,
        ]
        const sTip: XYZ = [
          wx + cos * len * 0.9,
          tipPt[1] + sLift * 0.6 + droop * 0.08,
          wz + sin * len * 0.9,
        ]
        b.face(snowCol, sRoot, sLeft, sRidge)
        b.face(snowShade, sRoot, sRidge, sRight)
        b.face(snowCol, sRidge, sLeft, sTip)
        b.face(snowShade, sRidge, sTip, sRight)
      }
    }
  }

  const tipX = x + leanX
  const tipZ = z + leanZ
  b.tube(pick(topNeedle, rnd), [tipX, y + h * 0.94, tipZ], 0.01, h * 0.072, h * 0.16, 6)
  if (snowy) {
    b.tube(snowCol, [tipX, y + h * 0.96, tipZ], 0.01, h * 0.054, h * 0.12, 6)
  }
}
