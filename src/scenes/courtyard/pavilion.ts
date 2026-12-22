import { lanternRoof } from './lantern'
import { chimeEnamel } from './enamel'
import { steam } from '../../core/steam'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { budVase, fountainPen, leaf } from '../../core/props'
import { cushion, postFoot, pottery } from '../../core/details'
import { print } from '../../core/prints'
import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import { Model, brass, iron, oak, pine, type Point } from '../../core/model'
import { addFeedTray, feedTrayPos } from './feeding'
import { bridgeHeight, bridgePostZ, ground, upperTrailX } from './terrain'
import { GardenModel, cedar, darkWood, stone, stoneLight, straw, vermilion } from './timber'
import { buildWindNotes } from './windNotes'

export const lanternSwitchPos: Point = [2.45, 4.0, 5.25]
export const windChimePos: Point = [3.15, 6.2, -9.2]
export const teaTablePos: Point = [0, 4.28, -12.3]
const overlookX = upperTrailX(-50)
export const courtyardSeats: { position: Point; yaw: number; label: string; height?: number }[] = [
  { position: [-2.45, 4.28, -9.85], yaw: Math.PI, label: '在檐廊蒲团坐下', height: 1.17 },
  { position: [10.8, 4.0, -2.2], yaw: Math.PI * 0.5, label: '在池畔石凳坐下' },
  { position: [overlookX, ground(overlookX, -50.2), -50.2], yaw: -3.04, label: '在山坡观枫石凳坐下' },
]

function buildBambooFence(m: Model, colliders: ColliderSet, pts: [number, number][]) {
  const bamboo = 0x7b8750
  const post = 0x5c4632
  const tie = 0x302924
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i]
    const y = ground(x, z)
    m.tube(post, [x, y + 0.65, z], 0.065, 0.075, 1.45, 7)
    if (i > 0) {
      const [px, pz] = pts[i - 1]
      const py = ground(px, pz)
      const segLen = Math.hypot(x - px, z - pz)
      const rails = [0.35, 0.82, 1.24]
      for (const h of rails) {
        m.rod(bamboo, [px, py + h, pz], [x, y + h, z], 0.036, 0.036, 5)
      }
      // Vertical woven bamboo slats along the span.
      const slats = Math.max(2, Math.round(segLen / 0.34))
      for (let s = 1; s < slats; s++) {
        const f = s / slats
        const sx = px + (x - px) * f
        const sz = pz + (z - pz) * f
        const sy = ground(sx, sz)
        m.rod(s % 2 ? 0x89945a : 0x727e49, [sx, sy + 0.05, sz], [sx, sy + 1.28, sz], 0.022, 0.022, 5)
      }
      m.box(tie, [x, y + 1.24, z], [0.15, 0.05, 0.15])
      colliders.segment(px, pz, x, z, 0.32)
    }
  }
}

