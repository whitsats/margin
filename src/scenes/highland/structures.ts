import { curtains } from '../../core/linen'
import { stoolClearance, writingStool, type Desk } from '../../core/desk'
import { courses, limestone } from '../../core/masonry'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { bindings, book, budVase, fountainPen, leaf, flower } from '../../core/props'
import { deskLampBase, panelDoor, postFoot, postCap } from '../../core/details'
import { print } from '../../core/prints'
import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { placeBench, placeTelescope } from '../island/outdoors'
import { ground, meadowSeats, onOverlook } from './terrain'

export const bellPos: Point = [-3.1, 32.2, -28.6]
export const highlandScopePos: Point = [1.8, 32.2, -29.1]
export const highlandScopeYaw = 0.49
export const cabinDoorHinge: Point = [4.2, 29.06, -4.2]
export const logbookPos: Point = [8.25, 29.06, -3.5]
export const weatherDesk: Desk = {
  seat: [7.22, 29.086, -3.5],
  page: [logbookPos[0], logbookPos[1] + 0.84, logbookPos[2]],
  cloth: 0x3f7572,
}
export const beaconSwitchPos: Point = [8.1, 29.06, -5.0]
function meadowSeat([x, z]: readonly [number, number]): Point {
  return [x, ground(x, z), z]
}
export const highlandSeats: { position: Point; yaw: number }[] = [
  { position: meadowSeat(meadowSeats[0]), yaw: 0.78 },
  { position: [3.2, 32.2, -26.3], yaw: Math.PI * 0.32 },
  { position: meadowSeat(meadowSeats[1]), yaw: -Math.PI * 0.68 },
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
  shade: ContactShadows,
  cx: number,
  cz: number,
  scale: number,
  yaw: number,
  colliders: ColliderSet,
) {
  const cy = ground(cx, cz)
  const baseRadius = 3.12 * scale
  const galleryRadius = 3 * scale
  const axleY = 9.45 * scale
  // All parts of a sail rotate in front of the gallery, including the trailing spar.
  const rotorZ = galleryRadius + 0.42 * scale
  colliders.circle(cx, cz, baseRadius + 0.18)
  const sillZ = 3.05 * scale
  const base: Point = [cx, cy, cz]
  shade.foot(base, baseRadius, baseRadius, scale * 0.74, 0.53, 0, true, ground)
  shade.foot(offsetPoint(base, yaw, 0, sillZ), 0.725 * scale, 0.325 * scale, 0.31, 0.46, yaw, false, ground)
  colliders.box(cx + Math.sin(yaw) * sillZ, cz + Math.cos(yaw) * sillZ, 0.725 * scale, 0.325 * scale, yaw)
  const cream = 0xf8f0dc
  const stone = 0x868178
  const stoneDark = 0x6f6b64
  const roof = 0xb84c35

  m.at([cx, cy, cz], yaw, () => {
    // Stepped stone foundation courses & main tapered tower.
    m.tube(stoneDark, [0, 0.35 * scale, 0], 2.94 * scale, baseRadius, 1.1 * scale, 56)
    m.tube(stoneDark, [0, 1.6 * scale, 0], 2.55 * scale, 2.92 * scale, 2.1 * scale, 56)
    courses(m, scale, -0.2, 0.9, 3.12, 2.94, 3)
    courses(m, scale, 0.9, 2.642, 2.858, 2.55, 5)
    m.tube(stone, [0, 0.912 * scale, 0], 2.988 * scale, 3.018 * scale, 0.084 * scale, 56)
    m.tube(bark, [0, 2.68 * scale, 0], 2.58 * scale, 2.62 * scale, 0.14 * scale, 14)
    m.tube(cream, [0, 6.25 * scale, 0], 1.72 * scale, 2.52 * scale, 7.1 * scale, 52)
    if (scale === 1) {
      for (const sign of [-1, 1])
        for (let i = 0; i < 36; i++) {
          const a = sign * (0.278 + (i % 18) * 0.053),
            r = 3.147 + 0.343 * (0.5 + 0.5 * Math.cos(i * 4))
          const x = r * Math.sin(a),
            z = r * Math.cos(a)
          const h =
            ground(cx + x * Math.cos(yaw) + z * Math.sin(yaw), cz - x * Math.sin(yaw) + z * Math.cos(yaw)) - cy
          const top: Point = [x + 0.079 * Math.cos(i), h + 0.183 + 0.105 * Math.sin(7 * i), z + 0.041]
          m.rod(0x517332, [x, h - 0.03, z], top, 0.007, 0.004, 4)
          for (let j = 0; j < 5; j++)
            leaf(m, j % 2 ? 0x6f903b : 0x59772b, [x, h + 0.036, z], i + j * 2.4, 0.137, 0.084, 0.032)
          if (i % 3) flower(m, top, 0.039 + 0.018 * Math.cos(i), i % 2 ? 0xffeab6 : 0xf3ac40, i)
        }
    }
    // Timber observation gallery with diagonal knee braces & perimeter railing posts!
    m.tube(oak, [0, 4.15 * scale, 0], galleryRadius, 2.86 * scale, 0.24 * scale, 14)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12
      const cos = Math.cos(a),
        sin = Math.sin(a)
      m.rod(
        bark,
        [cos * 2.32 * scale, 3.35 * scale, sin * 2.32 * scale],
        [cos * 2.9 * scale, 4.1 * scale, sin * 2.9 * scale],
        0.08 * scale,
      )
      m.box(oak, [cos * 2.92 * scale, 4.65 * scale, sin * 2.92 * scale], [0.09 * scale, 0.9 * scale, 0.09 * scale])
      const na = ((i + 1) * Math.PI * 2) / 12
      m.rod(
        pine,
        [cos * 2.92 * scale, 5.02 * scale, sin * 2.92 * scale],
        [Math.cos(na) * 2.92 * scale, 5.02 * scale, Math.sin(na) * 2.92 * scale],
        0.055 * scale,
      )
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      m.at([0, 0, 0], a, () => {
        const p = (x: number, y: number, z: number): Point => [x * scale, y * scale, z * scale]
        m.tube(brass, p(0, 5.076, 2.92), 0.041 * scale, 0.087 * scale, 0.086 * scale, 12)
        m.rod(bark, p(0, 4.661, 2.92), p(1.46, 4.661, 2.92 * Math.cos(Math.PI / 6)), 0.033 * scale)
        for (const t of [0.25, 0.5, 0.75]) {
          const x = 1.46 * t,
            z = 2.92 * (1 - t + t * Math.cos(Math.PI / 6))
          m.rod(pine, p(x, 4.283, z), p(x, 5, z), 0.022 * scale)
        }
      })
    }
    // Conical red-shingle roof cap & brass finial.
    m.tube(iron, [0, 9.65 * scale, 0], 1.76 * scale, 1.78 * scale, 0.12 * scale, 16)
    m.tube(roof, [0, 10.65 * scale, 0], 0.22 * scale, 2.02 * scale, 2.18 * scale, 16)
    m.lump(brass, [0, 11.82 * scale, 0], [0.16 * scale, 0.18 * scale, 0.16 * scale], [0, 0, 0], 2, 0.1)
    // Arched door with stone step + mullioned windows.
    const baseY =
      Math.min(
        cy,
        ...[-0.72, 0.72].map((dx) =>
          ground(
            cx + scale * (Math.sin(yaw) * 3.38 + Math.cos(yaw) * dx),
            cz + scale * (Math.cos(yaw) * 3.38 - Math.sin(yaw) * dx),
          ),
        ),
      ) -
      cy -
      0.09
    const sillTop = 0.28 * scale
    m.box(stoneDark, [0, (baseY + sillTop) / 2, sillZ], [1.45 * scale, sillTop - baseY, 0.65 * scale])
    m.box(bark, [0, 1.25 * scale, 2.84 * scale], [1.12 * scale, 2.0 * scale, 0.56 * scale])
    m.box(0x3a646e, [0, 1.25 * scale, 3.1 * scale], [0.88 * scale, 1.78 * scale, 0.14 * scale])
    for (let j = 0; j < 6; j++) {
      m.box(
        j % 2 ? 0x437782 : 0x396973,
        [(j - 2.5) * 0.143 * scale, 1.25 * scale, 3.176 * scale],
        [0.134 * scale, 1.746 * scale, 0.018 * scale],
      )
    }
    for (const s of [-1, 1]) {
      m.box(oak, [0.536 * s * scale, 1.269 * scale, 3.139 * scale], [0.135 * scale, 1.987 * scale, 0.138 * scale])
      m.box(
        iron,
        [-0.264 * scale, (1.242 + 0.604 * s) * scale, 3.2 * scale],
        [0.42 * scale, 0.073 * scale, 0.043 * scale],
      )
    }
    m.box(bark, [0, 2.276 * scale, 3.08 * scale], [1.347 * scale, 0.165 * scale, 0.482 * scale], [0.14, 0, 0])
    m.rod(
      brass,
      [0.326 * scale, 1.18 * scale, 3.171 * scale],
      [0.326 * scale, 1.18 * scale, 3.271 * scale],
      0.06 * scale,
    )
    const s = scale
    m.box(iron, [0.326 * s, 1.149 * s, 3.196 * s], [0.138 * s, 0.28 * s, 0.037 * s])
    m.lump(brass, [0.326 * s, 1.18 * s, 3.261 * s], [0.07 * s, 0.07 * s, 0.046 * s], undefined, 2)
    for (let j = 0; j < 9; j++) {
      const a = (j - 4) * 0.244
      const x = Math.sin(a) * 0.743,
        y = 1.956 + Math.cos(a) * 0.546
      m.box(limestone[(j * 3) % 7], [x * s, y * s, 2.921 * s], [0.166 * s, 0.208 * s, 0.621 * s], [0, 0, -a * 0.8])
    }
    for (const k of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        m.box(
          limestone[(i + 2) % 7],
          [k * 0.699 * s, (0.485 + 0.367 * i) * s, 2.894 * s],
          [0.169 * s, 0.352 * s, 0.629 * s],
        )
      }
      for (let j = 0; j < 3; j++) {
        const y = 1.242 + 0.604 * k
        m.rod(
          brass,
          [(-0.393 + 0.139 * j) * s, y * s, 3.21 * s],
          [(-0.393 + 0.139 * j) * s, y * s, 3.233 * s],
          0.014 * s,
        )
      }
      m.rod(
        iron,
        [-0.489 * s, (1.146 + 0.604 * k) * s, 3.226 * s],
        [-0.489 * s, (1.338 + 0.604 * k) * s, 3.226 * s],
        0.028 * s,
      )
    }
    for (const wy of [5.85, 7.8]) {
      // Keep both windows on the sloping plaster surface.
      const r = (2.52 - ((wy - 2.7) * (2.52 - 1.72)) / 7.1) * scale
      const tilt: Point = [-Math.atan(0.8 / 7.1), 0, 0]
      m.box(bark, [0, wy * scale, r], [0.74 * scale, 0.98 * scale, 0.16 * scale], tilt)
      m.box(0xffd98a, [0, wy * scale, r + 0.05 * scale], [0.56 * scale, 0.78 * scale, 0.12 * scale], tilt)
      m.box(bark, [0, wy * scale, r + 0.1 * scale], [0.58 * scale, 0.05 * scale, 0.06 * scale], tilt)
      m.box(bark, [0, wy * scale, r + 0.1 * scale], [0.05 * scale, 0.8 * scale, 0.06 * scale], tilt)
    }
    // The spindle runs from inside the cap into the back of the rotating hub.
    const shaft = (from: number, to: number, radius: number, color: number) =>
      m.rod(color, [0, axleY, from], [0, axleY, to], radius * scale, radius * scale, 20)
    shaft(1.48 * scale, rotorZ, 0.21, oak)
    shaft(1.56 * scale, 2.06 * scale, 0.38, bark)
    shaft(2 * scale, 2.12 * scale, 0.31, iron)
    shaft(rotorZ - 0.49 * scale, rotorZ - 0.3 * scale, 0.29, iron)
    // Tail vane fin.
    m.rod(oak, [0, 9.5 * scale, -1.5 * scale], [0, 9.8 * scale, -3.5 * scale], 0.12 * scale)
    m.box(cream, [0, 9.85 * scale, -3.3 * scale], [0.12 * scale, 1.2 * scale, 1.4 * scale])
  })

  // Rotating 4-sail lattice & canvas hub.
  const hub = new T.Group()
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  hub.name = 'windmill-rotor'
  hub.position.set(cx + sin * rotorZ, cy + axleY, cz + cos * rotorZ)
  hub.rotation.y = yaw

  const sails = new Model(true)
  sails.tube(bark, [0, 0, 0], 0.36 * scale, 0.42 * scale, 0.65 * scale, 16, [Math.PI * 0.5, 0, 0])
  sails.tube(iron, [0, 0, 0.28 * scale], 0.39 * scale, 0.39 * scale, 0.08 * scale, 16, [Math.PI * 0.5, 0, 0])
  sails.lump(brass, [0, 0, 0.38 * scale], [0.2 * scale, 0.2 * scale, 0.14 * scale], undefined, 2)
  // Leave headroom even at the outer canvas corner on the smallest mill.
  const armLen = 6.35 * scale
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
    const sailW = 1.3 * scale
    // Outer lattice edge spar.
    sails.rod(
      pine,
      [c * inner + px * sailW, s * inner + py * sailW, 0.06 * scale],
      [c * armLen + px * sailW, s * armLen + py * sailW, 0.06 * scale],
      0.045 * scale,
    )
    // Five bays of canvas bow between the spars, with a double hem on the trailing edge.
    const cloth = (u: number, v: number): Point => {
      const f = inner + (armLen - inner) * u
      const bow = 0.087 * Math.sin(v * Math.PI) * Math.sin(Math.PI * 5 * u) ** 2
      return [c * f + px * v * sailW, s * f + py * v * sailW, (0.22 - 0.16 * v + bow) * scale]
    }
    for (let j = 0; j < 15; j++) {
      const edges = [0, 0.28, 0.61, 0.883, 0.935, 1]
      for (let k = 0; k < 5; k++) {
        const col = k === 3 ? 0xdfa26c : j % 6 < 3 ? 0xfff5dc : 0xf7e9cb
        const a = cloth(j / 15, edges[k]),
          b = cloth((j + 1) / 15, edges[k])
        const d = cloth((j + 1) / 15, edges[k + 1]),
          e = cloth(j / 15, edges[k + 1])
        sails.face(col, a, b, d)
        sails.face(col, a, d, e)
      }
    }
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
  sails.build(hub, true, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  scene.add(hub)
  return hub
}

