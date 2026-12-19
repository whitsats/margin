import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { buildBench, buildTelescope } from '../island/outdoors'
import { ground } from './terrain'

export const bellPos: Point = [-3.1, 32.2, -28.6]
export const highlandScopePos: Point = [1.8, 32.2, -29.1]
export const highlandScopeYaw = 0.22
export const cabinDoorHinge: Point = [4.2, 29.06, -4.2]
export const logbookPos: Point = [8.25, 29.06, -3.5]
export const beaconSwitchPos: Point = [8.1, 29.06, -5.0]
export const highlandSeats: { position: Point; yaw: number }[] = [
  { position: [-4.1, ground(-4.1, 11.5), 11.5], yaw: -Math.PI * 0.42 },
  { position: [3.2, 32.2, -26.3], yaw: Math.PI * 0.32 },
  { position: [-28.2, ground(-28.2, -16.5), -16.5], yaw: -Math.PI * 0.68 },
]

export interface HighlandStructures {
  door: T.Mesh
  strikeBell(): void
  update(dt: number, time: number, night: number, beaconLit: boolean): void
  collides(x: number, z: number, doorAngle: number): boolean
}

function buildWindmill(
  scene: T.Scene,
  m: Model,
  cx: number,
  cz: number,
  scale: number,
  yaw: number,
  colliders: ColliderSet,
) {
  const cy = ground(cx, cz)
  colliders.circle(cx, cz, 2.9 * scale)
  const cream = 0xf8f0dc
  const stone = 0x868178
  const stoneDark = 0x6f6b64
  const roof = 0xb84c35

  m.at([cx, cy, cz], yaw, () => {
    // Stepped stone foundation courses & main tapered tower.
    m.tube(stoneDark, [0, 0.35 * scale, 0], 2.98 * scale, 3.12 * scale, 1.1 * scale, 14)
    m.tube(stone, [0, 1.6 * scale, 0], 2.55 * scale, 2.92 * scale, 2.1 * scale, 14)
    m.tube(bark, [0, 2.68 * scale, 0], 2.58 * scale, 2.62 * scale, 0.14 * scale, 14)
    m.tube(cream, [0, 6.25 * scale, 0], 1.72 * scale, 2.52 * scale, 7.1 * scale, 14)
    // Timber observation gallery with diagonal knee braces & perimeter railing posts!
    m.tube(oak, [0, 4.15 * scale, 0], 3.0 * scale, 2.86 * scale, 0.24 * scale, 14)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12
      const cos = Math.cos(a),
        sin = Math.sin(a)
      m.rod(bark, [cos * 2.32 * scale, 3.35 * scale, sin * 2.32 * scale], [cos * 2.9 * scale, 4.1 * scale, sin * 2.9 * scale], 0.08 * scale)
      m.box(oak, [cos * 2.92 * scale, 4.65 * scale, sin * 2.92 * scale], [0.09 * scale, 0.9 * scale, 0.09 * scale])
      const na = ((i + 1) * Math.PI * 2) / 12
      m.rod(
        pine,
        [cos * 2.92 * scale, 5.02 * scale, sin * 2.92 * scale],
        [Math.cos(na) * 2.92 * scale, 5.02 * scale, Math.sin(na) * 2.92 * scale],
        0.055 * scale,
      )
    }
    // Conical red-shingle roof cap & brass finial.
    m.tube(roof, [0, 10.65 * scale, 0], 0.22 * scale, 2.02 * scale, 2.18 * scale, 14)
    m.lump(brass, [0, 11.82 * scale, 0], [0.16 * scale, 0.18 * scale, 0.16 * scale], [0, 0, 0], 1, 0.1)
    // Arched door with stone step + mullioned windows.
    m.box(stoneDark, [0, 0.16 * scale, 3.05 * scale], [1.45 * scale, 0.24 * scale, 0.65 * scale])
    m.box(bark, [0, 1.15 * scale, 2.75 * scale], [1.12 * scale, 2.0 * scale, 0.24 * scale])
    m.box(0x3a646e, [0, 1.15 * scale, 2.83 * scale], [0.88 * scale, 1.78 * scale, 0.14 * scale])
    for (const wy of [5.5, 7.8]) {
      const r = (2.42 - wy * 0.085) * scale
      m.box(bark, [0, wy * scale, r], [0.74 * scale, 0.98 * scale, 0.16 * scale])
      m.box(0xffd98a, [0, wy * scale, r + 0.05 * scale], [0.56 * scale, 0.78 * scale, 0.12 * scale])
      m.box(bark, [0, wy * scale, r + 0.1 * scale], [0.58 * scale, 0.05 * scale, 0.06 * scale])
      m.box(bark, [0, wy * scale, r + 0.1 * scale], [0.05 * scale, 0.8 * scale, 0.06 * scale])
    }
    // Tail vane fin.
    m.rod(oak, [0, 9.5 * scale, -1.5 * scale], [0, 9.8 * scale, -3.5 * scale], 0.12 * scale)
    m.box(cream, [0, 9.85 * scale, -3.3 * scale], [0.12 * scale, 1.2 * scale, 1.4 * scale])
  })

  // Rotating 4-sail lattice & canvas hub.
  const hub = new T.Group()
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const frontDist = 1.98 * scale
  hub.position.set(cx + sin * frontDist, cy + 9.45 * scale, cz + cos * frontDist)
  hub.rotation.y = yaw

  const sails = new Model()
  sails.tube(bark, [0, 0, 0], 0.36 * scale, 0.42 * scale, 0.65 * scale, 10, [Math.PI * 0.5, 0, 0])
  sails.lump(iron, [0, 0, 0.36 * scale], [0.22 * scale, 0.22 * scale, 0.16 * scale])
  const armLen = 7.4 * scale
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2
    const c = Math.cos(ang),
      s = Math.sin(ang)
    const tipX = c * armLen
    const tipY = s * armLen
    sails.rod(oak, [0, 0, 0.2 * scale], [tipX, tipY, 0.2 * scale], 0.12 * scale, 0.075 * scale, 6)
    const px = -s
    const py = c
    const inner = 1.6 * scale
    const sailW = 1.38 * scale
    // Outer lattice edge spar.
    sails.rod(
      pine,
      [c * inner + px * sailW, s * inner + py * sailW, 0.06 * scale],
      [c * armLen + px * sailW, s * armLen + py * sailW, 0.06 * scale],
      0.045 * scale,
    )
    const a: Point = [c * inner, s * inner, 0.22 * scale]
    const b: Point = [c * armLen, s * armLen, 0.22 * scale]
    const d: Point = [c * armLen + px * sailW, s * armLen + py * sailW, 0.06 * scale]
    const e: Point = [c * inner + px * sailW, s * inner + py * sailW, 0.06 * scale]
    sails.face(0xfff7e2, a, b, d)
    sails.face(0xf2e6c9, a, d, e)
    for (let r = 0; r <= 5; r++) {
      const f = inner + ((armLen - inner) * r) / 5
      sails.rod(
        pine,
        [c * f, s * f, 0.22 * scale],
        [c * f + px * sailW, s * f + py * sailW, 0.06 * scale],
        0.045 * scale,
      )
    }
  }
  sails.build(hub, true, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }))
  scene.add(hub)
  return hub
}

