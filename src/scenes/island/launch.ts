import { seaLevel } from './surf'
import * as T from 'three'
import { haloDots } from '../../core/halo'
import { eyeHeight } from '../../core/scene'
import { Model, brass, iron, oak, pine, type Point } from '../../core/model'
import type { InteractionList } from '../../core/interact'
import { CraftModel } from '../../core/surface'
import { smooth } from '../../core/shapes'
import { dolphinPair } from './reef'

// A closed shoreline loop. The two straight sections line up with the
// mooring rails and the opening through the reef respectively.
const course = new T.CatmullRomCurve3(
  [
    [-43.65, 49],
    [-47, 41],
    [-54, 33],
    [-59.4, 23],
    [-60, 11],
    [-59, -2],
    [-50, -16],
    [-36, -25],
    [-25, -36],
    [-25, -50],
    [-38, -59],
    [-56, -52],
    [-68, -34],
    [-84, -3],
    [-90, 19],
    [-79, 42],
    [-66, 62],
    [-52, 67],
    [-44.8, 59],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
  true,
)
course.arcLengthDivisions = 720
const period = 168
const cream = 0xffedc9,
  paint = 0x2c787a,
  red = 0xd96136,
  dark = 0x583931

function landing(scene: T.Scene) {
  const m = new Model(true)
  for (const z of [48.43, 49.53]) {
    m.rod(iron, [-41.67, 0.38, z], [-41.67, 3.81, z], 0.044)
    m.rod(iron, [-41.67, 3.81, z], [-41.31, 3.81, z], 0.044)
    m.rod(iron, [-41.31, 3.81, z], [-41.31, 3.15, z], 0.044)
  }
  for (let j = 0; j < 9; j++) m.rod(oak, [-41.67, 0.52 + j * 0.31, 48.43], [-41.67, 0.52 + j * 0.31, 49.53], 0.062)
  // A painted cork ring on the inward face of the rail.
  const ring = (a: number): Point => [-41.01, 3.94 + Math.sin(a) * 0.365, 47.9 + Math.cos(a) * 0.365]
  for (let i = 0; i < 40; i++) {
    const angle = Math.PI / 20
    m.rod(i % 10 < 3 ? cream : red, ring(i * angle), ring((i + 1.08) * angle), 0.092, 0.092, 10)
  }
  m.rod(pine, [-41.23, 4.12, 47.42], [-41, 4.24, 47.86], 0.025)
  m.rod(pine, [-41.23, 3.85, 47.42], [-41, 3.63, 47.78], 0.025)
  m.build(scene)
}

function makeLaunch(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'coastal-launch'
  scene.add(group)
  const body = new Model(true)
  const deck = new CraftModel({ woods: new Set([dark, oak, pine, 0xb57851, 0xd2a475, 0x9a5c3f]) })
  // Each section goes from keel to gunwale and doubles back down the inside.
  const section = (t: number, s: number): Point[] => {
    const z = 2.85 * t
    const w = s * (1.17 - 0.58 * t * t + 0.25 * t - 0.31 * t ** 4)
    const lift = 0.22 * t * t - 0.095 * t
    return [
      [0, -0.34, z],
      [w * 0.67, -0.18, z],
      [w * 0.82, 0.1, z],
      [w * 0.9, 0.34 + lift, z],
      [w * 0.93, 0.405 + lift, z],
      [w, 0.65 + lift, z],
      [w, 0.74 + lift, z],
      [w - s * Math.min(0.085, Math.abs(w)), 0.74 + lift, z],
      [w - s * Math.min(0.085, Math.abs(w)), 0.64 + lift, z],
      [w * 0.83, 0.18, z],
      [0, 0.18, z],
    ]
  }
  const colors = [dark, paint, paint, cream, paint, dark, oak, dark, 0xb87d50, oak]
  const quad = (color: number, a: Point, b: Point, c: Point, d: Point) => {
    body.face(color, a, b, c)
    body.face(color, a, c, d)
  }
  for (const sign of [-1, 1]) {
    let prev = section(-1, sign)
    for (let i = 1; i <= 28; i++) {
      const curr = section(i / 14 - 1, sign)
      colors.forEach((c, j) => quad(c, prev[j], prev[j + 1], curr[j + 1], curr[j]))
      if (i % 3 === 0 && i < 27) deck.rod(dark, curr[7], curr[9], 0.031)
      prev = curr
    }
  }
  for (const t of [-1, 1]) {
    const left = section(t, -1),
      right = section(t, 1)
    for (let j = 0; j < 6; j++) quad(colors[j], left[j], right[j], right[j + 1], left[j + 1])
    deck.rod(oak, left[6], right[6], 0.055)
  }
  body.build(group, false, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  for (let i = 0; i < 24; i++) {
    const t = (i - 11.5) / 12
    const half = section(t, 1)[9][0]
    deck.box([0xb57851, 0xd2a475, 0x9a5c3f][i % 3], [0, 0.205, t * 2.85], [half * 2, 0.06, 0.221])
  }
  for (const z of [-1.44, 1.08, 2.16]) {
    const half = section(z / 2.85, 1)[5][0]
    for (const side of [-1, 1]) deck.box(oak, [0, 0.52, z + 0.105 * side], [half * 1.85, 0.095, 0.196])
    for (const side of [-1, 1]) deck.box(dark, [side * half * 0.6, 0.35, z], [0.1, 0.29, 0.34])
  }
  // A varnished pair of oars, a coiled painter and a lamp on the bow.
  for (const side of [-1, 1]) {
    deck.rod(pine, [side * 0.72, 0.59, 1.6], [side * 0.59, 0.6, -0.78], 0.033, 0.045, 10)
    deck.box(oak, [side * 0.573, 0.6, -1.12], [0.125, 0.047, 0.72], [0, side * 0.05, 0])
    deck.rod(cream, [side * 0.621, 0.595, -0.27], [side * 0.628, 0.595, -0.17], 0.052)
  }
  for (let k = 0; k < 4; k++) {
    const loop = (a: number): Point => [0.19 + (0.14 + k * 0.026) * Math.cos(a), 0.59, 0.24 * Math.sin(a) - 1.43]
    for (let j = 0; j < 18; j++) deck.rod(0xe4bf82, loop((j * Math.PI) / 9), loop(((j + 1) * Math.PI) / 9), 0.016)
  }
  deck.rod(dark, [0, 0.31, -2.73], [0, 1.2, -2.73], 0.065, 0.048, 12)
  deck.tube(brass, [0, 1.19, -2.73], 0.12, 0.12, 0.057, 16)
  deck.tube(iron, [0, 1.44, -2.73], 0.048, 0.149, 0.11, 16)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5 + 0.78
    deck.tube(brass, [0.097 * Math.cos(a), 1.31, -2.73 + 0.097 * Math.sin(a)], 0.009, 0.009, 0.205)
  }
  deck.mount(group, false)
  const bulb = new T.Mesh(
    new T.CylinderGeometry(0.088, 0.088, 0.17, 14),
    new T.MeshBasicMaterial({ color: 0xffdf92 }),
  )
  bulb.position.set(0, 1.306, -2.73)
  const halo = haloDots([0, 1.31, -2.73], 1.35, 0xffbb61)
  group.add(bulb, halo)
  return { group, halo }
}

export function addSeaTrip(scene: T.Scene, actions: InteractionList, wake: T.Vector4) {
  landing(scene)
  const dolphins = dolphinPair(scene, period)
  const { group, halo } = makeLaunch(scene)
  const fore = new T.Vector3(),
    aft = new T.Vector3()
  let aboard = false,
    travel = 0,
    heading = 0,
    clock = 0,
    splash = false
  const position = (time: number) => {
    const u = (travel / period) % 1
    course.getPointAt(u, group.position)
    course.getPointAt((u + 0.013) % 1, fore)
    course.getPointAt((u + 0.987) % 1, aft)
    const next = Math.atan2(aft.x - fore.x, aft.z - fore.z)
    const turn = Math.atan2(Math.sin(next - heading), Math.cos(next - heading))
    heading = next
    const { x, z } = group.position
    const dx = Math.sin(heading),
      dz = Math.cos(heading)
    const level = (ahead: number, side: number) =>
      seaLevel(x + ahead * dx + side * dz, z + ahead * dz - side * dx, time)
    const nose = level(-1.8, 0),
      tail = level(1.8, 0)
    group.position.y = 0.52 * level(0, 0) + 0.24 * (nose + tail)
    group.rotation.set(0.099 * (nose - tail), heading, 0.145 * (level(0, 1) - level(0, -1)), 'YXZ')
    wake.set(group.position.x, group.position.z, heading, aboard ? smooth(0, 3, travel) : 0)
    return turn
  }
  position(0)
  actions.add(
    {
      point: new T.Vector3(-41.02, 3.98, 48.72),
      radius: 1.04,
      range: 4.25,
      label: () => '乘小船绕过海岬',
      use: () => {
        aboard = true
        travel = 0
        position(clock)
        return {
          kind: 'sit',
          stamp: 'boat',
          eye: group.position.clone(),
          yaw: heading,
          pitch: 0.04,
          rest: {
            exitLabel: '回到栈道',
            boarding: new T.Vector3(-42.14, 3.2 + eyeHeight.standing, 49),
            advance(dt, time, eye) {
              if (travel === 0 && dt > 0) splash = true
              travel += dt
              const turn = position(dt ? time : clock)
              eye.set(0, 1.59, 1.07).applyQuaternion(group.quaternion).add(group.position)
              return turn
            },
            leave() {
              aboard = false
              splash = false
              travel = 0
              position(clock)
            },
          },
        }
      },
    },
    {
      point: new T.Vector3(10, 26.25, -36.1),
      range: 3.2,
      radius: 0.94,
      when: (eye) => eye.z > -36.5,
      label: () => '登上灯塔看海',
      use: () => ({
        kind: 'sit',
        stamp: 'beacon',
        eye: new T.Vector3(8.44, 37.86, -37.56),
        yaw: 2.47,
        pitch: -0.42,
        rest: { exitLabel: '回到塔下', posture: 'standing' },
      }),
    },
  )
  return (time: number, night: number) => {
    clock = time
    if (!aboard) position(time)
    halo.material.opacity = 0.18 + night * 0.76
    const jumped = dolphins(group, travel, night)
    const play = splash || jumped
    splash = false
    return play
  }
}