export function* buildCourtyardArchitecture(scene: T.Scene, colliders: ColliderSet) {
  const m = new GardenModel()
  const shade = new ContactShadows()
  const teaSteam = steam(scene, [
    [-0.18, 4.85, -12.14],
    [-0.48, 4.85, -12.1],
    [-0.255, 4.966, -12.36],
  ])
  const pillars: [number, number][] = []
  const glow = new Model()
  const tile = 0x374350
  const tileRib = 0x4a5867
  const shojiPaper = 0xfaefd4

  const lanternLights: T.PointLight[] = []
  const haloCoords: number[] = []

  // 1. Short decorative bamboo courtyard wings flanking only the Mountain Gate — NO enclosing cage!
  // Beyond the garden terrace, players roam freely across ~120m of autumn hillsides up to real rocky cliffs.
  buildBambooFence(m, colliders, [
    [-3.1, 21.5],
    [-8.8, 21.8],
    [-13.2, 19.6],
  ])
  buildBambooFence(m, colliders, [
    [3.1, 21.5],
    [8.8, 21.8],
    [13.2, 19.6],
  ])

  yield
  // 2. Traditional Mountain Gate (山门) at z = 21.5, with mortise beams, tile rows & plaque.
  const gateY = ground(0, 21.5)
  m.at([0, gateY, 21.5], 0, () => {
    for (const s of [-1, 1]) {
      m.box(stone, [s * 2.65, 0.1, 0], [0.72, 0.76, 0.72])
      shade.foot([s * 2.65, gateY, 21.5], 0.36, 0.36, 0.37, 0.56, 0, false, ground)
      shade.foot([s * 2.65, gateY + 0.48, 21.5], 0.28, 0.28, 0.08, 0.4)
      shade.foot([s * 2.65, gateY + 0.55, 21.5], 0.23, 0.23, 0.068, 0.5, 0, true)
      m.box(stoneLight, [s * 2.65, 0.5, 0], [0.56, 0.1, 0.56])
      m.tube(vermilion, [s * 2.65, 2.08, 0], 0.19, 0.22, 3.55, 10)
      m.tube(iron, [s * 2.65, 0.635, 0], 0.23, 0.236, 0.17)
      m.tube(brass, [s * 2.65, 0.723, 0], 0.231, 0.231, 0.018)
      m.tube(darkWood, [s * 2.65, 3.13, 0], 0.25, 0.21, 0.13)
      for (let k = 0; k < 3; k++) {
        m.box(
          k === 1 ? darkWood : vermilion,
          [s * (2.65 - k * 0.049), 3.49 + k * 0.093, 0],
          [0.64 + k * 0.28, 0.1, 0.44],
        )
      }
      for (const dz of [-0.82, 0.82]) {
        m.box(stone, [s * 2.65, 0.02, dz], [0.36, 0.6, 0.36])
        shade.foot([s * 2.65, gateY, 21.5 + dz], 0.18, 0.18, 0.27, 0.51, 0, false, ground)
        shade.foot([s * 2.65, gateY + 0.32, 21.5 + dz], 0.125, 0.125, 0.078, 0.48, 0, true)
        m.tube(darkWood, [s * 2.65, 1.48, dz], 0.11, 0.125, 2.5, 8)
      }
      m.box(darkWood, [s * 2.65, 2.48, 0], [0.16, 0.16, 1.9])
      m.box(darkWood, [s * 2.65, 1.25, 0], [0.12, 0.12, 1.75])
      colliders.box(s * 2.65, 21.5, 0.3, 0.9, 0)
    }
    m.box(vermilion, [0, 3.32, 0], [6.8, 0.26, 0.28])
    m.box(darkWood, [0, 3.82, 0], [7.4, 0.22, 0.34])
    for (const bx of [-1.6, 0, 1.6]) m.box(darkWood, [bx, 3.58, 0], [0.22, 0.36, 0.22])
    // Carved timber hanging plaque in the gate center.
    m.box(darkWood, [0, 3.52, 0.21], [1.18, 0.54, 0.08])
    m.box(0x2d241f, [0, 3.52, 0.24], [1.02, 0.38, 0.04])
    for (const s of [-1, 1]) {
      m.lump(brass, [s * 0.55, 3.52, 0.258], [0.023, 0.023, 0.012], undefined, 2)
    }
    // Multi-row ribbed tiled roof.
    const slope = 0.44
    const ang = Math.atan(slope)
    for (const s of [-1, 1]) {
      m.box(darkWood, [0, 4.24, s * 0.92], [7.7, 0.12, 2.2], [s * ang, 0, 0])
      for (let r = 0; r < 5; r++) {
        const f = (r + 0.5) / 5
        m.box(r % 2 ? tile : 0x2e3945, [0, 4.78 - f * 0.88, s * f * 1.9], [7.95, 0.12, 0.46], [s * ang, 0, 0])
      }
      for (let k = -9; k <= 9; k++) {
        m.box(tileRib, [k * 0.41, 4.38, s * 0.95], [0.06, 0.06, 2.24], [s * ang, 0, 0])
      }
    }
    m.rod(tileRib, [-4.12, 4.86, 0], [4.12, 4.86, 0], 0.15, 0.15, 8)
    for (const sx of [-4.05, 4.05]) m.box(tileRib, [sx, 4.98, 0], [0.2, 0.26, 0.2])
  })

  yield
  // 3. Arched Timber Footbridge spanning the pond (z: -7.4..4.7) with tight handrail colliders.
  print(scene, 'gate', [0, gateY + 3.52, 21.764], 1.01, 0.372)
  const planks = 36
  for (let i = 0; i < planks; i++) {
    const t = (i + 0.5) / planks
    const z = -7.4 + t * (4.7 - -7.4)
    const y = bridgeHeight(z)
    const slope = (bridgeHeight(z + 0.15) - bridgeHeight(z - 0.15)) / 0.3
    const pitch = Math.atan(slope)
    m.box(i % 2 ? cedar : 0x8c5b40, [0, y - 0.055, z], [3.44, 0.1, 0.33], [-pitch, 0, 0])
    for (const x of [-1.42, 1.42]) m.tube(0x483633, [x, y - 0.005, z], 0.023, 0.022, 0.007, 9, [-pitch, 0, 0])
  }
  for (const sx of [-1.62, 1.62]) {
    let prevTop: Point | undefined
    let prevMid: Point | undefined
    for (let i = 0; i <= 8; i++) {
      const z = bridgePostZ(sx, i)
      const y = bridgeHeight(z)
      m.box(darkWood, [sx, y + 0.44, z], [0.13, 0.96, 0.13])
      postFoot(m, [sx, y, z], 0.13)
      for (const h of [0.48, 0.85]) {
        m.box(0x77472e, [sx, y + h, z], [0.151, 0.109, 0.147])
        const inner = sx - 0.083 * Math.sign(sx)
        m.rod(brass, [sx, y + h, z], [inner, y + h, z], 0.024, 0.019, 8)
      }
      m.box(0x9b6633, [sx, y + 0.93, z], [0.16, 0.075, 0.16])
      m.tube(brass, [sx, y + 0.977, z], 0.065, 0.095, 0.03, 14)
      m.lump(brass, [sx, y + 1.019, z], [0.057, 0.063, 0.057], undefined, 2)
      if (i % 2 === 0 && i > 0 && i < 8) {
        m.tube(darkWood, [sx, y - 0.95, z], 0.12, 0.14, 1.9, 8)
      }
      const top: Point = [sx, y + 0.86, z]
      const mid: Point = [sx, y + 0.48, z]
      if (prevTop && prevMid) {
        if (sx > 0 && i === 5) {
          // A low sill beside the tray leaves the shoal in view. The deck
          // edge and the continuous collision rail stay in place.
          const u = feedTrayPos[2] - 0.31
          const h = bridgeHeight(u)
          m.box(darkWood, [sx, h + 0.43, u], [0.105, 0.91, 0.105])
          m.box(iron, [sx, h + 0.067, u], [0.13, 0.126, 0.13])
          m.box(brass, [sx, h + 0.85, u], [0.12, 0.065, 0.12])
          m.rod(vermilion, [sx, h + 0.86, u], top, 0.056, 0.056, 6)
          m.rod(oak, [sx, h + 0.48, u], mid, 0.038, 0.038, 6)
          const sill: Point = [sx, bridgeHeight(prevTop[2]) + 0.2, prevTop[2]]
          m.rod(vermilion, sill, [sx, h + 0.2, u], 0.056, 0.056, 6)
        } else {
          m.rod(vermilion, prevTop, top, 0.056, 0.056, 6)
          m.rod(oak, prevMid, mid, 0.038, 0.038, 6)
          for (const k of [0.13, 0.87]) {
            const p: Point = [sx, prevTop[1] + k * (top[1] - prevTop[1]), prevTop[2] + k * (top[2] - prevTop[2])]
            m.rod(darkWood, [sx, p[1] - 0.387, p[2]], [sx, p[1] - 0.029, p[2]], 0.021, 0.021)
            m.tube(brass, [sx, p[1] - 0.084, p[2]], 0.033, 0.031, 0.046)
            m.tube(brass, [sx, p[1] - 0.312, p[2]], 0.028, 0.03, 0.041)
          }
        }
      }
      prevTop = top
      prevMid = mid
    }
    colliders.segment(sx, -7.35, sx, 4.65, 0.28)
  }
  addFeedTray(m, scene)
  for (let j = 0; j < 32; j++) {
    const z = -7.07 + 11.38 * ((j * 0.618) % 1),
      x = (j % 2 ? -1 : 1) * (1.22 + 0.22 * Math.cos(j * 1.73))
    const p: Point = [x, bridgeHeight(z) + 0.009, z]
    for (let k = -2; k <= 2; k++)
      leaf(
        m,
        [0xd14421, 0xed8b2d, 0xe3af38][j % 3],
        p,
        j * 2 + 0.79 * k,
        0.079 - 0.012 * Math.abs(k),
        0.012,
        0.018,
      )
  }

  yield
  // 4. Open-air Hip-and-Gable Tea Pavilion (悬山茶亭) at (0, 4.28, -12.3).
  m.at([0, 4.28, -12.3], 0, () => {
    // Stone plinth + warm veranda planks.
    m.box(stone, [0, -0.36, 0], [9.15, 0.62, 7.55])
    const boards = teaTablePos[1] + 0.01
    shade.foot(teaTablePos, 4.575, 3.775, 0.48, 0.51, 0, false, ground)
    shade.foot([0, boards, -12.3], 1.79, 1.39, 0.11, 0.39)
    for (let i = 0; i < 20; i++) {
      m.box(i % 2 ? 0x9b6b48 : 0x8f6140, [0, -0.02, -3.55 + i * 0.37], [9.0, 0.06, 0.35])
    }
    // Two broad stone entry steps from bridge end to pavilion deck.
    m.box(stoneLight, [0, -0.14, 4.05], [3.65, 0.14, 0.56])
    m.box(stoneLight, [0, -0.26, 4.55], [3.75, 0.12, 0.56])

    // Six heavy cedar columns on stone plinths.
    for (const px of [-4.05, 4.05]) {
      for (const pz of [-3.25, 0, 3.25]) {
        m.box(stone, [px, 0.08, pz], [0.42, 0.16, 0.42])
        shade.foot([px, boards, -12.3 + pz], 0.21, 0.21, 0.264, 0.53)
        shade.foot([px, 4.44, -12.3 + pz], 0.165, 0.165, 0.07, 0.42, 0, true)
        m.tube(darkWood, [px, 1.68, pz], 0.145, 0.165, 3.25, 10)
        // Carved eave bracket arm.
        m.box(darkWood, [px, 3.12, pz], [0.68, 0.14, 0.68])
        colliders.circle(px, -12.3 + pz, 0.36)
        pillars.push([px, -12.3 + pz])
      }
    }
    for (const pz of [-3.25, 3.25]) m.box(darkWood, [0, 3.24, pz], [8.6, 0.22, 0.22])
    for (const px of [-4.05, 4.05]) m.box(darkWood, [px, 3.24, 0], [0.22, 0.22, 7.0])

    // North Shoji lattice screens (left & right wings) framing central open alcove & hanging scroll.
    for (const s of [-1, 1]) {
      m.box(darkWood, [s * 2.7, 0.36, -3.25], [2.46, 0.66, 0.12])
      m.box(shojiPaper, [s * 2.7, 1.88, -3.25], [2.36, 2.38, 0.04])
      for (let gx = 0; gx < 5; gx++) {
        m.box(darkWood, [s * (1.6 + gx * 0.55), 1.88, -3.25], [0.04, 2.42, 0.08])
      }
      for (let gy = 0; gy < 5; gy++) {
        m.box(darkWood, [s * 2.7, 0.92 + gy * 0.48, -3.25], [2.4, 0.04, 0.08])
      }
      colliders.segment(s * 1.45, -15.55, s * 4.05, -15.55, 0.28)
    }
    // Hanging ink-wash scroll (挂轴) on the left shoji inner frame.
    m.box(0xd9cfb6, [-2.7, 1.92, -3.18], [0.72, 1.45, 0.02])
    m.box(0xf4ecd4, [-2.7, 1.94, -3.165], [0.56, 1.12, 0.015])
    for (const s of [-1, 1]) {
      m.rod(brass, [-2.7 + s * 0.37, 1.18, -3.17], [-2.7 + s * 0.402, 1.18, -3.17], 0.029)
    }
    m.rod(darkWood, [-3.08, 1.18, -3.17], [-2.32, 1.18, -3.17], 0.025)
    m.rod(darkWood, [-3.08, 2.66, -3.17], [-2.32, 2.66, -3.17], 0.022)

    // East & west veranda wooden railings with vertical balusters (tight segment colliders).
    for (const px of [-4.05, 4.05]) {
      m.box(cedar, [px, 0.68, 0], [0.1, 0.08, 6.35])
      m.box(cedar, [px, 0.34, 0], [0.08, 0.06, 6.35])
      for (let i = -5; i <= 5; i++) {
        m.box(darkWood, [px, 0.34, i * 0.56], [0.05, 0.66, 0.05])
      }
      colliders.segment(px, -15.5, px, -9.05, 0.28)
    }

    // Sweeping dark-tiled pitched roof with exposed rafters & ribbed tile ridges.
    const slope = 0.45
    const ang = Math.atan(slope)
    const halfSpan = 5.0
    const rafterLen = Math.hypot(halfSpan, halfSpan * slope)
    for (const s of [-1, 1]) {
      const midY = 5.48 - halfSpan * 0.5 * slope
      m.box(darkWood, [0, midY - 0.13, s * halfSpan * 0.5], [10.6, 0.14, rafterLen], [s * ang, 0, 0])
      for (let row = 0; row < 9; row++) {
        const f = (row + 0.5) / 9
        const rz = s * f * halfSpan
        const ry = 5.48 - f * halfSpan * slope
        m.box(row % 2 ? tile : 0x2f3a46, [0, ry, rz], [10.85, 0.13, rafterLen / 9 + 0.04], [s * ang, 0, 0])
      }
      for (let k = -12; k <= 12; k++) {
        const x = k * 0.43
        m.rod(tileRib, [x, 5.55, 0], [x, 3.3, s * 5.12], 0.063, 0.079, 10)
        m.rod(0x68717a, [x, 3.3, s * 5.1], [x, 3.3, s * 5.136], 0.067, 0.067, 12)
      }
      m.box(tileRib, [0, 3.24, s * halfSpan], [11.05, 0.12, 0.18])
      for (let k = -8; k <= 8; k++)
        m.box(cedar, [k * 0.587, 4.13, s * 2.43], [0.088, 0.118, rafterLen - 0.12], [s * ang, 0, 0])
    }
    m.rod(tileRib, [-5.65, 5.58, 0], [5.65, 5.58, 0], 0.18, 0.18, 8)
    for (const sx of [-5.6, 5.6]) m.box(tileRib, [sx, 5.7, 0], [0.22, 0.34, 0.22])

    // Hanging warm paper lantern under the pavilion center beam.
    m.rod(iron, [0, 3.4, 0], [0, 2.75, 0], 0.018)
    m.tube(darkWood, [0, 2.72, 0], 0.16, 0.16, 0.06, 10)
    glow.at(teaTablePos, 0, () => {
      for (let i = -4; i <= 4; i++) {
        const r = (y: number) => 0.177 + 0.077 * Math.cos(y * 0.36)
        glow.tube(0xffdf9e, [0, 2.46 + i * 0.052, 0], r(i + 0.5), r(i - 0.5), 0.052, 24)
        if (i !== 4) m.tube(0xb37039, [0, 2.486 + i * 0.052, 0], r(i + 0.5) + 0.002, r(i + 0.5) + 0.002, 0.004, 24)
      }
    })
    m.tube(darkWood, [0, 2.2, 0], 0.14, 0.14, 0.05, 10)

    // Woven tatami mats, low cedar tea table, tetsubin kettle, matcha set & poetry slip.
    m.box(straw, [0, 0.042, 0], [3.4, 0.026, 2.6])
    m.box(0x375447, [0, 0.029, 0], [3.58, 0.038, 2.78])
    m.box(darkWood, [0, 0.42, 0], [1.65, 0.08, 1.05])
    m.box(oak, [0, 0.464, 0], [1.56, 0.014, 0.96])
    for (const s of [-1, 1]) {
      m.box(0xc89657, [s * 0.761, 0.472, 0], [0.005, 0.002, 0.922])
      m.box(0xc89657, [0, 0.472, s * 0.46], [1.525, 0.002, 0.005])
      m.box(cedar, [s * 0.691, 0.328, 0], [0.078, 0.106, 0.825])
      m.box(cedar, [0, 0.33, s * 0.4], [1.4, 0.107, 0.061])
      for (const x of [-0.698, 0.698]) m.rod(brass, [x, 0.329, s * 0.424], [x, 0.329, s * 0.453], 0.015)
    }
    budVase(m, [0.585, 0.472, -0.302], true)
    shade.add([0, 4.335, -12.3], 0.95, 0.635, 0.55)
    shade.add([-0.36, 4.751, -12.26], 0.384, 0.303, 0.56)
    shade.add([-0.46, 4.773, -12.36], 0.136, 0.119, 0.68, 0, true)
    shade.add([0.585, 4.752, -12.602], 0.094, 0.084, 0.57, 0, true)
    shade.add([0.36, 4.751, -12.25], 0.2, 0.24, 0.38, -0.18)
    shade.foot([-2.45, boards, -9.85], 0.54, 0.54, 0.115, 0.48, 0.08)
    shade.add([-2.45, 4.335, -9.85], 0.55, 0.55, 0.52, 0.08)
    for (let i = 0; i < 3; i++) {
      const root: Point = [0.644 - 0.041 * i, 0.474, 0.18 + 0.042 * i]
      for (let j = -2; j <= 2; j++)
        leaf(
          m,
          i === 0 ? 0xc84221 : 0xe79832,
          root,
          i * 1.51 + j * 0.59,
          0.051 - Math.abs(j) * 0.009,
          0.004,
          0.009,
        )
    }
    for (const lx of [-0.7, 0.7])
      for (const lz of [-0.4, 0.4]) {
        m.box(darkWood, [lx, 0.21, lz], [0.09, 0.42, 0.09])
        shade.foot([lx, 4.335, -12.3 + lz], 0.045, 0.045, 0.139, 0.65)
      }
    // Cast-iron tetsubin teapot, wooden tray & ceramic cups.
    m.box(cedar, [-0.36, 0.48, 0.04], [0.68, 0.025, 0.56])
    for (const s of [-1, 1]) {
      m.box(darkWood, [-0.36, 0.494, 0.04 + s * 0.275], [0.68, 0.018, 0.013])
      m.box(darkWood, [-0.36 + s * 0.336, 0.494, 0.04], [0.013, 0.018, 0.55])
    }
    m.lathe(
      0x374044,
      [-0.46, 0.493, -0.06],
      [
        [0.076, 0],
        [0.082, 0.008],
        [0.108, 0.022],
        [0.132, 0.059],
        [0.136, 0.086],
        [0.128, 0.107],
        [0.109, 0.145],
        [0.081, 0.16],
        [0.077, 0.172],
      ],
    )
    for (const h of [0.557, 0.572, 0.584]) m.tube(0x262e32, [-0.46, h, -0.06], 0.136, 0.137, 0.004, 24)
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12
      m.lump(
        0x596163,
        [-0.46 + 0.123 * Math.sin(a), 0.611, -0.06 + 0.123 * Math.cos(a)],
        [0.006, 0.005, 0.006],
        undefined,
        1,
      )
    }
    m.tube(iron, [-0.46, 0.668, -0.06], 0.08, 0.09, 0.02, 20)
    m.lump(brass, [-0.46, 0.691, -0.06], [0.024, 0.019, 0.024], undefined, 2)
    m.rod(iron, [-0.381, 0.574, -0.06], [-0.29, 0.625, -0.06], 0.046, 0.023)
    m.rod(iron, [-0.29, 0.625, -0.06], [-0.255, 0.681, -0.06], 0.023, 0.018)
    const handle = (i: number): Point => [
      -0.46 + 0.109 * Math.cos((i * Math.PI) / 14),
      0.612 + 0.202 * Math.sin((i * Math.PI) / 14),
      -0.06,
    ]
    for (let i = 0; i < 14; i++) m.rod(i > 4 && i < 9 ? cedar : iron, handle(i), handle(i + 1), 0.011)
    for (const [cx, cz] of [
      [-0.18, 0.16],
      [-0.48, 0.2],
    ]) {
      pottery(m, [cx, 0.495, cz], cx < -0.3 ? 0xf4debb : 0x5b9389, 0x82934b)
      shade.add([cx, 4.774, -12.3 + cz], 0.081, 0.084, 0.72, 0, true)
    }
    // Folded calligraphy slip with ink strokes & crimson seal.
    m.box(0xfff5dc, [0.36, 0.48, 0.05], [0.38, 0.014, 0.46], [0, -0.18, 0])

    fountainPen(m, [0.105, 0.471, 0.038], -0.19, 0x3d3028)
    m.box(0x324747, [0.296, 0.475, -0.311], [0.151, 0.012, 0.128], [0, 0.21, 0])
    m.box(0x552822, [0.296, 0.49, -0.311], [0.136, 0.022, 0.111], [0, 0.21, 0])
    m.box(vermilion, [0.296, 0.502, -0.311], [0.12, 0.004, 0.087], [0, 0.21, 0])
    m.lathe(
      0x415e5c,
      [0.398, 0.472, -0.311],
      [
        [0.027, 0],
        [0.027, 0.061],
        [0.033, 0.064],
        [0.029, 0.08],
        [0, 0.081],
      ],
      16,
    )

    // Pavilion veranda seat cushion facing the pond (local x = -2.45, z = +2.45).
    cushion(m, [-2.45, 0.12, 2.45], 0.08, [0.95, 0.16, 0.95], 0xa44736, 0xe0a45b)
    m.box(pine, [-2.45, 0.03, 2.45], [1.08, 0.05, 1.08], [0, 0.08, 0])
  })
  print(scene, 'scroll', [-2.7, 4.28 + 1.94, -12.3 - 3.154], 0.55, 1.112)
  print(scene, 'poem', [0.36, 4.28 + 0.489, -12.25], 0.376, 0.455, -0.18, true)
  // Exact OBB collider for tea table instead of giant circle.
  colliders.box(0, -12.3, 0.84, 0.54, 0)

  // Pondside stone bench on east bank & upper hillside maple-overlook stone bench!
  for (const seat of courtyardSeats.slice(1)) {
    shade.add(seat.position, 1.075, 0.414, 0.42, seat.yaw, false, ground)
    for (const x of [-0.62, 0.62])
      shade.foot(offsetPoint(seat.position, seat.yaw, x, 0), 0.14, 0.23, 0.205, 0.6, seat.yaw, false, ground)
    m.at(seat.position, seat.yaw, () => {
      m.box(stoneLight, [0, 0.44, 0], [1.95, 0.14, 0.62])
      m.box(stone, [-0.62, 0.2, 0], [0.28, 0.42, 0.46])
      m.box(stone, [0.62, 0.2, 0], [0.28, 0.42, 0.46])
    })
    colliders.box(seat.position[0], seat.position[2], 0.98, 0.34, seat.yaw)
  }

  yield
  // 5. Bamboo Shishi-Odoshi Water Basin (惊鹿水钵) on the west pond shore [-10.2, y, 0.4].
  const basinX = -10.2
  const basinZ = 0.4
  const basinY = ground(basinX, basinZ)
  m.at([basinX, basinY, basinZ], 0.3, () => {
    m.lathe(
      stone,
      [0, 0, 0],
      [
        [0.31, -0.04],
        [0.35, 0.028],
        [0.35, 0.108],
        [0.436, 0.23],
        [0.486, 0.396],
        [0.477, 0.49],
        [0.431, 0.516],
        [0.37, 0.51],
        [0.331, 0.486],
        [0.32, 0.354],
      ],
      26,
    )
    for (const r of [0.073, 0.146])
      m.curve(
        0x8eb4ac,
        Array.from({ length: 16 }, (_, i) => [
          -0.054 + Math.sin((i * Math.PI) / 8) * r,
          0.492,
          Math.cos((i * Math.PI) / 8) * r,
        ]),
        0.003,
        24,
        true,
      )
    for (let i = 0; i < 6; i++) {
      const a = -0.65 + 0.22 * i
      m.lump(0x677340, [0.433 * Math.sin(a), 0.503, 0.432 * Math.cos(a)], [0.068, 0.021, 0.046], [0, a, 0], 1)
    }
    m.tube(0x335351, [0, 0.47, 0], 0.34, 0.34, 0.04, 8)
    m.tube(0x658a42, [-0.58, 0.46, 0], 0.05, 0.055, 0.95, 6)
    m.rod(0x76994d, [-0.58, 0.86, 0], [-0.14, 0.74, 0], 0.036, 0.034, 6)
    // Water trickle ribbon.
    m.curve(
      0xa3cacf,
      [
        [-0.14, 0.74, 0],
        [-0.078, 0.694, 0],
        [-0.059, 0.618, 0],
        [-0.054, 0.489, 0],
      ],
      0.009,
      12,
    )
    for (const h of [0.18, 0.63, 0.82]) m.tube(0x536531, [-0.58, h, 0], 0.057, 0.059, 0.025, 14)
    for (const s of [-0.14, 0.14]) m.tube(0x5d7a3c, [-0.26, 0.32, s], 0.022, 0.024, 0.65, 5)
  })
  colliders.circle(basinX, basinZ, 0.72)

  // Rocking bamboo clapper arm for shishi-odoshi.
  const rocker = new T.Group()
  rocker.position.set(basinX - 0.22, basinY + 0.56, basinZ + 0.08)
  rocker.rotation.y = 0.3
  const rm = new Model(true)
  rm.rod(0x88a454, [-0.34, -0.04, 0], [0.36, 0.08, 0], 0.034, 0.034, 6)
  rm.build(rocker, true)
  scene.add(rocker)

  yield
  // 6. Carved mossy stone lanterns (石灯笼) with tight colliders.
  const lanternPositions: [number, number, boolean][] = [
    [2.45, 5.25, true],
    [-2.55, 5.15, false],
    [3.9, 17.8, true],
    [-4.1, 18.2, false],
    [-9.8, -5.8, true],
    [9.8, -6.2, true],
    [overlookX - 2.6, -49.5, true],
    [7.9, 11.34, false],
    [19.5, 10.08, false],
    [26.14, 5.56, false],
    [21.08, -1.91, true],
  ]
  for (const [lx, lz, addLight] of lanternPositions) {
    yield
    const ly = ground(lx, lz)
    shade.foot([lx, ly, lz], 0.487, 0.487, 0.41, 0.56, 0, true, ground)
    m.at([lx, ly, lz], 0, () => {
      m.lathe(
        stone,
        [0, 0, 0],
        [
          [0.494, -0.084],
          [0.484, 0.065],
          [0.461, 0.097],
          [0.446, 0.107],
          [0.428, 0.201],
          [0.39, 0.243],
          [0.297, 0.265],
          [0.25, 0.311],
          [0.217, 0.333],
        ],
        12,
      )
      m.lathe(
        stoneLight,
        [0, 0, 0],
        [
          [0.223, 0.302],
          [0.237, 0.336],
          [0.23, 0.372],
          [0.18, 0.414],
          [0.15, 0.941],
          [0.159, 1.025],
          [0.21, 1.085],
          [0.22, 1.1],
        ],
        12,
      )
      m.lathe(
        stone,
        [0, 0, 0],
        [
          [0.177, 1.059],
          [0.238, 1.086],
          [0.258, 1.13],
          [0.342, 1.169],
          [0.414, 1.21],
          [0.426, 1.267],
          [0.4, 1.296],
          [0.21, 1.313],
          [0, 1.313],
        ],
        12,
      )
      for (let j = 0; j < 5; j++) {
        const a = lx + j * 0.28
        m.lump(0x707946, [0.367 * Math.cos(a), 0.245, 0.367 * Math.sin(a)], [0.083, 0.028, 0.071], [0, a, 0], 1)
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        m.box(stone, [Math.cos(a) * 0.22, 1.52, Math.sin(a) * 0.22], [0.075, 0.42, 0.075])
      }
      glow.tube(0xffb451, [lx, ly + 1.511, lz], 0.151, 0.151, 0.338, 24)
      for (const [h, r, c] of [
        [1.411, 0.156, 0xffca72],
        [1.51, 0.161, 0xffe399],
        [1.61, 0.156, 0xffce74],
      ]) {
        glow.tube(c, [lx, ly + h, lz], r, r, 0.103, 24)
      }
      for (const h of [1.34, 1.668]) m.box(stone, [0, h, 0], [0.429, 0.047, 0.429])
      lanternRoof(m, lx)
      m.lathe(
        stoneLight,
        [0, 2.016, 0],
        [
          [0.139, 0],
          [0.137, 0.041],
          [0.086, 0.057],
          [0.104, 0.104],
          [0.095, 0.154],
          [0.058, 0.187],
          [0.02, 0.235],
          [0, 0.243],
        ],
        16,
      )
    })
    haloCoords.push(lx, ly + 1.52, lz)
    colliders.circle(lx, lz, 0.45)
    if (addLight) {
      const pt = new T.PointLight(0xffa94d, 4.5, 13, 1.55)
      pt.position.set(lx, ly + 1.6, lz)
      lanternLights.push(pt)
      scene.add(pt)
    }
  }
  const pavLight = new T.PointLight(0xffbc68, 5.2, 14, 1.45)
  pavLight.position.set(0, 6.72, -12.3)
  lanternLights.push(pavLight)
  scene.add(pavLight)
  haloCoords.push(0, 6.74, -12.3)

  yield
  // 7. Animated Hanging Glass Wind Chime under the south-east pavilion eave.
  const chimePivot = new T.Group()
  chimePivot.position.set(windChimePos[0], windChimePos[1] + 1.22, windChimePos[2])
  const cm = new Model(true)
  cm.curve(
    0x724b3c,
    [
      [0, 0, 0],
      [-0.01, -0.19, 0.011],
      [0.008, -0.37, 0],
      [0, -0.61, 0],
    ],
    0.007,
  )
  cm.lathe(
    brass,
    [0, -0.62, 0],
    [
      [0.056, 0],
      [0.052, 0.028],
      [0.024, 0.049],
      [0.011, 0.062],
    ],
    18,
  )
  cm.rod(0xb64231, [0, -0.595, 0], [0, -1.18, 0], 0.005)
  cm.lump(0xbc4b2b, [0, -0.874, 0], [0.034, 0.065, 0.034], undefined, 2)
  cm.tube(brass, [0, -0.932, 0], 0.021, 0.021, 0.015, 16)
  cm.lathe(
    0x397a7d,
    [0, -0.88, 0],
    [
      [0.138, 0.012],
      [0.153, 0],
      [0.162, 0.01],
      [0.159, 0.023],
      [0.15, 0.026],
    ],
    36,
  )
  const glass = new T.LatheGeometry(
    [
      [0.151, -0.862],
      [0.164, -0.815],
      [0.168, -0.769],
      [0.16, -0.72],
      [0.143, -0.677],
      [0.107, -0.64],
      [0.066, -0.615],
      [0.02, -0.608],
      [0, -0.608],
    ].map(([r, h]) => new T.Vector2(r, h)),
    36,
  )
  const shell = new T.Mesh(
    glass,
    new T.MeshPhongMaterial({
      color: 0x74cdd3,
      emissive: 0x245866,
      specular: 0xfff5e6,
      shininess: 65,
      transparent: true,
      opacity: 0.45,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  shell.name = 'chime-glass'
  chimePivot.add(shell)
  chimeEnamel(chimePivot, glass)
  cm.lathe(
    brass,
    [0, -0.88, 0],
    [
      [0.154, 0.001],
      [0.163, 0.005],
      [0.164, 0.009],
      [0.16, 0.012],
    ],
    36,
  )
  cm.curve(
    0xf6fff5,
    [
      [-0.104, -0.69, 0.1],
      [-0.133, -0.733, 0.099],
      [-0.14, -0.79, 0.098],
    ],
    0.005,
    8,
  )
  cm.build(chimePivot, false)
  const slip = new T.Group()
  slip.name = 'chime-paper'
  slip.position.y = -1.175
  const paper = new Model(true)
  paper.box(0xfff4d8, [0, -0.205, 0], [0.139, 0.44, 0.006])
  paper.box(vermilion, [0, -0.406, 0], [0.14, 0.027, 0.008])
  paper.rod(brass, [0, 0, -0.005], [0, 0, 0.005], 0.01)
  paper.build(slip, false)
  for (const s of [-1, 1]) print(slip, 'chime', [0, -0.197, s * 0.0045], 0.134, 0.38, s > 0 ? 0 : Math.PI)
  chimePivot.add(slip)
  scene.add(chimePivot)

  const windNotes = buildWindNotes(scene, m, glow, colliders)
  haloCoords.push(...windNotes.lamp)
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const halos = haloDots(haloCoords, 1.85, 0xffa642)
  yield
  m.mount(scene)
  shade.mount(scene)
  glow.build(scene, false, glowMat)
  scene.add(halos)

  let chimeSwing = 0

  return {
    pillars,
    lanternPositions,
    readWindNote: windNotes.read,
    ringChime() {
      chimeSwing = 0.46
    },
    update(dt: number, time: number, night: number, lanternsLit: boolean) {
      teaSteam(time)
      windNotes.update(dt, time)
      chimeSwing *= Math.exp(-1.1 * dt)
      const breeze = 0.055 * Math.sin(time * 1.4) + 0.03 * Math.cos(time * 2.7)
      chimePivot.rotation.z = breeze + chimeSwing * Math.sin(time * 7.5)
      chimePivot.rotation.x = 0.04 * Math.cos(time * 1.1) + chimeSwing * 0.4 * Math.cos(time * 6.2)

      slip.rotation.y = 0.39 * Math.cos(time * 1.62) + chimeSwing * Math.cos(time * 5.84)
      slip.rotation.z = -0.11 * Math.sin(time * 2.2) - chimeSwing * 0.62 * Math.sin(time * 7.5 - 0.69)
      slip.rotation.x = 0.158 * Math.sin(time * 1.74 + 0.25)
      // Gentle slow tilt cycle for the bamboo shishi-odoshi.
      const cycle = (time * 0.16) % 1
      rocker.rotation.z = cycle < 0.8 ? 0.18 - cycle * 0.15 : -0.45 * Math.sin(((cycle - 0.8) / 0.2) * Math.PI)

      halos.visible = lanternsLit
      glowMat.color.setScalar(lanternsLit ? 0.85 + night * 0.45 : 0.22 - night * 0.1)
      if (lanternsLit) {
        const flicker = 1 + 0.06 * Math.sin(time * 6.4) + 0.04 * Math.sin(time * 11.2)
        halos.material.opacity = (0.28 + night * 0.62) * flicker
        for (const l of lanternLights) l.intensity = (1.6 + night * 7.2) * flicker
      } else {
        for (const l of lanternLights) l.intensity = 0
      }
    },
  }
}
