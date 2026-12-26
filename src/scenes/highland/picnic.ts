import { cushion, pottery } from '../../core/details'
import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { Model, pine, oak, type Point } from '../../core/model'
import { steam } from '../../core/steam'
import { CraftModel } from '../../core/surface'
import { clamp, smooth } from '../../core/shapes'
import { picnic } from './terrain'
import { makeKite } from './kite'

const ivory = 0xffedc9,
  persimmon = 0xc84229,
  indigo = 0x325b79
const worldPoint = (x: number, y: number, z: number) => new T.Vector3(picnic.x + x, picnic.y + y, picnic.z + z)

export const kiteTarget: Point = worldPoint(0.92, 1, -1.22).toArray()
export const picnicTarget: Point = worldPoint(0, 0.24, 0.3).toArray()

function provisions(m: CraftModel) {
  // A curved handle with two ferrules. A folded cloth liner peeks out
  // between the fruit and the basket instead of a flat wooden lid.
  const handle = (t: number): Point => [0.269 * Math.cos(t * Math.PI), 0.223 + 0.327 * Math.sin(t * Math.PI), 0]
  m.curve(
    pine,
    Array.from({ length: 19 }, (_, i) => handle(i / 18)),
    0.015,
    40,
  )
  for (const t of [0.029, 0.946]) m.rod(oak, handle(t), handle(t + 0.026), 0.022, 0.021, 14)
  for (const t of [0.36, 0.39, 0.42, 0.45, 0.48, 0.51, 0.54, 0.57, 0.6])
    m.rod(oak, handle(t), handle(t + 0.028), 0.018, 0.018, 12)
  // Fold the edge down inside the wicker rim. The cloth falls into
  // shadow where the fruit and bread press against it.
  m.patch(
    72,
    22,
    (u, v) => {
      const a = 2 * Math.PI * u
      const t = Math.max(0, (v * 22 - 2) / 20)
      const rad = v < 2 / 22 ? 0.273 - v * 0.044 : 0.269 * (1 - 0.998 * t)
      const x = Math.sin(a) * rad,
        z = Math.cos(a) * rad
      const crest = 0.054 + 0.016 * Math.sin(a * 7) + 0.009 * Math.sin(a * 12)
      const y = 0.224 + crest * Math.min(1, v * 11) * (1 - t) ** 3.4
      const fruit = Math.min(Math.hypot(x, z - 0.131), Math.hypot(Math.abs(x) - 0.14, z - 0.095))
      const bread = Math.hypot(Math.abs(x) - 0.083, z + 0.094)
      const shade = 0.4 + 0.6 * smooth(0.019, 0.103, Math.min(fruit, bread - 0.037))
      return [[x, y, z], new T.Color(ivory).multiplyScalar(shade)]
    },
    true,
    ivory,
  )
  for (const side of [-1, 1]) {
    m.patch(
      44,
      88,
      (u, v) => {
        const a = 2 * Math.PI * u,
          h = v * 2 - 1
        const bulge = Math.sqrt(Math.max(0.0001, 1 - h ** 6))
        const across = Math.sin(a)
        const slash = Math.abs(Math.sin(3.35 * Math.PI * h + across * 1.03))
        const score =
          (1 - smooth(0.12, 0.53, slash)) *
          (1 - smooth(0.66, 0.94, Math.abs(across))) *
          smooth(0.19, 0.83, Math.cos(a))
        const r = (0.069 + 0.002 * Math.cos(a * 8 + 6 * h) - 0.004 * score) * bulge
        const crust = new T.Color(0xe29939).lerp(
          new T.Color(0x97451c),
          0.27 + 0.15 * Math.cos(a * 5) + 0.1 * Math.cos(9 * h),
        )
        crust.lerp(new T.Color(0xffce72), score)
        return [
          [
            side * (0.098 + h * 0.055) + r * across,
            0.344 + h * (side < 0 ? 0.232 : 0.202),
            -0.094 + r * Math.cos(a),
          ],
          crust.multiplyScalar(0.93 + 0.075 * Math.sin(73 * u + 27 * v) + 0.05 * Math.cos(41 * a - 94 * v)),
        ]
      },
      true,
    )
  }
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 0.14,
      z = k === 1 ? 0.131 : 0.095,
      h = k === 1 ? 0.297 : 0.306
    m.patch(
      24,
      19,
      (u, v) => {
        const a = u * Math.PI * 2,
          t = v * Math.PI,
          sy = -Math.cos(t)
        const r = 0.072 * (0.002 + Math.sin(t)) * (1 + 0.12 * sy + 0.042 * Math.cos(5 * a))
        const p: Point = [
          x + r * Math.sin(a),
          h + 0.075 * sy - 0.021 * Math.exp(-((1 - v) ** 2) * 94),
          z + r * Math.cos(a),
        ]
        const red = k === 2 ? 0xe59926 : 0x971e21
        const blush = new T.Color(red).lerp(
          new T.Color(k === 2 ? 0xffde55 : 0xf25120),
          0.45 + 0.27 * Math.cos(2 * a + k) + sy * 0.19,
        )
        return [p, blush.multiplyScalar(0.91 + 0.087 * Math.sin(16 * a + v * 3))]
      },
      true,
    )
    m.curve(
      0x61351e,
      [
        [x, h + 0.046, z],
        [x, h + 0.076, z],
        [x - 0.012, h + 0.092, z - 0.004],
      ],
      0.0036,
      7,
    )
    m.patch(6, 10, (u, v) => {
      const s = k === 1 ? -1 : 1,
        w = s * (u * 2 - 1) * 0.016 * Math.sin(v * Math.PI)
      return [
        [x + s * 0.063 * v - 0.006, h + 0.081 + 0.015 * Math.sin(v * 3.5) - Math.abs(w) * 0.37, z + w - 0.012 * v],
        new T.Color(0x407632).lerp(new T.Color(0x9dbb3d), Math.abs(u - 0.5) * 1.28),
      ]
    })
  }
}

