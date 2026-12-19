import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { bridgeHeight, ground, upperTrailX } from './terrain'

export const lanternSwitchPos: Point = [2.45, 4.0, 5.25]
export const windChimePos: Point = [3.15, 6.2, -9.2]
export const teaTablePos: Point = [0, 4.28, -12.3]
const overlookX = upperTrailX(-50)
export const courtyardSeats: { position: Point; yaw: number; label: string }[] = [
  { position: [-2.45, 4.28, -9.85], yaw: Math.PI, label: '在檐廊蒲团坐下' },
  { position: [10.8, 4.0, -2.2], yaw: Math.PI * 0.5, label: '在池畔石凳坐下' },
  { position: [overlookX, ground(overlookX, -50.2), -50.2], yaw: Math.PI, label: '在山坡观枫石凳坐下' },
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

export function buildCourtyardArchitecture(scene: T.Scene, colliders: ColliderSet) {
  const m = new Model()
  const glow = new Model()
  const darkWood = 0x4d3227
  const cedar = 0x7c4e36
  const tile = 0x374350
  const tileRib = 0x4a5867
  const stone = 0x84837c
  const stoneLight = 0x9f9d93
  const vermilion = 0xb5442d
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

  // 2. Traditional Mountain Gate (山门) at z = 21.5, with mortise beams, tile rows & plaque.
  const gateY = ground(0, 21.5)
  m.at([0, gateY, 21.5], 0, () => {
    for (const s of [-1, 1]) {
      m.box(stone, [s * 2.65, 0.24, 0], [0.72, 0.48, 0.72])
      m.box(stoneLight, [s * 2.65, 0.5, 0], [0.56, 0.1, 0.56])
      m.tube(vermilion, [s * 2.65, 2.08, 0], 0.19, 0.22, 3.55, 10)
      for (const dz of [-0.82, 0.82]) {
        m.box(stone, [s * 2.65, 0.16, dz], [0.36, 0.32, 0.36])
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
    m.box(brass, [0, 3.52, 0.265], [0.12, 0.2, 0.01])
    m.box(brass, [-0.26, 3.52, 0.265], [0.12, 0.2, 0.01])
    m.box(brass, [0.26, 3.52, 0.265], [0.12, 0.2, 0.01])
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

  // 3. Arched Timber Footbridge spanning the pond (z: -7.4..4.7) with tight handrail colliders.
  const planks = 36
  for (let i = 0; i < planks; i++) {
    const t = (i + 0.5) / planks
    const z = -7.4 + t * (4.7 - -7.4)
    const y = bridgeHeight(z)
    const slope = (bridgeHeight(z + 0.15) - bridgeHeight(z - 0.15)) / 0.3
    const pitch = Math.atan(slope)
    m.box(i % 2 ? cedar : 0x8c5b40, [0, y - 0.055, z], [3.44, 0.1, 0.31], [-pitch, 0, 0])
  }
  for (const sx of [-1.62, 1.62]) {
    let prevTop: Point | undefined
    let prevMid: Point | undefined
    for (let i = 0; i <= 8; i++) {
      const z = -7.4 + (i * (4.7 - -7.4)) / 8
      const y = bridgeHeight(z)
      m.box(darkWood, [sx, y + 0.44, z], [0.13, 0.96, 0.13])
      m.box(brass, [sx, y + 0.94, z], [0.16, 0.1, 0.16])
      if (i % 2 === 0 && i > 0 && i < 8) {
        m.tube(darkWood, [sx, y - 0.95, z], 0.12, 0.14, 1.9, 8)
      }
      const top: Point = [sx, y + 0.86, z]
      const mid: Point = [sx, y + 0.48, z]
      if (prevTop && prevMid) {
        m.rod(vermilion, prevTop, top, 0.056, 0.056, 6)
        m.rod(oak, prevMid, mid, 0.038, 0.038, 6)
      }
      prevTop = top
      prevMid = mid
    }
    colliders.segment(sx, -7.35, sx, 4.65, 0.28)
  }

  // 4. Open-air Hip-and-Gable Tea Pavilion (悬山茶亭) at (0, 4.28, -12.3).
  m.at([0, 4.28, -12.3], 0, () => {
    // Stone plinth + warm veranda planks.
    m.box(stone, [0, -0.36, 0], [9.15, 0.62, 7.55])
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
        m.tube(darkWood, [px, 1.68, pz], 0.145, 0.165, 3.25, 10)
        // Carved eave bracket arm.
        m.box(darkWood, [px, 3.12, pz], [0.68, 0.14, 0.68])
        colliders.circle(px, -12.3 + pz, 0.36)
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
    m.lump(0x525a60, [-2.75, 1.72, -3.15], [0.22, 0.18, 0.01], [0, 0, 0], 0, 0.1)
    m.lump(0xc93b29, [-2.58, 2.02, -3.15], [0.14, 0.08, 0.01], [0, 0, 0], 0, 0.1)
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
        m.box(tileRib, [k * 0.43, midY + 0.06, s * halfSpan * 0.5], [0.055, 0.055, rafterLen], [s * ang, 0, 0])
      }
      m.box(tileRib, [0, 3.24, s * halfSpan], [11.05, 0.12, 0.18])
    }
    m.rod(tileRib, [-5.65, 5.58, 0], [5.65, 5.58, 0], 0.18, 0.18, 8)
    for (const sx of [-5.6, 5.6]) m.box(tileRib, [sx, 5.7, 0], [0.22, 0.34, 0.22])

    // Hanging warm paper lantern under the pavilion center beam.
    m.rod(iron, [0, 3.4, 0], [0, 2.75, 0], 0.018)
    m.tube(darkWood, [0, 2.72, 0], 0.16, 0.16, 0.06, 10)
    glow.lump(0xffe19c, [0, 2.46, 0], [0.22, 0.27, 0.22], [0, 0, 0], 1, 0.06)
    m.tube(darkWood, [0, 2.2, 0], 0.14, 0.14, 0.05, 10)

    // Woven tatami mats, low cedar tea table, tetsubin kettle, matcha set & poetry slip.
    m.box(0xbca978, [0, 0.025, 0], [3.5, 0.04, 2.7])
    m.box(0x375447, [0, 0.032, 0], [3.58, 0.032, 2.78])
    m.box(darkWood, [0, 0.42, 0], [1.65, 0.08, 1.05])
    m.box(oak, [0, 0.464, 0], [1.56, 0.014, 0.96])
    for (const lx of [-0.7, 0.7])
      for (const lz of [-0.4, 0.4]) m.box(darkWood, [lx, 0.21, lz], [0.09, 0.42, 0.09])
    // Cast-iron tetsubin teapot, wooden tray & ceramic cups.
    m.box(cedar, [-0.36, 0.48, 0.04], [0.68, 0.025, 0.56])
    m.lump(0x3a4045, [-0.46, 0.56, -0.06], [0.13, 0.1, 0.13], [0, 0, 0], 1, 0.1)
    m.tube(0x886246, [-0.46, 0.67, -0.06], 0.045, 0.045, 0.035, 8)
    m.rod(iron, [-0.54, 0.63, -0.06], [-0.38, 0.63, -0.06], 0.014)
    for (const [cx, cz] of [
      [-0.18, 0.16],
      [-0.48, 0.2],
    ]) {
      m.tube(0xded2bc, [cx, 0.525, cz], 0.054, 0.04, 0.075, 10)
      m.tube(0x6c884a, [cx, 0.556, cz], 0.046, 0.046, 0.01, 10)
    }
    // Folded calligraphy slip with ink strokes & crimson seal.
    m.box(0xfff5dc, [0.36, 0.48, 0.05], [0.38, 0.014, 0.46], [0, -0.18, 0])
    for (let ln = 0; ln < 4; ln++) {
      m.box(0x52453b, [0.24 + ln * 0.065, 0.489, 0.04], [0.009, 0.003, 0.28], [0, -0.18, 0])
    }
    m.box(vermilion, [0.48, 0.49, 0.17], [0.048, 0.005, 0.048], [0, -0.18, 0])
    m.rod(iron, [0.13, 0.488, -0.11], [0.13, 0.488, 0.2], 0.014)

    // Pavilion veranda seat cushion facing the pond (local x = -2.45, z = +2.45).
    m.box(0x8e3a32, [-2.45, 0.095, 2.45], [0.95, 0.12, 0.95], [0, 0.08, 0])
    m.box(pine, [-2.45, 0.03, 2.45], [1.08, 0.05, 1.08], [0, 0.08, 0])
  })
  // Exact OBB collider for tea table instead of giant circle.
  colliders.box(0, -12.3, 0.84, 0.54, 0)

  // Pondside stone bench on east bank & upper hillside maple-overlook stone bench!
  for (const seat of courtyardSeats.slice(1)) {
    m.at(seat.position, seat.yaw, () => {
      m.box(stoneLight, [0, 0.44, 0], [1.95, 0.14, 0.62])
      m.box(stone, [-0.62, 0.2, 0], [0.28, 0.42, 0.46])
      m.box(stone, [0.62, 0.2, 0], [0.28, 0.42, 0.46])
    })
    colliders.box(seat.position[0], seat.position[2], 0.98, 0.34, seat.yaw)
  }

  // 5. Bamboo Shishi-Odoshi Water Basin (惊鹿水钵) on the west pond shore [-10.2, y, 0.4].
  const basinX = -10.2
  const basinZ = 0.4
  const basinY = ground(basinX, basinZ)
  m.at([basinX, basinY, basinZ], 0.3, () => {
    m.tube(stone, [0, 0.24, 0], 0.48, 0.42, 0.48, 8)
    m.tube(0x335351, [0, 0.47, 0], 0.34, 0.34, 0.04, 8)
    m.tube(0x658a42, [-0.58, 0.46, 0], 0.05, 0.055, 0.95, 6)
    m.rod(0x76994d, [-0.58, 0.86, 0], [-0.14, 0.74, 0], 0.036, 0.034, 6)
    // Water trickle ribbon.
    m.rod(0xcbe8f0, [-0.12, 0.72, 0], [-0.04, 0.47, 0], 0.016, 0.022, 5)
    for (const s of [-0.14, 0.14]) m.tube(0x5d7a3c, [-0.26, 0.32, s], 0.022, 0.024, 0.65, 5)
  })
  colliders.circle(basinX, basinZ, 0.72)

  // Rocking bamboo clapper arm for shishi-odoshi.
  const rocker = new T.Group()
  rocker.position.set(basinX - 0.22, basinY + 0.56, basinZ + 0.08)
  rocker.rotation.y = 0.3
  const rm = new Model()
  rm.rod(0x88a454, [-0.34, -0.04, 0], [0.36, 0.08, 0], 0.034, 0.034, 6)
  rm.build(rocker, true)
  scene.add(rocker)

  // 6. Six carved mossy stone lanterns (石灯笼) with tight colliders.
  const lanternPositions: [number, number, boolean][] = [
    [2.45, 5.25, true],
    [-2.55, 5.15, false],
    [3.9, 17.8, true],
    [-4.1, 18.2, false],
    [-9.8, -5.8, true],
    [9.8, -6.2, true],
    [overlookX - 2.6, -49.5, true],
  ]
  for (const [lx, lz, addLight] of lanternPositions) {
    const ly = ground(lx, lz)
    m.at([lx, ly, lz], 0, () => {
      m.tube(stone, [0, 0.14, 0], 0.42, 0.48, 0.28, 6)
      m.tube(stoneLight, [0, 0.72, 0], 0.16, 0.2, 0.96, 6)
      m.tube(stone, [0, 1.24, 0], 0.44, 0.34, 0.18, 6)
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4
        m.box(stone, [Math.cos(a) * 0.22, 1.52, Math.sin(a) * 0.22], [0.075, 0.42, 0.075])
      }
      glow.lump(0xffd27a, [0, 1.52, 0], [0.16, 0.18, 0.16], [0, 0, 0], 1, 0.04)
      m.tube(stone, [0, 1.88, 0], 0.1, 0.62, 0.36, 6)
      m.lump(stoneLight, [0, 2.1, 0], [0.11, 0.14, 0.11], [0, 0, 0], 0, 0.1)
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

  // 7. Animated Hanging Glass Wind Chime under the south-east pavilion eave.
  const chimePivot = new T.Group()
  chimePivot.position.set(windChimePos[0], windChimePos[1] + 1.22, windChimePos[2])
  const cm = new Model()
  cm.rod(iron, [0, 0, 0], [0, -0.58, 0], 0.01)
  cm.tube(0x9bd7e0, [0, -0.74, 0], 0.08, 0.16, 0.26, 12)
  cm.rod(0xd64838, [0, -0.78, 0], [0, -1.16, 0], 0.008)
  cm.box(0xfff4d8, [0, -1.38, 0], [0.12, 0.42, 0.012])
  cm.box(vermilion, [0, -1.52, 0], [0.124, 0.06, 0.016])
  cm.build(chimePivot, false)
  scene.add(chimePivot)

  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const halos = haloDots(haloCoords, 1.85, 0xffa642)
  m.build(scene)
  glow.build(scene, false, glowMat)
  scene.add(halos)

  let chimeSwing = 0

  return {
    ringChime() {
      chimeSwing = 0.46
    },
    update(dt: number, time: number, night: number, lanternsLit: boolean) {
      chimeSwing *= Math.exp(-1.1 * dt)
      const breeze = 0.055 * Math.sin(time * 1.4) + 0.03 * Math.cos(time * 2.7)
      chimePivot.rotation.z = breeze + chimeSwing * Math.sin(time * 7.5)
      chimePivot.rotation.x = 0.04 * Math.cos(time * 1.1) + chimeSwing * 0.4 * Math.cos(time * 6.2)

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
