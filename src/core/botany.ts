import * as T from 'three'
import { bark, type Model, type Point } from './model'

const snowCol = 0xeaf4fc
const winterBerryTones = [0xc92b1e, 0xdf3d26, 0xa81f1a, 0xd8472a, 0xb5251d]
export const winterBerryGlaze = new Set(winterBerryTones)
export const winterBarkWoods = new Set([bark, 0x6f4335, 0x734536, 0x7c4b39])

type Rnd = () => number

function lerpPt(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function quadPt(a: Point, b: Point, c: Point, t: number): Point {
  const u = 1 - t
  return [
    u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
    u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
    u * u * a[2] + 2 * u * t * b[2] + t * t * c[2],
  ]
}

/** Graceful arched blade with a central midrib fold (replaces flat rigid diamonds). */
export function archedLeaf(
  m: Model,
  tint: number,
  root: Point,
  angle: number,
  reach: number,
  rise: number,
  width: number,
) {
  const [x, y, z] = root
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const pt = (t: number, side: number, arch: number): Point => [
    x + c * reach * t - s * side * width,
    y + rise * t + arch,
    z + s * reach * t + c * side * width,
  ]
  const droop = Math.min(reach * 0.24, Math.max(0.018, rise * 0.38))
  const mid = pt(0.52, 0, droop * 0.82)
  const tip = pt(1, 0, -droop * 0.2)
  const fold = width * 0.26
  for (const k of [-1, 1]) {
    const edge = pt(0.48, k * 0.92, droop * 0.62 + fold)
    m.face(tint, root, mid, edge)
    m.face(tint, edge, mid, root)
    m.face(tint, mid, tip, edge)
    m.face(tint, edge, tip, mid)
  }
}

/** Delicate cupped wildflower bloom with alternating inner & outer petals and warm receptacle. */
export function cuppedBloom(m: Model, center: Point, r: number, tint: number, yaw: number) {
  const [x, y, z] = center
  const baseCol = new T.Color(tint)
  const innerCol = baseCol.clone().lerp(new T.Color(0xfff9ea), 0.28).getHex()
  const count = 6
  for (let k = 0; k < count; k++) {
    const a = yaw + (k * Math.PI * 2) / count
    const cos = Math.cos(a),
      sin = Math.sin(a)
    const p = (t: number, side: number, lift: number): Point => [
      x + r * (cos * t - sin * side),
      y + r * (lift + 0.14 * t * Math.sin(a + yaw)),
      z + r * (sin * t + cos * side),
    ]
    const mid = p(0.55, 0, 0.12)
    const l = p(0.58, -0.34, 0.24)
    const f = p(0.58, 0.34, 0.24)
    const tip = p(1.02, 0, 0.36)
    const col = k % 2 ? innerCol : tint
    m.face(col, center, mid, l)
    m.face(col, l, mid, center)
    m.face(col, center, f, mid)
    m.face(col, mid, f, center)
    m.face(col, mid, tip, l)
    m.face(col, l, tip, mid)
    m.face(col, mid, f, tip)
    m.face(col, tip, f, mid)
  }
  m.bead(0xe8a532, [x, y + r * 0.11, z], [r * 0.26, r * 0.17, r * 0.26], [0, yaw, 0], 0, 0.12)
}

/**
 * Handcrafted winterberry holly (北美冬青 / 红果枝) arching woody sprig:
 * slender multi-segment curving dark-bark twigs, curled evergreen bracts,
 * tight racemes of small glossy crimson berries (~1.1-1.5 cm radius), and soft snow pillows.
 */
export function addWinterberryTwig(
  m: Model,
  root: Point,
  reachX: number,
  height: number,
  reachZ: number,
  rng: Rnd,
  options: { dense?: boolean; snowCap?: boolean; leaves?: boolean; baseRadius?: number } = {},
) {
  const { dense = true, snowCap = true, leaves = true, baseRadius = 0.01 } = options
  const bow = 0.56 + rng() * 0.12
  const ctrl: Point = [root[0] + reachX * 0.34, root[1] + height * bow, root[2] + reachZ * 0.34]
  const tip: Point = [root[0] + reachX, root[1] + height, root[2] + reachZ]

  // Arching primary stem in 3 smooth tapered segments.
  const pts = [0, 0.35, 0.7, 1].map((t) => quadPt(root, ctrl, tip, t))
  const rads = [baseRadius, baseRadius * 0.74, baseRadius * 0.5, baseRadius * 0.28]
  for (let s = 0; s < 3; s++) {
    m.rod(s === 0 ? bark : 0x6f4335, pts[s], pts[s + 1], rads[s], rads[s + 1], 5)
  }

  // Secondary lateral twigs forking asymmetrically off the upper stem.
  const forkCount = dense ? 2 : 1
  const nodes: { anchor: Point; end: Point }[] = [{ anchor: pts[2], end: pts[3] }]
  const heading = Math.atan2(reachZ, reachX)
  for (let f = 0; f < forkCount; f++) {
    const side = f % 2 === 0 ? 1 : -1
    const t0 = 0.48 + f * 0.2
    const origin = quadPt(root, ctrl, tip, t0)
    const a = heading + side * (0.58 + rng() * 0.42)
    const span = (0.11 + rng() * 0.1) * Math.min(1.2, Math.max(0.55, height / 0.55))
    const lift = span * (0.68 + rng() * 0.38)
    const subTip: Point = [origin[0] + Math.cos(a) * span, origin[1] + lift, origin[2] + Math.sin(a) * span]
    const subMid = lerpPt(origin, subTip, 0.52)
    subMid[1] += span * 0.12
    m.rod(0x734536, origin, subMid, rads[1] * 0.72, rads[2] * 0.65, 4)
    m.rod(0x7c4b39, subMid, subTip, rads[2] * 0.65, rads[3] * 0.7, 4)
    nodes.push({ anchor: subMid, end: subTip })
  }

  // Small dark evergreen winter leaves nestled near the lower forks.
  if (leaves) {
    const leafCount = dense ? 3 : 2
    for (let l = 0; l < leafCount; l++) {
      const t = 0.24 + l * 0.18
      const base = quadPt(root, ctrl, tip, t)
      const a = heading + (l % 2 ? 1 : -1) * (1.1 + rng() * 0.55)
      archedLeaf(
        m,
        l % 2 ? 0x264b43 : 0x345e52,
        base,
        a,
        0.068 + rng() * 0.036,
        0.015 + rng() * 0.028,
        0.015 + rng() * 0.006,
      )
    }
  }

  // Tight clusters of small glossy ruby/crimson winterberries along the upper shoots.
  for (const [idx, node] of nodes.entries()) {
    const berries = dense ? (idx === 0 ? 5 : 3) : idx === 0 ? 4 : 2
    for (let k = 0; k < berries; k++) {
      const frac = 0.38 + (k / Math.max(1, berries - 1)) * 0.62
      const stemPt = lerpPt(node.anchor, node.end, frac)
      const a = heading + k * 2.399 + idx * 1.4
      const dist = 0.012 + rng() * 0.01
      const r = 0.0105 + rng() * 0.0038
      const pos: Point = [
        stemPt[0] + Math.cos(a) * dist,
        stemPt[1] + (rng() - 0.38) * 0.012,
        stemPt[2] + Math.sin(a) * dist,
      ]
      m.rod(0x5d362b, stemPt, pos, 0.0022, 0.0018, 3)
      const col = winterBerryTones[(k + idx + Math.floor(rng() * 3)) % winterBerryTones.length]
      m.bead(col, pos, [r, r * 1.06, r], [0, a, 0], 0, 0.16)
    }
  }

  // Soft snow pillow resting naturally in the upper fork, never a flat disc floating on berries.
  if (snowCap) {
    const cushion = lerpPt(pts[2], pts[3], 0.45)
    m.bead(
      snowCol,
      [cushion[0], cushion[1] + 0.014, cushion[2]],
      [0.032 + rng() * 0.012, 0.013 + rng() * 0.005, 0.028 + rng() * 0.01],
      [0.12, heading, -0.08],
      0,
      0.1,
    )
  }
}

/** Smooth sculpted snow cushion / pillow for twig bases, boulders & lanterns. */
export function snowPillow(m: Model, p: Point, radii: Point, rot: Point = [0, 0, 0]) {
  m.bead(snowCol, p, radii, rot, 0, 0.1)
}
