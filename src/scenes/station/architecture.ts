import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { random } from '../../core/shapes'
import { buildBench, buildRadio } from '../island/outdoors'
import { ground, pathX } from './terrain'

export const stovePos: Point = [-5.5, 2.85, -5.0]
export const radioPos: Point = [-3.6, 2.85, -1.25]
export const notebookPos: Point = [-6.35, 2.85, -2.0]
export const doorHinge: Point = [-2.4, 2.85, -4.2]
export const stationSeats: { position: Point; yaw: number }[] = [
  { position: [-1.35, 2.85, 2.6], yaw: -Math.PI * 0.5 },
  { position: [-1.35, 2.85, -10.8], yaw: -Math.PI * 0.5 },
  { position: [24.0, ground(24.0, -10.0), -10.0], yaw: Math.PI * 0.58 },
]

export interface StationArchitecture {
  door: T.Mesh
  update(dt: number, time: number, night: number, stoveLit: boolean, trainWarning: number): void
  collides(x: number, z: number, doorAngle: number): boolean
}

export function buildStationArchitecture(scene: T.Scene, colliders: ColliderSet): StationArchitecture {
  const m = new Model()
  const lit = new Model()
  const rnd = random(404)
  const snow = 0xedf4fc
  const timber = 0x5c3e32
  const plankColors = [0x7c5742, 0x8a644c, 0x704d3a, 0x825c44]
  const cream = 0xf4ead3
  const stationBlue = 0x2b5575
  const roofSlate = 0x3b4a59
  const icicleColor = 0xc8e4f7

  const lampHalos: number[] = []
  const platformLights: T.PointLight[] = []

  // 1. Railway sleepers, steel rails & wooden-plank level crossing (z = 8.8..12.6).
  for (let z = -132; z <= 132; z += 0.92) {
    m.box(0x473832, [4.6, 2.04, z], [2.45, 0.11, 0.24])
  }
  for (const rx of [3.88, 5.32]) {
    m.box(0x8894a0, [rx, 2.16, 0], [0.09, 0.13, 266])
  }
  // Open walkable wooden level crossing boards spanning across the rails at z = 8.8..12.6!
  for (let i = 0; i < 11; i++) {
    const cz = 8.98 + i * 0.35
    m.box(plankColors[i % plankColors.length], [4.6, 2.13, cz], [4.95, 0.08, 0.31])
  }

  // 2. Main wooden platform (x: -2.4..2.4, z: -16..8, floor y = 2.85) + north deck (-21..-16).
  m.box(0x48352d, [0, 2.38, -4], [4.74, 0.78, 24.0])
  for (let i = 0; i < 60; i++) {
    const z = -15.8 + i * 0.4
    m.box(plankColors[i % plankColors.length], [0, 2.81, z], [4.86, 0.08, 0.37])
  }
  // Yellow safety edge line + timber edge beam (physically marks the 0.85m drop to the rails).
  m.box(0xe6b843, [2.04, 2.856, -4], [0.22, 0.014, 23.6])
  m.box(timber, [2.36, 2.86, -4], [0.14, 0.12, 24.1])
  for (let z = -15.5; z <= 7.5; z += 3.8) {
    m.box(timber, [2.22, 2.4, z], [0.22, 0.85, 0.22])
    m.box(timber, [-2.22, 2.4, z], [0.22, 0.85, 0.22])
  }
  // Natural piled snowdrifts along quiet platform corners.
  for (const [sx, sz, rx, rz] of [
    [-1.9, 6.8, 0.55, 0.9],
    [-1.9, -14.8, 0.6, 1.1],
    [-1.4, -19.8, 0.5, 0.8],
  ]) {
    m.lump(snow, [sx, 2.9, sz], [rx, 0.16, rz], [0, rnd() * 3, 0], 0, 0.08)
  }

  // Physical platform drop-off boundary segment along x = 2.36 (0.85m vertical drop onto rail bed).
  colliders.segment(2.36, -21.0, 2.36, 8.0, 0.32)

  // North lookout deck extension (z: -21..-16) with timber railings & exact segment colliders.
  m.box(0x48352d, [0.1, 2.38, -18.5], [4.1, 0.78, 5.0])
  for (let i = 0; i < 13; i++) {
    const z = -20.8 + i * 0.38
    m.box(plankColors[(i + 2) % plankColors.length], [0.1, 2.81, z], [4.2, 0.08, 0.35])
  }
  for (const x of [-1.88, 2.08]) {
    for (const z of [-16.2, -18.5, -20.8]) m.box(timber, [x, 3.38, z], [0.13, 1.06, 0.13])
    m.box(oak, [x, 3.84, -18.5], [0.1, 0.09, 4.7])
    m.box(oak, [x, 3.45, -18.5], [0.08, 0.07, 4.7])
    m.box(snow, [x, 3.9, -18.5], [0.11, 0.04, 4.65])
  }
  m.box(oak, [0.1, 3.84, -20.8], [4.0, 0.1, 0.1])
  m.box(oak, [0.1, 3.45, -20.8], [4.0, 0.08, 0.08])
  m.box(snow, [0.1, 3.9, -20.8], [3.95, 0.04, 0.11])
  colliders.segment(-1.88, -20.8, -1.88, -16.0, 0.28)
  colliders.segment(-1.88, -20.8, 2.08, -20.8, 0.28)

  // South wooden steps connecting z = 8 (y = 2.85) down to z = 11.4 (y = 2.0).
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8
    const z = 8 + t * 3.4
    const y = 2.85 - t * 0.85
    m.box(plankColors[i % plankColors.length], [0, y - 0.06, z], [3.82, 0.12, 0.45])
  }
  for (const sx of [-1.92, 1.92]) {
    m.rod(timber, [sx, 3.72, 8], [sx, 2.88, 11.3], 0.06)
    m.box(timber, [sx, 3.28, 8.1], [0.13, 0.9, 0.13])
    m.box(timber, [sx, 2.46, 11.2], [0.13, 0.9, 0.13])
    colliders.segment(sx, 8.0, sx, 11.2, 0.26)
  }

  // Back railing along platform west edge (with opening for waiting room z: -6.5..-0.5).
  const railSpan = (z1: number, z2: number) => {
    const mid = (z1 + z2) * 0.5
    const len = z2 - z1
    m.box(oak, [-2.28, 3.82, mid], [0.1, 0.09, len])
    m.box(oak, [-2.28, 3.42, mid], [0.08, 0.07, len])
    m.box(snow, [-2.28, 3.88, mid], [0.11, 0.04, len])
    const postsCount = Math.max(2, Math.round(len / 2.2) + 1)
    for (let i = 0; i < postsCount; i++) {
      const pz = z1 + (len * i) / (postsCount - 1)
      m.box(timber, [-2.28, 3.36, pz], [0.13, 1.04, 0.13])
    }
    colliders.segment(-2.28, z1, -2.28, z2, 0.28)
  }
  railSpan(-0.5, 7.8)
  railSpan(-15.9, -6.5)

  // Platform canopy awning over central platform (z: -9..3) with diagonal braces & hanging icicles!
  for (const z of [-8.5, -3.5, 2.5]) {
    m.box(timber, [-2.18, 4.45, z], [0.18, 3.2, 0.18])
    m.box(timber, [1.55, 4.3, z], [0.15, 2.9, 0.15])
    m.box(timber, [-0.32, 5.78, z], [4.15, 0.16, 0.16], [0, 0, -0.09])
    m.rod(timber, [1.55, 5.05, z], [0.85, 5.65, z], 0.055)
    m.rod(timber, [-2.18, 5.15, z], [-1.45, 5.82, z], 0.055)
    colliders.circle(1.55, z, 0.3)
  }
  m.box(roofSlate, [-0.25, 6.0, -3.0], [4.65, 0.14, 12.2], [0, 0, -0.09])
  m.box(snow, [-0.25, 6.13, -3.0], [4.55, 0.15, 12.1], [0, 0, -0.09])
  // Icicles hanging delicately from canopy eave along track edge.
  for (let i = 0; i < 24; i++) {
    const iz = -8.8 + i * 0.5 + (rnd() - 0.5) * 0.12
    const ilen = 0.22 + rnd() * 0.34
    m.tube(icicleColor, [1.96, 5.68 - ilen * 0.5, iz], 0.032, 0.004, ilen, 5)
  }

  // Round brass-rimmed hanging station clock under the platform canopy!
  m.rod(iron, [0.4, 5.82, -3.5], [0.4, 5.15, -3.5], 0.022)
  m.tube(iron, [0.4, 4.92, -3.5], 0.36, 0.36, 0.12, 16, [0, 0, Math.PI * 0.5])
  lit.tube(0xfff4d6, [0.4, 4.92, -3.5], 0.31, 0.31, 0.135, 16, [0, 0, Math.PI * 0.5])
  for (const s of [-1, 1]) {
    m.box(0x23282e, [0.4 + s * 0.072, 4.98, -3.5], [0.012, 0.16, 0.028])
    m.box(0x23282e, [0.4 + s * 0.072, 4.92, -3.41], [0.012, 0.024, 0.2])
  }

  // Wooden timetable & noticeboard mounted beside the waiting-room door.
  m.box(timber, [-2.32, 4.45, -1.65], [0.08, 0.96, 1.18])
  m.box(0xf5ebd2, [-2.28, 4.45, -1.65], [0.03, 0.82, 1.02])
  for (let ln = 0; ln < 5; ln++) {
    m.box(0x4b5560, [-2.26, 4.74 - ln * 0.14, -1.65], [0.015, 0.024, 0.78])
  }

  // Warm pendant lamps under canopy + tall wooden station lamps.
  const addPlatformLamp = (x: number, y: number, z: number, withLight: boolean) => {
    m.rod(iron, [x, y + 0.52, z], [x, y + 0.06, z], 0.025)
    m.tube(iron, [x, y + 0.06, z], 0.08, 0.34, 0.12, 10)
    lit.lump(0xffdf99, [x, y - 0.06, z], [0.12, 0.14, 0.12], [0, 0, 0], 1, 0.05)
    lampHalos.push(x, y - 0.08, z)
    if (withLight) {
      const pt = new T.PointLight(0xffb45c, 7.5, 16, 1.45)
      pt.position.set(x, y - 0.25, z)
      platformLights.push(pt)
      scene.add(pt)
    }
  }
  addPlatformLamp(0.1, 5.38, -6.0, true)
  addPlatformLamp(0.1, 5.38, 0.4, true)

  const addPostLamp = (x: number, y: number, z: number, light = false) => {
    m.tube(timber, [x, y + 1.65, z], 0.09, 0.14, 3.3, 8)
    m.box(iron, [x, y + 3.28, z], [0.75, 0.08, 0.08])
    m.tube(iron, [x + 0.28, y + 3.16, z], 0.06, 0.28, 0.12, 8)
    lit.lump(0xffdf94, [x + 0.28, y + 3.04, z], [0.11, 0.13, 0.11], [0, 0, 0], 1, 0.05)
    lampHalos.push(x + 0.28, y + 3.04, z)
    colliders.circle(x, z, 0.36)
    if (light) {
      const pt = new T.PointLight(0xffb259, 6.2, 14, 1.5)
      pt.position.set(x + 0.28, y + 2.8, z)
      platformLights.push(pt)
      scene.add(pt)
    }
  }
  addPostLamp(-2.05, 2.85, -13.6, true)
  addPostLamp(-2.05, 2.85, 6.2, true)
  addPostLamp(22.4, ground(22.4, -12.2), -12.2, true)
  for (const lz of [14.5, 21.5, 28.0]) {
    const lx = pathX(lz) - 2.95
    addPostLamp(lx, ground(lx, lz), lz, lz === 21.5)
  }

  // Detailed Station Name Signboard with overhead lamp bar ("白雪站").
  m.at([1.65, 2.85, -12.6], Math.PI * 0.5, () => {
    for (const s of [-0.74, 0.74]) m.box(timber, [s, 1.38, 0], [0.11, 2.75, 0.11])
    m.box(stationBlue, [0, 2.15, 0], [1.86, 1.0, 0.08])
    m.box(cream, [0, 2.15, 0], [1.74, 0.88, 0.1])
    m.box(stationBlue, [0, 1.94, 0.055], [1.62, 0.13, 0.02])
    m.box(stationBlue, [0, 1.94, -0.055], [1.62, 0.13, 0.02])
    // Minimalist typographic bars representing station name + arrows.
    for (const side of [-1, 1]) {
      m.box(0x253545, [-0.24, 2.28, side * 0.058], [0.34, 0.24, 0.01])
      m.box(0x253545, [0.24, 2.28, side * 0.058], [0.34, 0.24, 0.01])
    }
    m.box(snow, [0, 2.7, 0], [1.9, 0.1, 0.2])
  })
  colliders.box(1.65, -12.6, 0.18, 0.85, 0)

  // Railway semaphore signal at north end & crossing flasher pole at south crossing.
  const sigX = 2.65
  const sigZ = -19.8
  m.tube(0x8c97a2, [sigX, 5.3, sigZ], 0.08, 0.12, 6.8, 8)
  m.box(0x28323a, [sigX, 7.6, sigZ], [0.46, 1.15, 0.34])
  m.box(0xd94436, [sigX - 0.65, 8.15, sigZ], [1.25, 0.24, 0.06], [0, 0, 0.18])
  m.box(cream, [sigX - 0.95, 8.1, sigZ], [0.22, 0.25, 0.07], [0, 0, 0.18])
  const signalGreen = new T.Mesh(
    new T.SphereGeometry(0.13, 10, 8),
    new T.MeshBasicMaterial({ color: 0x58f29c, toneMapped: false }),
  )
  signalGreen.position.set(sigX, 7.82, sigZ + 0.18)
  const signalRed = new T.Mesh(
    new T.SphereGeometry(0.13, 10, 8),
    new T.MeshBasicMaterial({ color: 0xff463b, toneMapped: false }),
  )
  signalRed.position.set(sigX, 7.35, sigZ + 0.18)
  scene.add(signalGreen, signalRed)

  // Crossing twin warning poles (one on west side, one on east side of the open wooden crossing!).
  const crossX = 2.65
  const crossZ = 8.4
  for (const [px, pz] of [
    [crossX, crossZ],
    [6.75, 13.0],
  ]) {
    m.tube(0x2d353c, [px, 3.85, pz], 0.08, 0.09, 3.7, 8)
    for (let i = 0; i < 6; i++) {
      m.tube(i % 2 ? 0xe5bc3a : 0x22262a, [px, 2.3 + i * 0.45, pz], 0.095, 0.095, 0.22, 8)
    }
    // Classic X crossbuck sign.
    m.box(0xe8c43e, [px, 4.58, pz + 0.09], [0.95, 0.14, 0.04], [0, 0, 0.58])
    m.box(0xe8c43e, [px, 4.58, pz + 0.09], [0.95, 0.14, 0.04], [0, 0, -0.58])
    m.box(0x22282d, [px, 5.15, pz], [1.05, 0.1, 0.1])
    colliders.circle(px, pz, 0.34)
  }
  const crossLeftMat = new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false })
  const crossRightMat = new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false })
  const crossLeft = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), crossLeftMat)
  crossLeft.position.set(crossX - 0.36, 5.15, crossZ + 0.09)
  const crossRight = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), crossRightMat)
  crossRight.position.set(crossX + 0.36, 5.15, crossZ + 0.09)
  const crossHaloL = haloDots([crossX - 0.36, 5.15, crossZ + 0.12], 1.4, 0xff3c30)
  const crossHaloR = haloDots([crossX + 0.36, 5.15, crossZ + 0.12], 1.4, 0xff3c30)
  scene.add(crossLeft, crossRight, crossHaloL, crossHaloR)

  // 3. Handcrafted Timber Waiting Room (x: -7.4..-2.4, z: -6.5..-0.5, floor y = 2.85).
  const wx = -4.9
  const wy = 2.85
  const wz = -3.5
  m.at([wx, wy, wz], 0, () => {
    m.box(0x47352c, [0, -0.45, 0], [5.1, 0.82, 6.1])
    for (let i = 0; i < 16; i++) {
      m.box(plankColors[i % plankColors.length], [0, -0.02, -2.85 + i * 0.38], [5.04, 0.05, 0.36])
    }
    // Horizontal timber wainscoting + warm plaster upper walls + mullioned 6-pane windows!
    const buildWindowedWall = (wallLen: number) => {
      m.box(cream, [0, 0.56, 0], [wallLen, 1.12, 0.16])
      m.box(cream, [0, 2.58, 0], [wallLen, 0.84, 0.16])
      for (const s of [-1, 1]) {
        m.box(cream, [s * (wallLen * 0.25 + 0.44), 1.64, 0], [wallLen * 0.5 - 0.88, 1.06, 0.16])
      }
      // Exterior dark clapboard wainscot planks on lower wall.
      for (let p = 0; p < 4; p++) {
        m.box(p % 2 ? 0x6b4b3b : 0x5f4233, [0, 0.15 + p * 0.24, 0], [wallLen + 0.06, 0.21, 0.21])
      }
      // Window frame, snowy sill & 6-pane mullions.
      m.box(timber, [0, 1.12, 0.04], [1.96, 0.1, 0.28])
      m.box(snow, [0, 1.19, 0.1], [1.9, 0.06, 0.16])
      m.box(timber, [0, 2.18, 0.03], [1.96, 0.1, 0.24])
      for (const sx of [-0.92, 0.92]) m.box(timber, [sx, 1.65, 0.02], [0.1, 1.12, 0.22])
      m.box(pine, [0, 1.65, 0.01], [1.78, 0.045, 0.12])
      for (const mx of [-0.3, 0.3]) m.box(pine, [mx, 1.65, 0.01], [0.045, 1.06, 0.12])
    }

    // West wall (x = -2.45) with mullioned window looking out to snowy pines.
    m.at([-2.45, 0, 0], -Math.PI * 0.5, () => buildWindowedWall(6.0))
    // South wall (z = +2.95) with mullioned window welcoming visitors walking up the snow lane!
    m.at([0, 0, 2.95], 0, () => buildWindowedWall(5.0))
    // North solid wall (z = -2.95) with wainscot & interior framed mountain rail map!
    m.box(cream, [0, 1.5, -2.95], [5.0, 3.0, 0.16])
    for (let p = 0; p < 4; p++) {
      m.box(p % 2 ? 0x6b4b3b : 0x5f4233, [0, 0.15 + p * 0.24, -2.95], [5.06, 0.21, 0.21])
    }
    // Framed railway route print hanging on north interior wall.
    m.box(oak, [0.8, 1.75, -2.84], [1.35, 0.85, 0.05])
    m.box(0xf4ebd2, [0.8, 1.75, -2.81], [1.22, 0.72, 0.02])
    m.box(0x55738c, [0.8, 1.66, -2.795], [1.1, 0.32, 0.01])
    m.rod(0xc94232, [0.32, 1.65, -2.785], [1.28, 1.82, -2.785], 0.016)
    for (const sx of [0.35, 0.65, 0.95, 1.25]) m.box(0xf4ead3, [sx, 1.66 + (sx - 0.35) * 0.18, -2.78], [0.05, 0.05, 0.015])

    // Gable clapboard triangles on north & south walls.
    for (const s of [-1, 1]) {
      m.box(timber, [0, 2.96, s * 2.95], [5.14, 0.2, 0.24])
      for (let g = 0; g < 9; g++) {
        m.box(g % 2 ? 0x8b6245 : 0x7c5439, [0, 3.12 + g * 0.16, s * 2.95], [4.9 - g * 0.52, 0.16, 0.16])
      }
      // Small round gable attic vent window.
      m.rod(timber, [0, 3.68, s * 2.98], [0, 3.68, s * 3.06], 0.32, 0.32, 12)
      m.rod(0x2f4d59, [0, 3.68, s * 3.05], [0, 3.68, s * 3.08], 0.24, 0.24, 12)
    }

    // East wall facing platform (x = +2.45): doorway at local z ∈ [-0.7, +0.7].
    m.box(cream, [2.45, 1.5, -1.85], [0.16, 3.0, 2.3])
    m.box(cream, [2.45, 1.5, 1.85], [0.16, 3.0, 2.3])
    m.box(cream, [2.45, 2.58, 0], [0.16, 0.84, 1.44])
    for (let p = 0; p < 4; p++) {
      const col = p % 2 ? 0x6b4b3b : 0x5f4233
      m.box(col, [2.45, 0.15 + p * 0.24, -1.85], [0.21, 0.21, 2.32])
      m.box(col, [2.45, 0.15 + p * 0.24, 1.85], [0.21, 0.21, 2.32])
    }
    m.box(timber, [2.45, 2.18, 0], [0.24, 0.12, 1.56])
    for (const dz of [-0.74, 0.74]) m.box(timber, [2.45, 1.1, dz], [0.22, 2.2, 0.12])
    for (const sx of [-2.45, 2.45])
      for (const sz of [-2.95, 2.95]) m.box(timber, [sx, 1.5, sz], [0.24, 3.05, 0.24])

    // Steep layered slate roof topped with thick snow blanket + hanging icicles!
    const slope = 0.62
    const angle = Math.atan(slope)
    const len = Math.hypot(3.2, 3.2 * slope)
    for (const s of [-1, 1]) {
      const midY = 4.66 - 1.6 * slope
      m.box(roofSlate, [s * 1.6, midY, 0], [len, 0.18, 6.75], [0, 0, -s * angle])
      m.box(snow, [s * 1.6, midY + 0.16, 0], [len * 0.98, 0.2, 6.68], [0, 0, -s * angle])
      for (let i = 0; i < 11; i++) {
        const iz = -3.0 + i * 0.6
        const ilen = 0.18 + rnd() * 0.28
        m.tube(icicleColor, [s * 3.12, 2.74 - ilen * 0.5, iz], 0.028, 0.004, ilen, 5)
      }
    }
    m.rod(snow, [0, 4.82, -3.35], [0, 4.82, 3.35], 0.17, 0.17, 8)

    // Cast-iron chimney rising from stove.
    m.tube(iron, [-0.6, 3.6, -1.5], 0.13, 0.13, 4.5, 10)
    m.tube(iron, [-0.6, 5.9, -1.5], 0.28, 0.04, 0.18, 10)

    // Woven winter rug in center of waiting room.
    m.box(0x883e36, [-0.1, 0.032, -0.3], [2.2, 0.018, 2.8])
    m.box(0xd9be8a, [-0.1, 0.042, -0.3], [1.96, 0.01, 2.54])
    m.box(0x3a5d66, [-0.1, 0.048, -0.3], [1.62, 0.01, 2.18])

    // Stationmaster desk, open guestbook with ink strokes, brass kettle & shaded lamp.
    m.box(oak, [-1.45, 0.76, 1.5], [1.1, 0.08, 1.95])
    for (const dx of [-1.92, -0.98])
      for (const dz of [0.65, 2.35]) m.box(bark, [dx, 0.38, dz], [0.09, 0.76, 0.09])
    m.box(0xfbf1d8, [-1.42, 0.82, 1.55], [0.46, 0.03, 0.62], [0, 0.12, 0])
    for (let ln = 0; ln < 4; ln++) {
      m.box(0x6e5b4b, [-1.42, 0.84, 1.38 + ln * 0.1], [0.32, 0.004, 0.014], [0, 0.12, 0])
    }
    m.rod(iron, [-1.14, 0.82, 1.38], [-1.1, 0.82, 1.66], 0.012)
    m.box(0x366066, [-1.62, 0.86, 2.12], [0.34, 0.07, 0.26], [0, -0.18, 0])
    m.rod(brass, [-1.58, 0.8, 0.88], [-1.58, 1.32, 0.88], 0.025)
    m.tube(0x2d6658, [-1.58, 1.32, 0.88], 0.12, 0.24, 0.2, 12)
    lit.lump(0xffde8e, [-1.58, 1.24, 0.88], [0.09, 0.09, 0.09], [0, 0, 0], 1, 0.05)

    // Cast-iron coal stove with kettle on top & stacked birch firewood!
    m.box(0x3a3d42, [-0.6, 0.06, -1.5], [1.18, 0.12, 1.18])
    m.tube(iron, [-0.6, 0.58, -1.5], 0.36, 0.4, 0.94, 12)
    m.tube(iron, [-0.6, 1.07, -1.5], 0.42, 0.42, 0.08, 12)
    // Steaming brass kettle warming on top of the stove.
    m.lump(brass, [-0.46, 1.22, -1.36], [0.14, 0.11, 0.14], [0, 0, 0], 1, 0.1)
    m.rod(iron, [-0.55, 1.32, -1.36], [-0.37, 1.32, -1.36], 0.014)
    m.box(0x242a2e, [-0.26, 0.52, -1.5], [0.12, 0.34, 0.32])
    for (let k = 0; k < 6; k++) {
      m.rod(
        k % 2 ? 0xd9d2c5 : bark,
        [-1.58, 0.12 + Math.floor(k / 3) * 0.14, -2.2 + (k % 3) * 0.16],
        [-1.58, 0.12 + Math.floor(k / 3) * 0.14, -1.58 + (k % 3) * 0.16],
        0.072,
      )
    }
  })

  // Exact wall & furniture colliders for waiting room.
  colliders.segment(-7.35, -6.45, -7.35, -0.55, 0.34) // West wall
  colliders.segment(-7.35, -6.45, -2.4, -6.45, 0.34) // North wall
  colliders.segment(-7.35, -0.55, -2.4, -0.55, 0.34) // South wall
  colliders.segment(-2.4, -6.45, -2.4, -4.2, 0.32) // East wall north of doorway
  colliders.segment(-2.4, -2.8, -2.4, -0.55, 0.32) // East wall south of doorway
  colliders.circle(stovePos[0], stovePos[2], 0.72) // Stove
  colliders.box(-6.35, -2.0, 0.58, 0.98, 0) // Desk
  colliders.box(radioPos[0], radioPos[2], 0.52, 0.42, Math.PI * 0.78) // Radio crate

  // Hinged waiting-room door at [-2.4, 2.85, -4.2].
  const doorModel = new Model()
  doorModel.box(timber, [0, 1.08, 0.7], [0.1, 2.12, 1.38])
  doorModel.box(0x335a68, [0, 1.08, 0.7], [0.12, 1.94, 1.22])
  doorModel.box(0x7ba1b4, [0, 1.5, 0.7], [0.13, 0.72, 0.82])
  doorModel.box(timber, [0, 1.5, 0.7], [0.14, 0.74, 0.05])
  doorModel.box(timber, [0, 1.5, 0.7], [0.14, 0.05, 0.84])
  doorModel.stone(brass, [0.1, 1.04, 1.18], [0.055, 0.055, 0.055])
  doorModel.stone(brass, [-0.1, 1.04, 1.18], [0.055, 0.055, 0.055])
  const door = doorModel.build(scene)
  door.position.set(...doorHinge)

  // Station benches & radio with tight OBB colliders.
  for (const { position, yaw } of stationSeats) {
    m.at(position, yaw, () => buildBench(m))
    colliders.box(position[0], position[2], 1.06, 0.36, yaw)
  }
  m.at(radioPos, Math.PI * 0.78, () => buildRadio(m))

  const stoveGlowMesh = new T.Mesh(
    new T.BoxGeometry(0.14, 0.24, 0.24),
    new T.MeshBasicMaterial({ color: 0xff8a2b, toneMapped: false }),
  )
  stoveGlowMesh.position.set(stovePos[0] + 0.34, stovePos[1] + 0.52, stovePos[2])
  const stoveLight = new T.PointLight(0xff8c38, 6.2, 9.5, 1.5)
  stoveLight.position.set(stovePos[0] + 0.5, stovePos[1] + 0.8, stovePos[2])
  const stoveHalo = haloDots([stovePos[0] + 0.36, stovePos[1] + 0.54, stovePos[2]], 2.0, 0xff7724)

  const deskLight = new T.PointLight(0xffca7a, 3.6, 6.0, 1.6)
  deskLight.position.set(notebookPos[0] - 0.1, notebookPos[1] + 1.25, notebookPos[2] - 0.6)
  lampHalos.push(notebookPos[0] - 0.13, notebookPos[1] + 1.24, notebookPos[2] - 0.62)

  const smokeCount = 18
  const smoke = haloDots(new Array(smokeCount * 3).fill(0), 1.4, 0xc8d8e8)
  smoke.position.set(stovePos[0], stovePos[1] + 5.95, stovePos[2])
  smoke.frustumCulled = false
  const smokePos = smoke.geometry.getAttribute('position')

  const litMat = new T.MeshBasicMaterial({ color: 0xffe49e, vertexColors: true, toneMapped: false })
  const halos = haloDots(lampHalos, 1.9, 0xffb354)
  m.build(scene)
  lit.build(scene, false, litMat)
  scene.add(halos, stoveGlowMesh, stoveLight, stoveHalo, deskLight, smoke)

  const smokeSeed = Array.from({ length: smokeCount }, () => rnd())

  return {
    door,
    update(dt, time, night, stoveLit, trainWarning) {
      for (const l of platformLights) l.intensity = 1.4 + night * 7.8
      halos.material.opacity = 0.22 + night * 0.65
      litMat.color.setRGB(1.0, 0.88 - 0.08 * night, 0.65 - 0.16 * night)
      deskLight.intensity = 2.0 + night * 2.8

      stoveGlowMesh.visible = stoveHalo.visible = smoke.visible = stoveLit
      if (stoveLit) {
        const pulse = 1 + 0.12 * Math.sin(time * 9.5) + 0.07 * Math.sin(time * 16.3)
        stoveLight.intensity = (4.8 + night * 3.8) * pulse
        stoveHalo.material.opacity = (0.34 + night * 0.45) * pulse
        smoke.material.opacity = 0.18 + 0.16 * (1 - night * 0.35)
        for (let i = 0; i < smokeCount; i++) {
          const t = (time * 0.15 + i / smokeCount) % 1
          smokePos.setXYZ(
            i,
            -t * 2.4 + Math.sin(time * 0.9 + smokeSeed[i] * 6) * 0.35 * t,
            t * 5.8,
            Math.cos(time * 0.7 + i) * 0.45 * t,
          )
        }
        smokePos.needsUpdate = true
      } else {
        stoveLight.intensity = 0
      }

      const blink = trainWarning > 0.08 ? Math.sin(time * 7.5) > 0 : false
      const leftOn = trainWarning > 0.08 && blink
      const rightOn = trainWarning > 0.08 && !blink
      crossLeftMat.color.setHex(leftOn ? 0xff3b30 : 0x451a1a)
      crossRightMat.color.setHex(rightOn ? 0xff3b30 : 0x451a1a)
      crossHaloL.visible = leftOn
      crossHaloR.visible = rightOn
      ;(signalGreen.material as T.MeshBasicMaterial).color.setHex(trainWarning > 0.12 ? 0x1a3828 : 0x58f29c)
      ;(signalRed.material as T.MeshBasicMaterial).color.setHex(trainWarning > 0.12 ? 0xff463b : 0x3b1818)
      void dt
    },
    collides(x: number, z: number, doorAngle: number) {
      // Dynamic swinging door leaf collider.
      const dx = x - doorHinge[0]
      const dz = z - doorHinge[2]
      const sin = Math.sin(doorAngle)
      const cos = Math.cos(doorAngle)
      const along = Math.max(0, Math.min(1.38, dx * sin + dz * cos))
      return Math.hypot(dx - along * sin, dz - along * cos) < 0.34
    },
  }
}