export function* buildHighlandStructures(scene: T.Scene, colliders: ColliderSet): Generator<void, HighlandStructures> {
  const plaster = 0xfbf3e0
  const roofRed = 0xc25439
  const roofDark = 0x9e3e29
  const timber = 0x6f4a33
  const plankCols = [0xb37f50, 0xc49261, 0xa87649, 0xbc8856]
  const m = new CraftModel({
    woods: new Set([timber, oak, pine, bark, 0x76503a, 0x694531, 0xdba063, 0xcf9154, ...plankCols]),
    stones: new Set([...limestone, 0x868178, 0x6f6b64, 0x7c7870]),
    plasters: new Set([plaster, 0xf8f0dc]),
    weaves: new Set([0x3f7572, 0xf4e8c8]),
  })
  const glow = new Model(true)
  const shade = new ContactShadows()

  // 1. Three animated alpine windmills across the sprawling 120m plateau!
  const mainHub = buildWindmill(scene, m, shade, -11.5, 4, 1.0, 0.42, colliders)
  yield
  const eastHub = buildWindmill(scene, m, shade, 17.5, -14, 0.82, -0.35, colliders)
  yield
  const westHub = buildWindmill(scene, m, shade, -34, -14, 0.92, 0.65, colliders)

  yield
  // 2. Cantilevered Cloud-Sea Overlook Deck (x: -4.8..4.8, z: -30.5..-24.5, y = 32.2).
  m.box(timber, [0, 32.095, -27.5], [9.58, 0.13, 5.99])
  for (let i = 0; i < 18; i++) {
    const z = -30.5 + (i + 0.5) / 3
    m.box(plankCols[i % plankCols.length], [0, 32.13, z], [9.6, 0.14, 0.325])
    for (const nx of [-4.2, -1.5, 1.5, 4.2]) m.tube(0x483832, [nx, 32.202, z], 0.022, 0.022, 0.008, 8)
  }
  for (const sx of [-4.2, -1.5, 1.5, 4.2]) {
    m.box(timber, [sx, 31.88, -27.5], [0.24, 0.34, 6.0])
    m.rod(timber, [sx, 31.8, -30.0], [sx, 27.6, -24.8], 0.16, 0.18, 6)
  }
  for (const sx of [-4.65, 4.65]) {
    for (const sz of [-24.7, -27.5, -30.3]) {
      m.box(timber, [sx, 32.72, sz], [0.14, 1.1, 0.14])
      postFoot(m, [sx, 32.2, sz], 0.14)
      shade.foot([sx, 32.2, sz], 0.105, 0.105, 0.125, 0.57)
      postCap(m, [sx, 33.27, sz], 0.14)
    }
    m.box(oak, [sx, 33.2, -27.5], [0.11, 0.09, 5.7])
    m.box(oak, [sx, 32.82, -27.5], [0.08, 0.07, 5.7])
    colliders.segment(sx, -30.3, sx, -24.7, 0.28)
  }
  for (let i = 1; i < 4; i++) {
    const px = -4.65 + (i * 9.3) / 4
    postFoot(m, [px, 32.2, -30.3], 0.14)
    shade.foot([px, 32.2, -30.3], 0.105, 0.105, 0.15, 0.58)
    postCap(m, [px, 33.27, -30.3], 0.14)
    for (const y of [32.82, 33.2]) bindings(m, [px, y, -30.3], 0.14)
    m.box(timber, [px, 32.72, -30.3], [0.14, 1.1, 0.14])
  }
  m.box(oak, [0, 33.2, -30.3], [9.4, 0.11, 0.11])
  m.box(oak, [0, 32.82, -30.3], [9.4, 0.08, 0.08])
  for (let i = 0; i < 4; i++) {
    const x = -4.65 + 2.325 * i
    for (const a of [0, 0.928]) {
      const k = a ? 1 : -1,
        xx = x + a * 2.325 + 0.084
      m.rod(iron, [xx, 32.778, -30.3], [xx - k * 0.27, 32.244, -30.3], 0.021)
    }
  }
  colliders.segment(-4.65, -30.3, 4.65, -30.3, 0.28)

  // Brass Telescope on north-east overlook edge.
  placeTelescope(m, shade, highlandScopePos, highlandScopeYaw, 0.31)
  colliders.circle(highlandScopePos[0], highlandScopePos[2], 0.56)

  // Mountain Bronze Bell Frame on north-west overlook corner.
  m.at(bellPos, 0.35, () => {
    for (const s of [-0.62, 0.62]) {
      m.box(timber, [s, 1.25, 0], [0.15, 2.5, 0.15])
      m.box(oak, [s, 0.12, 0], [0.28, 0.24, 0.28])
      shade.foot(offsetPoint(bellPos, 0.35, s, 0), 0.14, 0.14, 0.25, 0.57, 0.35)
    }
    m.box(timber, [0, 2.48, 0], [1.65, 0.18, 0.22])
    m.box(roofRed, [0, 2.74, -0.26], [1.95, 0.1, 0.76], [-0.42, 0, 0])
    m.box(roofRed, [0, 2.74, 0.26], [1.95, 0.1, 0.76], [0.42, 0, 0])
  })
  colliders.box(bellPos[0], bellPos[2], 0.76, 0.24, 0.35)

  const bellPivot = new T.Group()
  bellPivot.position.set(bellPos[0], bellPos[1] + 2.38, bellPos[2])
  bellPivot.rotation.y = 0.35
  const bm = new CraftModel({ woods: new Set([oak]) })
  bm.curve(
    iron,
    [
      [0, 0, 0],
      [-0.03, -0.14, 0],
      [0, -0.221, 0],
      [0.075, -0.172, 0],
      [0.058, -0.113, 0],
      [0, -0.105, 0],
    ],
    0.019,
  )
  bm.curve(
    brass,
    [
      [-0.095, -0.36, 0],
      [-0.086, -0.24, 0],
      [0, -0.184, 0],
      [0.086, -0.24, 0],
      [0.095, -0.36, 0],
    ],
    0.023,
  )
  bm.lathe(
    0xc98c3e,
    [0, 0, 0],
    [
      [0.373, -0.953],
      [0.412, -0.945],
      [0.413, -0.918],
      [0.362, -0.881],
      [0.317, -0.818],
      [0.282, -0.733],
      [0.239, -0.534],
      [0.221, -0.441],
      [0.194, -0.389],
      [0.148, -0.355],
      [0.073, -0.343],
      [0.071, -0.318],
      [0, -0.315],
    ],
    40,
  )
  bm.lathe(
    0x624438,
    [0, 0, 0],
    [
      [0, -0.381],
      [0.136, -0.399],
      [0.176, -0.458],
      [0.241, -0.734],
      [0.288, -0.839],
      [0.373, -0.953],
      [0.412, -0.945],
    ],
    40,
  )
  for (const [h, r] of [
    [-0.919, 0.417],
    [-0.837, 0.334],
    [-0.807, 0.317],
    [-0.508, 0.241],
    [-0.471, 0.236],
    [-0.34, 0.102],
  ]) {
    bm.lathe(
      brass,
      [0, h, 0],
      [
        [r - 0.006, -0.011],
        [r + 0.003, -0.005],
        [r + 0.003, 0.005],
        [r - 0.008, 0.011],
      ],
      32,
    )
  }
  for (let i = 0; i < 16; i++)
    bm.at([0, 0, 0], (i * Math.PI) / 8, () => {
      bm.lump(brass, [0, -0.57, 0.25], [0.018, 0.018, 0.009], undefined, 1)
      bm.lump(0x97632e, [0, -0.748, 0.288], [0.01, 0.021, 0.007], undefined, 1)
    })
  bm.rod(iron, [0, -0.4, 0], [0, -1.05, 0], 0.029)
  bm.lump(iron, [0, -0.98, 0], [0.095, 0.11, 0.095], undefined, 2)
  bm.curve(
    0xd8b47d,
    [
      [0, -1.01, 0],
      [0.016, -1.31, 0.013],
      [-0.008, -1.47, 0],
      [0, -1.65, 0],
    ],
    0.016,
  )
  bm.lathe(
    oak,
    [0, -1.681, 0],
    [
      [0, -0.036],
      [0.04, -0.029],
      [0.043, 0.03],
      [0.017, 0.067],
    ],
    16,
  )
  bm.mount(bellPivot)
  scene.add(bellPivot)

  yield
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
        // Keep side plaster strictly between sill (1.04) and header (2.06) to prevent coplanar wall z-fighting.
        m.box(plaster, [s * (len * 0.25 + 0.44), 1.55, 0], [len * 0.5 - 0.88, 1.02, 0.16])
      }
      for (let p = 0; p < 3; p++) {
        m.box(p % 2 ? 0x76503a : 0x694531, [0, 0.16 + p * 0.24, 0], [len + 0.05, 0.21, 0.21])
      }
      curtains(m, 0xd8c798)
      // Framed window trim extends proud of interior plaster (-0.08) and jambs butt strictly between sill (1.09)
      // and header (2.05) with staggered depths so zero faces share a coplanar plane inside the cabin.
      m.box(timber, [0, 1.04, 0.04], [1.94, 0.1, 0.27])
      m.box(timber, [0, 2.1, 0.03], [1.94, 0.1, 0.25])
      for (const sx of [-0.9, 0.9]) {
        m.box(timber, [sx, 1.57, 0.02], [0.1, 0.96, 0.22])
        m.box(0x3f7572, [sx * 1.32, 1.56, 0.11], [0.46, 1.06, 0.05])
      }
      m.box(pine, [0, 1.56, 0.01], [1.74, 0.045, 0.112])
      m.box(pine, [0, 1.57, 0.01], [0.045, 0.97, 0.12])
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
        m.box(
          row % 2 ? roofRed : roofDark,
          [s * f * span, 4.56 - f * span * slope, 0],
          [len / 8 + 0.04, 0.13, 6.26],
          [0, 0, -s * ang],
        )
      }
    }
    m.rod(roofDark, [0, 4.62, -3.18], [0, 4.62, 3.18], 0.14, 0.14, 8)
    m.box(iron, [-2.9, 2.38, -1.15], [0.32, 0.06, 0.06])
    m.lathe(
      iron,
      [-3.02, 2.308, -1.15],
      [
        [0.22, 0],
        [0.23, 0.015],
        [0.11, 0.077],
        [0.065, 0.131],
        [0, 0.138],
      ],
    )
    glow.lump(0xffe194, [-3.02, 2.24, -1.15], [0.108, 0.133, 0.108], [0, 0, 0], 2, 0.05)

    // Cozy interior: woven wool rug, observation desk, weather logbook, brass barometer, wall chart & bookshelf!
    m.box(0x3f7572, [-0.35, 0.013, 0], [2.2, 0.015, 2.8])
    m.box(0xf4e8c8, [-0.35, 0.021, 0], [1.94, 0.01, 2.5])
    m.box(oak, [1.35, 0.76, 0], [1.1, 0.08, 3.2])
    for (const dx of [0.88, 1.82]) for (const dz of [-1.45, 1.45]) m.box(bark, [dx, 0.38, dz], [0.09, 0.76, 0.09])
    m.box(0xfff6dc, [1.32, 0.82, 0], [0.46, 0.025, 0.56], [0, -0.1, 0])
    m.box(0x335459, [1.32, 0.805, 0], [0.48, 0.012, 0.58], [0, -0.1, 0])
    book(m, [1.38, 0.8, 0.922], -1.44, 0x4a7477, 0.37, 0.288, 0.084)
    book(m, [1.365, 0.884, 0.934], -1.68, 0x9e5433, 0.335, 0.262, 0.064)
    budVase(m, [1.57, 0.8, 1.366])
    fountainPen(m, [1.247, 0.8, 0.376], -1.26)
    const boards = cy + 0.005
    shade.foot([cx, cy, cz], 2.825, 2.825, 0.42, 0.5, 0, false, ground)
    shade.foot([cx + 2.65, boards, cz], 0.105, 2.65, 0.27, 0.45)
    for (const s of [-1, 1]) {
      shade.foot([cx, boards, cz + 2.65 * s], 2.65, 0.105, 0.27, 0.45)
      shade.foot([cx - 2.65, boards, cz + s * 1.7], 0.105, 0.99, 0.27, 0.45)
      for (const dx of [0.88, 1.82]) shade.foot([cx + dx, boards, cz + 1.45 * s], 0.045, 0.045, 0.16, 0.65)
    }
    shade.foot([cx - 0.35, boards, cz], 1.1, 1.4, 0.07, 0.38)
    shade.add([cx + 1.35, boards, cz], 0.64, 1.84, 0.48)
    shade.add([cx + 1.45, cy + 0.8, cz - 0.68], 0.142, 0.188, 0.61)
    shade.add([cx + 1.2, cy + 0.8, cz - 1.5], 0.153, 0.164, 0.61, 0, true)
    shade.add([cx + 1.38, cy + 0.8, cz + 0.922], 0.15, 0.203, 0.5)
    shade.add([cx + 1.32, cy + 0.8, cz], 0.25, 0.304, 0.43, -0.1)
    // The barometer faces the open side of the desk.
    m.box(bark, [1.45, 0.826, -0.68], [0.19, 0.054, 0.32])
    m.rod(brass, [1.39, 0.964, -0.68], [1.5, 0.964, -0.68], 0.146, 0.14, 32)
    m.rod(0xffefcd, [1.386, 0.964, -0.68], [1.395, 0.964, -0.68], 0.118, 0.118, 32)
    for (let i = -10; i <= 10; i++) {
      const a = i * 0.23
      m.box(
        iron,
        [1.382, 0.964 + Math.cos(a) * 0.095, -0.68 + Math.sin(a) * 0.095],
        [0.006, i % 5 ? 0.012 : 0.026, 0.005],
        [a, 0, 0],
      )
    }
    m.rod(0xa2352c, [1.378, 0.949, -0.695], [1.378, 1.017, -0.615], 0.005, 0.002)
    m.rod(iron, [1.377, 0.964, -0.68], [1.386, 0.964, -0.68], 0.01)

    deskLampBase(m, [1.2, 0.8, -1.5])
    m.tube(brass, [1.2, 1.187, -1.5], 0.243, 0.246, 0.014, 28)
    m.tube(brass, [1.2, 1.452, -1.5], 0.142, 0.144, 0.013, 28)
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6,
        sx = Math.sin(a),
        sz = Math.cos(a)
      m.rod(
        0xe8b773,
        [1.2 + sx * 0.241, 1.19, -1.5 + sz * 0.241],
        [1.2 + sx * 0.141, 1.45, -1.5 + sz * 0.141],
        0.003,
      )
    }
    m.rod(brass, [1.2, 0.8, -1.5], [1.2, 1.38, -1.5], 0.028)
    glow.tube(0xffdc8a, [1.2, 1.32, -1.5], 0.14, 0.24, 0.26, 16)
    // Framed alpine ridge & cloud-sea barometric chart hanging on north interior wall.
    m.at([1.32, 0, 0.02], 0, () => {
      m.box(oak, [0.4, 1.78, -2.53], [1.26, 0.84, 0.05])
      m.box(0xf5eed8, [0.4, 1.78, -2.5], [1.14, 0.72, 0.02])
      for (const s of [-1, 1]) {
        m.box(bark, [0.4 + 0.58 * s, 1.78, -2.5], [0.027, 0.75, 0.04])
      }
    })
  })

  print(scene, 'peaks', [cx + 1.72, cy + 1.78, cz - 2.467], 1.03, 0.62)
  print(scene, 'weather', [cx + 1.32, cy + 0.835, cz], 0.554, 0.455, -Math.PI / 2 - 0.1, true)
  yield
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
  writingStool(m, shade, weatherDesk)
  colliders.circle(weatherDesk.seat[0], weatherDesk.seat[2], stoolClearance)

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
  const doorModel = new CraftModel({ woods: new Set([timber, 0x3f7572]) })
  panelDoor(doorModel, timber, 0x3f7572, 0x88b4c4)
  const door = doorModel.mount(scene)
  door.position.set(...cabinDoorHinge)

  // Ridge benches with tight OBB colliders.
  for (const { position, yaw } of highlandSeats) {
    placeBench(m, shade, position, yaw, onOverlook(position[0], position[2]) ? undefined : ground)
    colliders.box(position[0], position[2], 1.06, 0.36, yaw)
  }

  // Fluttering alpine wind pennant string near the ridge entry.
  const poleA: Point = [-5.8, ground(-5.8, 19), 19]
  const poleB: Point = [5.4, ground(5.4, 16), 16]
  for (const p of [poleA, poleB]) {
    m.tube(timber, [p[0], p[1] + 2.2, p[2]], 0.07, 0.1, 4.5, 8)
    shade.foot(p, 0.1, 0.1, 0.23, 0.55, 0, true, ground)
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
  cabinLight.position.set(cx + 1.2, cy + 1.26, cz - 1.5)
  const porchLight = new T.PointLight(0xffb55a, 5.0, 12, 1.5)
  porchLight.position.set(cx - 3.02, cy + 2.24, cz - 1.15)
  const halos = haloDots([cx + 1.2, cy + 1.32, cz - 1.5, cx - 3.02, cy + 2.24, cz - 1.15], 1.85, 0xffb24c)

  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  yield
  m.mount(scene)
  shade.mount(scene)
  glow.build(scene, false, glowMat).position.set(cx, cy, cz)
  scene.add(cabinLight, porchLight, halos)

  let bellEnergy = 0

  return {
    door,
    strikeBell() {
      bellEnergy = 0.55
    },
    update(dt, time, night, beaconLit) {
      mainHub.rotation.z = -time * 0.29
      eastHub.rotation.z = -time * 0.23 + 0.9
      westHub.rotation.z = -time * 0.26 + 1.7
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