export function buildHighlandStructures(scene: T.Scene, colliders: ColliderSet): HighlandStructures {
  const m = new Model()
  const glow = new Model()
  const plaster = 0xfbf3e0
  const roofRed = 0xc25439
  const roofDark = 0x9e3e29
  const timber = 0x6f4a33
  const plankCols = [0xb37f50, 0xc49261, 0xa87649, 0xbc8856]

  // 1. Three animated alpine windmills across the sprawling 120m plateau!
  const mainHub = buildWindmill(scene, m, -11.5, 4, 1.0, 0.42, colliders)
  const eastHub = buildWindmill(scene, m, 17.5, -14, 0.82, -0.35, colliders)
  const westHub = buildWindmill(scene, m, -34, -14, 0.92, 0.65, colliders)

  // 2. Cantilevered Cloud-Sea Overlook Deck (x: -4.8..4.8, z: -30.5..-24.5, y = 32.2).
  for (let i = 0; i < 18; i++) {
    const z = -30.35 + i * 0.34
    m.box(plankCols[i % plankCols.length], [0, 32.12, z], [9.6, 0.14, 0.31])
  }
  for (const sx of [-4.2, -1.5, 1.5, 4.2]) {
    m.box(timber, [sx, 31.88, -27.5], [0.24, 0.34, 6.0])
    m.rod(timber, [sx, 31.8, -30.0], [sx, 27.6, -24.8], 0.16, 0.18, 6)
  }
  for (const sx of [-4.65, 4.65]) {
    for (const sz of [-24.7, -27.5, -30.3]) m.box(timber, [sx, 32.72, sz], [0.14, 1.1, 0.14])
    m.box(oak, [sx, 33.2, -27.5], [0.11, 0.09, 5.7])
    m.box(oak, [sx, 32.82, -27.5], [0.08, 0.07, 5.7])
    colliders.segment(sx, -30.3, sx, -24.7, 0.28)
  }
  for (let i = 0; i <= 4; i++) {
    const px = -4.65 + (i * 9.3) / 4
    m.box(timber, [px, 32.72, -30.3], [0.14, 1.1, 0.14])
  }
  m.box(oak, [0, 33.2, -30.3], [9.4, 0.11, 0.11])
  m.box(oak, [0, 32.82, -30.3], [9.4, 0.08, 0.08])
  colliders.segment(-4.65, -30.3, 4.65, -30.3, 0.28)

  // Brass Telescope on north-east overlook edge.
  m.at(highlandScopePos, highlandScopeYaw, () => buildTelescope(m))
  colliders.circle(highlandScopePos[0], highlandScopePos[2], 0.56)

  // Mountain Bronze Bell Frame on north-west overlook corner.
  m.at(bellPos, 0.35, () => {
    for (const s of [-0.62, 0.62]) {
      m.box(timber, [s, 1.25, 0], [0.15, 2.5, 0.15])
      m.box(oak, [s, 0.12, 0], [0.28, 0.24, 0.28])
    }
    m.box(timber, [0, 2.48, 0], [1.65, 0.18, 0.22])
    m.box(roofRed, [0, 2.74, -0.26], [1.95, 0.1, 0.76], [-0.42, 0, 0])
    m.box(roofRed, [0, 2.74, 0.26], [1.95, 0.1, 0.76], [0.42, 0, 0])
  })
  colliders.box(bellPos[0], bellPos[2], 0.76, 0.24, 0.35)

  const bellPivot = new T.Group()
  bellPivot.position.set(bellPos[0], bellPos[1] + 2.38, bellPos[2])
  bellPivot.rotation.y = 0.35
  const bm = new Model()
  bm.rod(iron, [0, 0, 0], [0, -0.35, 0], 0.03)
  bm.tube(brass, [0, -0.62, 0], 0.18, 0.34, 0.56, 12)
  bm.tube(0xc98c3e, [0, -0.92, 0], 0.36, 0.4, 0.08, 12)
  bm.lump(iron, [0, -0.96, 0], [0.09, 0.09, 0.09])
  bm.rod(0xdbc599, [0, -0.98, 0], [0, -1.65, 0], 0.018)
  bm.build(bellPivot, true)
  scene.add(bellPivot)

  // 3. Detailed Alpine Weather Observatory Cabin (x: 4.2..9.6, z: -6.2..-0.8, y = 29.06)
  //    + outdoor white louvered Stevenson meteorological shelter (百叶箱)!
  const cx = 6.9
  const cy = 29.06
  const cz = -3.5
  m.at([cx, cy, cz], 0, () => {
    m.box(0x7c7870, [0, -0.26, 0], [5.65, 0.5, 5.65])
    for (let i = 0; i < 14; i++) {
      m.box(plankCols[i % plankCols.length], [0, -0.02, -2.55 + i * 0.39], [5.35, 0.05, 0.37])
    }
    const buildWindowBay = (len: number) => {
      m.box(plaster, [0, 0.52, 0], [len, 1.04, 0.16])
      m.box(plaster, [0, 2.48, 0], [len, 0.84, 0.16])
      for (const s of [-1, 1]) {
        m.box(plaster, [s * (len * 0.25 + 0.44), 1.56, 0], [len * 0.5 - 0.88, 1.12, 0.16])
      }
      for (let p = 0; p < 3; p++) {
        m.box(p % 2 ? 0x76503a : 0x694531, [0, 0.16 + p * 0.24, 0], [len + 0.05, 0.21, 0.21])
      }
      // Framed window + teal wooden shutters + muntins.
      m.box(timber, [0, 1.04, 0.04], [1.94, 0.1, 0.26])
      m.box(timber, [0, 2.1, 0.03], [1.94, 0.1, 0.22])
      for (const sx of [-0.9, 0.9]) {
        m.box(timber, [sx, 1.56, 0.02], [0.1, 1.12, 0.2])
        m.box(0x3f7572, [sx * 1.32, 1.56, 0.1], [0.46, 1.06, 0.05])
      }
      m.box(pine, [0, 1.56, 0.01], [1.74, 0.045, 0.12])
      m.box(pine, [0, 1.56, 0.01], [0.045, 1.06, 0.12])
    }
    // East, North & South walls with shuttered windows!
    m.at([2.65, 0, 0], Math.PI * 0.5, () => buildWindowBay(5.3))
    m.at([0, 0, 2.65], 0, () => buildWindowBay(5.4))
    m.at([0, 0, -2.65], Math.PI, () => buildWindowBay(5.4))
    for (const s of [-1, 1]) {
      m.box(timber, [0, 2.86, s * 2.65], [5.5, 0.18, 0.24])
      for (let g = 0; g < 8; g++) {
        m.box(g % 2 ? 0xdba063 : 0xcf9154, [0, 3.0 + g * 0.16, s * 2.65], [5.2 - g * 0.62, 0.16, 0.16])
      }
    }
    // West wall facing path (x = -2.65): doorway at local z ∈ [-0.7, +0.7].
    m.box(plaster, [-2.65, 1.45, -1.7], [0.16, 2.9, 1.95])
    m.box(plaster, [-2.65, 1.45, 1.7], [0.16, 2.9, 1.95])
    m.box(plaster, [-2.65, 2.52, 0], [0.16, 0.76, 1.44])
    for (let p = 0; p < 3; p++) {
      const col = p % 2 ? 0x76503a : 0x694531
      m.box(col, [-2.65, 0.16 + p * 0.24, -1.7], [0.21, 0.21, 1.98])
      m.box(col, [-2.65, 0.16 + p * 0.24, 1.7], [0.21, 0.21, 1.98])
    }
    m.box(timber, [-2.65, 2.15, 0], [0.24, 0.12, 1.54])
    for (const dz of [-0.74, 0.74]) m.box(timber, [-2.65, 1.08, dz], [0.22, 2.16, 0.12])
    for (const sx of [-2.65, 2.65])
      for (const sz of [-2.65, 2.65]) m.box(timber, [sx, 1.45, sz], [0.24, 2.95, 0.24])

    // Multi-row overlapping terracotta tile roof.
    const slope = 0.52
    const ang = Math.atan(slope)
    const span = 3.25
    const len = Math.hypot(span, span * slope)
    for (const s of [-1, 1]) {
      const midY = 4.48 - span * 0.5 * slope
      m.box(bark, [s * span * 0.5, midY - 0.12, 0], [len, 0.16, 6.18], [0, 0, -s * ang])
      for (let row = 0; row < 8; row++) {
        const f = (row + 0.5) / 8
        m.box(row % 2 ? roofRed : roofDark, [s * f * span, 4.56 - f * span * slope, 0], [len / 8 + 0.04, 0.13, 6.26], [0, 0, -s * ang])
      }
    }
    m.rod(roofDark, [0, 4.62, -3.18], [0, 4.62, 3.18], 0.14, 0.14, 8)
    m.box(iron, [-2.9, 2.38, -1.15], [0.32, 0.06, 0.06])
    glow.lump(0xffe194, [-3.02, 2.24, -1.15], [0.11, 0.14, 0.11], [0, 0, 0], 1, 0.05)

    // Cozy interior: woven wool rug, observation desk, weather logbook, brass barometer, wall chart & bookshelf!
    m.box(0x3f7572, [-0.35, 0.032, 0], [2.2, 0.015, 2.8])
    m.box(0xf4e8c8, [-0.35, 0.04, 0], [1.94, 0.01, 2.5])
    m.box(oak, [1.35, 0.76, 0], [1.1, 0.08, 3.2])
    for (const dx of [0.88, 1.82])
      for (const dz of [-1.45, 1.45]) m.box(bark, [dx, 0.38, dz], [0.09, 0.76, 0.09])
    m.box(0xfff6dc, [1.32, 0.82, 0], [0.46, 0.025, 0.56], [0, -0.1, 0])
    for (let ln = 0; ln < 4; ln++) {
      m.box(0x6b5c4d, [1.32, 0.838, -0.16 + ln * 0.09], [0.3, 0.004, 0.012], [0, -0.1, 0])
    }
    m.box(0x4b6e78, [1.38, 0.85, 0.92], [0.36, 0.08, 0.28], [0, 0.14, 0])
    m.tube(brass, [1.45, 0.92, -0.68], 0.11, 0.12, 0.22, 12)
    m.rod(brass, [1.2, 0.8, -1.5], [1.2, 1.38, -1.5], 0.028)
    glow.tube(0xffdc8a, [1.2, 1.32, -1.5], 0.14, 0.24, 0.26, 12)
  })

  // Outdoor white wooden Stevenson Meteorological Shelter (百叶箱) beside the cabin at [8.4, y, 0.9].
  const stX = 8.4
  const stZ = 0.9
  const stY = ground(stX, stZ)
  m.at([stX, stY, stZ], 0.18, () => {
    for (const lx of [-0.36, 0.36])
      for (const lz of [-0.32, 0.32]) m.box(0xf2efe4, [lx, 0.56, lz], [0.08, 1.15, 0.08])
    m.box(0xf9f7f0, [0, 1.42, 0], [0.92, 0.74, 0.82])
    for (let s = 0; s < 5; s++) {
      m.box(0xdedbd0, [0, 1.16 + s * 0.13, 0], [0.96, 0.04, 0.86])
    }
    m.box(0xe8e4d8, [0, 1.84, 0], [1.08, 0.08, 0.96], [0.08, 0, 0])
  })
  colliders.box(stX, stZ, 0.52, 0.46, 0.18)

  // Exact wall & desk colliders for observatory cabin.
  colliders.segment(9.55, -6.15, 9.55, -0.85, 0.34)
  colliders.segment(4.2, -6.15, 9.55, -6.15, 0.34)
  colliders.segment(4.2, -0.85, 9.55, -0.85, 0.34)
  colliders.segment(4.2, -6.15, 4.2, -4.2, 0.32)
  colliders.segment(4.2, -2.8, 4.2, -0.85, 0.32)
  colliders.box(8.25, -3.5, 0.56, 1.6, 0)

  // Spinning rooftop cup anemometer on observatory roof.
  m.tube(iron, [cx + 0.8, cy + 4.9, cz - 0.8], 0.04, 0.05, 1.8, 8)
  const anemometer = new T.Group()
  anemometer.position.set(cx + 0.8, cy + 5.75, cz - 0.8)
  const am = new Model()
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3
    am.rod(iron, [0, 0, 0], [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], 0.018)
    am.lump(0xe85a3a, [Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58], [0.09, 0.09, 0.09], [0, a, 0], 1, 0.1)
  }
  am.build(anemometer, false)
  scene.add(anemometer)

  // Hinged cabin door at [4.2, 29.06, -4.2].
  const doorModel = new Model()
  doorModel.box(timber, [0, 1.07, 0.69], [0.1, 2.1, 1.38])
  doorModel.box(0x3f7572, [0, 1.07, 0.69], [0.12, 1.9, 1.22])
  doorModel.box(0x88b4c4, [0, 1.48, 0.69], [0.13, 0.65, 0.78])
  doorModel.stone(brass, [-0.09, 1.05, 1.18], [0.05, 0.05, 0.05])
  doorModel.stone(brass, [0.09, 1.05, 1.18], [0.05, 0.05, 0.05])
  const door = doorModel.build(scene)
  door.position.set(...cabinDoorHinge)

  // Ridge benches with tight OBB colliders.
  for (const { position, yaw } of highlandSeats) {
    m.at(position, yaw, () => buildBench(m))
    colliders.box(position[0], position[2], 1.06, 0.36, yaw)
  }

  // Fluttering alpine wind pennant string near the ridge entry.
  const poleA: Point = [-5.8, ground(-5.8, 19), 19]
  const poleB: Point = [5.4, ground(5.4, 16), 16]
  for (const p of [poleA, poleB]) {
    m.tube(timber, [p[0], p[1] + 2.2, p[2]], 0.07, 0.1, 4.5, 8)
    colliders.circle(p[0], p[2], 0.34)
  }
  const pennantColors = [0xe8543e, 0xf2c94c, 0xfff8e6, 0x4b93c9, 0x5aa86e]
  const flags: T.Mesh[] = []
  let prevCord: Point = [poleA[0], poleA[1] + 4.2, poleA[2]]
  for (let i = 1; i <= 11; i++) {
    const t = i / 11
    const fx = poleA[0] * (1 - t) + poleB[0] * t
    const fy = poleA[1] * (1 - t) + poleB[1] * t + 4.2 - 1.15 * 4 * t * (1 - t)
    const fz = poleA[2] * (1 - t) + poleB[2] * t
    m.rod(iron, prevCord, [fx, fy, fz], 0.014)
    prevCord = [fx, fy, fz]
    if (i < 11) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute([-0.24, 0, 0, 0.24, 0, 0, 0, -0.58, 0], 3))
      geo.computeVertexNormals()
      const flag = new T.Mesh(
        geo,
        new T.MeshLambertMaterial({ color: pennantColors[i % pennantColors.length], side: T.DoubleSide }),
      )
      flag.position.set(fx, fy, fz)
      flag.rotation.y = Math.atan2(poleB[0] - poleA[0], poleB[2] - poleA[2]) + Math.PI * 0.5
      flags.push(flag)
      scene.add(flag)
    }
  }

  const cabinLight = new T.PointLight(0xffbe68, 5.5, 11, 1.45)
  cabinLight.position.set(cx + 0.8, cy + 1.8, cz - 1.1)
  const porchLight = new T.PointLight(0xffb55a, 5.0, 12, 1.5)
  porchLight.position.set(cx - 3.2, cy + 2.2, cz - 1.15)
  const halos = haloDots([cx + 1.2, cy + 1.32, cz - 1.5, cx - 3.02, cy + 2.24, cz - 1.15], 1.85, 0xffb24c)

  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  m.build(scene)
  glow.build(scene, false, glowMat)
  scene.add(cabinLight, porchLight, halos)

  let bellEnergy = 0

  return {
    door,
    strikeBell() {
      bellEnergy = 0.55
    },
    update(dt, time, night, beaconLit) {
      mainHub.rotation.z = -time * 0.42
      eastHub.rotation.z = -time * 0.34 + 0.9
      westHub.rotation.z = -time * 0.38 + 1.7
      anemometer.rotation.y = time * 4.2

      bellEnergy *= Math.exp(-0.95 * dt)
      bellPivot.rotation.z = 0.03 * Math.sin(time * 1.6) + bellEnergy * Math.sin(time * 6.4)

      for (let i = 0; i < flags.length; i++) {
        flags[i].rotation.x = 0.38 + 0.22 * Math.sin(time * 4.8 + i * 0.65)
      }

      halos.visible = beaconLit
      glowMat.color.setScalar(beaconLit ? 0.85 + night * 0.45 : 0.24 - night * 0.12)
      cabinLight.intensity = beaconLit ? 2.4 + night * 5.2 : 0
      porchLight.intensity = beaconLit ? 1.2 + night * 6.8 : 0
      halos.material.opacity = beaconLit ? 0.28 + night * 0.62 : 0
    },
    collides(x: number, z: number, doorAngle: number) {
      const dx = x - cabinDoorHinge[0]
      const dz = z - cabinDoorHinge[2]
      const sin = Math.sin(doorAngle)
      const cos = Math.cos(doorAngle)
      const along = Math.max(0, Math.min(1.38, dx * sin + dz * cos))
      return Math.hypot(dx - along * sin, dz - along * cos) < 0.34
    },
  }
}