const tray: Point = [-0.74, 0.055, 0.11],
  trayAngle = -0.11
const cup: Point = [0.17, 0.021, 0]
function teaTray(m: Model) {
  m.box(0xc08954, [0, 0, 0], [0.63, 0.038, 0.43])
  for (const z of [-0.197, 0.197]) m.box(oak, [0, 0.02, z], [0.622, 0.016, 0.016])
  m.lathe(
    0xfff5dc,
    [-0.088, 0, 0],
    [
      [0, 0.02],
      [0.118, 0.022],
      [0.164, 0.039],
      [0.177, 0.056],
      [0.172, 0.062],
      [0.156, 0.051],
      [0.12, 0.034],
      [0, 0.034],
    ],
    48,
  )
  m.lathe(
    indigo,
    [-0.088, 0, 0],
    [
      [0.17, 0.061],
      [0.174, 0.063],
      [0.176, 0.061],
    ],
    48,
  )
  for (const [x, z] of [
    [-0.15, 0.047],
    [-0.088, -0.063],
    [-0.027, 0.052],
  ]) {
    m.patch(
      40,
      9,
      (u, v) => {
        const profile = [
          [0.04, 0.037],
          [0.051, 0.042],
          [0.055, 0.055],
          [0.053, 0.068],
          [0.044, 0.081],
          [0.032, 0.085],
          [0.025, 0.081],
          [0.018, 0.072],
          [0.012, 0.07],
          [0, 0.07],
        ]
        const a = u * 2 * Math.PI,
          [r, y] = profile[Math.round(v * 9)]
        const d = r * (1 + 0.053 * Math.cos(a * 12))
        return [
          [x + d * Math.sin(a), y, z + d * Math.cos(a)],
          new T.Color(0xb15b27).lerp(
            new T.Color(0xffcc6d),
            0.4 + 0.22 * Math.cos(a * 12) + 0.24 * Math.sin(v * Math.PI),
          ),
        ]
      },
      true,
    )
    m.lathe(
      0xa42231,
      [x, 0, z],
      [
        [0.024, 0.073],
        [0.025, 0.081],
        [0.017, 0.086],
        [0.009, 0.087],
        [0, 0.087],
      ],
      28,
    )
    m.lump(0xffb08b, [x - 0.009, 0.086, z - 0.007], [0.006, 0.0013, 0.002], [0, 0.57, 0], 1)
  }
  pottery(m, cup, indigo, 0x754223, true)
}

function* arrangement(scene: T.Scene, colliders: ColliderSet) {
  const m = new CraftModel({
    woods: new Set([oak, pine, 0xc08954]),
    weaves: new Set([ivory, 0xe99874, 0xc75038]),
    glaze: new Set([indigo]),
  })
  // A softly rumpled gingham weave, with a narrow hem and knotted ends.
  const cloth = (i: number, j: number): Point => [
    (i - 10) * 0.122,
    0.03 + 0.007 * Math.sin(i * 1.2 + j * 0.36) + 0.006 * Math.cos(j * 1.56),
    (j - 9) * 0.122,
  ]
  // Modulate the actual textile vertices so the shadows follow the
  // creases at grazing angles, even where the cloth rises under the tray.
  const basket: Point = [-0.72, 0.046, -0.6],
    pillow: Point = [-0.24, 0.131, 0.68]
  const boxDistance = (x: number, z: number, center: Point, yaw: number, rx: number, rz: number) => {
    const dx = x - center[0],
      dz = z - center[2],
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    return Math.hypot(Math.max(0, Math.abs(c * dx - s * dz) - rx), Math.max(0, Math.abs(s * dx + c * dz) - rz))
  }
  function weight([x, , z]: Point) {
    const rim = Math.hypot(x - basket[0], z - basket[2]) - 0.222
    const wood = boxDistance(x, z, tray, trayAngle, 0.309, 0.208)
    const cushion = boxDistance(x, z, pillow, -0.16, 0.352, 0.184)
    return (
      (0.32 + 0.68 * smooth(-0.025, 0.147, rim)) *
      (0.39 + 0.61 * smooth(0, 0.093, wood)) *
      (0.41 + 0.59 * smooth(0, 0.172, cushion))
    )
  }
  function panel(color: number, a: Point, b: Point, c: Point) {
    let k = m.colors.length
    m.face(color, a, b, c)
    for (const p of [a, b, c]) {
      const light = weight(p)
      for (let i = 0; i < 3; i++) m.colors[k++] *= light
    }
  }
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 18; j++) {
      const color = [ivory, 0xe99874, 0xc75038][(i % 2) + (j % 2)]
      const n = 3
      for (let u = 0; u < n; u++)
        for (let v = 0; v < n; v++) {
          const a = cloth(i + u / n, j + v / n),
            b = cloth(i + u / n, j + (v + 1) / n)
          const c = cloth(i + (u + 1) / n, j + (v + 1) / n),
            d = cloth(i + (u + 1) / n, j + v / n)
          panel(color, a, b, c)
          panel(color, a, c, d)
        }
    }
    for (const j of [0, 18]) {
      const edge = cloth(i, j)
      m.rod(persimmon, edge, cloth(i + 1, j), 0.013)
      for (let k = 0; k < 3; k++) {
        const x = edge[0] + k * 0.04
        const end = edge[2] + (j ? 1 : -1) * (0.058 + 0.014 * Math.sin(i * 5 + k))
        m.rod(ivory, [x, edge[1], edge[2]], [x + 0.018, 0.009, end], 0.009, 0.005, 4)
      }
    }
  }
  yield
  // Stitched pillow, linen napkin and low timber serving board.
  cushion(m, pillow, -0.16, [0.89, 0.24, 0.51], 0x618a82, 0xe9d6a8)
  yield
  m.at(basket, 0.28, () => {
    // Split willow basket. Taper each row and alternate dark and light strands.
    for (let i = 0; i < 9; i++) {
      const r = 0.224 + i * 0.006
      m.lathe(
        i % 2 ? 0xb57740 : 0xd49754,
        [0, i * 0.029, 0],
        [
          [r, -0.016],
          [r + 0.005, 0.016],
          [r - 0.01, 0.016],
          [r - 0.014, -0.016],
        ],
        48,
      )
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10
      m.rod(
        oak,
        [0.22 * Math.cos(a), 0.01, 0.22 * Math.sin(a)],
        [0.273 * Math.cos(a), 0.246, 0.273 * Math.sin(a)],
        0.009,
      )
    }
    for (const y of [0.032, 0.092, 0.152, 0.212, 0.258]) {
      const radius = 0.23 + y * 0.199
      m.curve(
        y > 0.25 ? 0x945327 : 0xd69b55,
        Array.from({ length: 40 }, (_, i) => {
          const a = (i * Math.PI) / 20,
            r = radius + (i % 2 ? -0.003 : 0.007)
          return [r * Math.cos(a), y + 0.005 * Math.sin(10 * a), r * Math.sin(a)]
        }),
        y > 0.25 ? 0.014 : 0.009,
        60,
        true,
      )
    }
    provisions(m)
  })
  colliders.circle(picnic.x - 0.72, picnic.z - 0.6, 0.42)
  yield
  m.at(tray, trayAngle, () => teaTray(m))
  colliders.circle(kiteTarget[0], kiteTarget[2], 0.27)
  yield
  const mesh = m.mount(scene)
  mesh.position.copy(worldPoint(0, 0, 0))
}

export function* buildPicnic(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  yield* arrangement(scene, colliders)
  yield
  const drink = worldPoint(...tray).add(new T.Vector3(...cup).applyAxisAngle(new T.Vector3(0, 1, 0), trayAngle))
  drink.y += 0.129
  const vapor = steam(scene, [drink.toArray()], 0.22)
  const fly = makeKite(scene)
  let aloft = false,
    progress = 0
  const update = (dt: number, time: number) => {
    progress = clamp(progress + (aloft ? dt / 5 : -dt / 4))
    const lift = smooth(0, 1, progress)
    fly(time, lift)
    vapor(time)
  }
  update(0, 0)
  interactions.add(
    {
      point: new T.Vector3(...kiteTarget),
      range: 3.45,
      radius: 0.71,
      label: () => (aloft ? '慢慢收回纸鸢' : '放飞纸鸢'),
      use: () => {
        aloft = !aloft
        return {
          kind: 'toast',
          stamp: aloft ? 'kite' : undefined,
          text: aloft ? '风托住了纸鸢' : '把线绕回木轴上',
          sound: { kind: 'rustle' },
        }
      },
    },
    {
      point: new T.Vector3(...picnicTarget),
      range: 3.4,
      radius: 1.0,
      label: () => '躺在野餐毯上看云',
      use: () => ({
        kind: 'sit',
        eye: worldPoint(-0.24, 0.39, 0.68),
        yaw: -0.04,
        pitch: 0.39,
        rest: { exitLabel: '坐起身', posture: 'reclining' },
      }),
    },
  )
  return update
}
