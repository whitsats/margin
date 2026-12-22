import * as T from 'three'
import { iron, brass, type Point } from '../../core/model'
import { grip, ivory, ochre, portrait, Tailor } from './portrait'
import { smooth } from '../../core/shapes'

function pullover(root: T.Group, color: number, scarf: number, waving: boolean) {
  const m = new Tailor()
  const h = waving ? 0 : 0.036
  m.fit(color, [
    [-0.357, 0],
    [-0.357, 0.165, 0.124],
    [-0.094, 0.192, 0.148],
    [0.035, 0.181, 0.136],
    [0.153, 0.179, 0.126],
    [0.248 + h, 0.19, 0.126],
    [0.294 + h, 0.196, 0.117],
    [0.324 + h, 0.174, 0.096],
    [0.35 + h, 0.103, 0.074],
    [0.355 + h, 0],
  ])
  m.oval(0xefaa7c, [0, 0.385 + h, 0.041], [0.068, 0.114, 0.069])
  m.curve(
    0x562f2a,
    [
      [0, -0.342, 0.126],
      [0, -0.094, 0.149],
      [0, -0.032, 0.142],
      [0, 0.11, 0.132],
      [0, 0.208, 0.128],
      [0, 0.26 + h, 0.126],
      [0, 0.31 + h, 0.117],
    ],
    0.0065,
    10,
  )
  for (let i = 0; i < 3; i++) m.oval(brass, [0.016, 0.066 + i * 0.088, 0.138 - i * 0.004], [0.012, 0.012, 0.006])
  m.fit(scarf, [
    [0.281 + h, 0.099, 0.09],
    [0.296 + h, 0.155, 0.138],
    [0.318 + h, 0.164, 0.143],
    [0.349 + h, 0.139, 0.132],
    [0.365 + h, 0.116, 0.113],
    [0.377 + h, 0.075, 0.074],
  ])
  m.fit(scarf, [
    [0.314 + h, 0.139, 0.136],
    [0.342 + h, 0.163, 0.139],
    [0.373 + h, 0.15, 0.121],
    [0.398 + h, 0.11, 0.106],
    [0.401 + h, 0.066, 0.077],
    [0.396 + h, 0.043, 0.048, 0.02],
    [0.383 + h, 0, 0, 0.025],
  ])
  if (waving) {
    // Flattened knitted scarf end tucked into the coat.
    m.at([-0.087, 0.296, 0.122], -0.31, () => {
      m.fit(scarf, [
        [-0.163, 0, 0, 0.047],
        [-0.163, 0.044, 0.016, 0.047],
        [-0.126, 0.042, 0.018, 0.049],
        [-0.053, 0.047, 0.022, 0.019],
        [0.016, 0.043, 0.026],
      ])
      for (let i = -3; i <= 3; i++) {
        m.rod(scarf, [i * 0.012, -0.162, 0.044], [i * 0.012 - 0.004, -0.184 - 0.005 * Math.cos(i), 0.046], 0.0045)
      }
      m.fit(ivory, [
        [-0.145, 0.045, 0.019, 0.047],
        [-0.138, 0.045, 0.019, 0.047],
      ])
    })
    // One elbow against the inside of the basket and one forearm on the lip.
    m.curve(
      color,
      [
        [0.091, 0.253, 0],
        [0.149, 0.262, 0.01],
        [0.195, 0.222, 0.05],
        [0.221, 0.129, 0.156],
        [0.203, 0.103, 0.259],
        [0.126, 0.092, 0.395],
      ],
      0.062,
      21,
    )
    m.oval(ivory, [0.121, 0.093, 0.398], [0.068, 0.065, 0.039], [0, -0.53, 0])
    m.oval(0x9a3d2f, [0.073, 0.076, 0.473], [0.057, 0.047, 0.078], [0.08, -0.37, 0])
    m.oval(0xa04729, [0.008, 0.091, 0.475], [0.025, 0.024, 0.047], [0, -0.636, 0])
    m.curve(
      color,
      [
        [-0.083, 0.253, 0],
        [-0.144, 0.259, 0.009],
        [-0.197, 0.247, 0.048],
        [-0.239, 0.207, 0.125],
        [-0.25, 0.19, 0.174],
      ],
      0.071,
      14,
    )
  }
  m.build(root, false)
}

function knitSleeve(root: T.Group, color: number) {
  const elbow = new T.Group()
  elbow.name = 'balloon-wave'
  elbow.position.set(-0.25, 0.19, 0.174)
  root.add(elbow)
  const m = new Tailor()
  m.oval(color, [0, 0, 0], [0.075, 0.076, 0.076])
  m.fit(color, [
    [0, 0.075],
    [0.067, 0.079],
    [0.148, 0.068],
    [0.184, 0.072],
    [0.217, 0.057],
    [0.231, 0.05],
  ])
  m.fit(ivory, [
    [0.205, 0.054],
    [0.209, 0.064],
    [0.244, 0.064],
    [0.252, 0.052],
    [0.253, 0.04],
    [0.25, 0],
  ])
  m.fit(ochre, [
    [0.221, 0.065],
    [0.23, 0.065],
  ])
  m.build(elbow, false)
  const palm = new T.Group()
  palm.position.y = 0.235
  elbow.add(palm)
  const mitten = new Tailor()
  mitten.fit(0xb04430, [
    [-0.009, 0.036, 0.033],
    [0.019, 0.046, 0.034],
    [0.073, 0.053, 0.032],
    [0.115, 0.048, 0.03],
    [0.138, 0.032, 0.022],
    [0.148, 0.013, 0.014],
    [0.15, 0],
  ])
  mitten.oval(0xad4027, [0.054, 0.056, 0.011], [0.021, 0.042, 0.021], [0.16, 0, -0.59])
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    mitten.rod(ivory, [0, 0.079, 0.033], [0.025 * Math.sin(a), 0.079 + 0.025 * Math.cos(a), 0.031], 0.003)
  }
  mitten.build(palm, false)
  return (t: number, greeting: number) => {
    // The palm makes a short arc above the shoulder, then rests on the basket.
    elbow.rotation.set(2.02 - 1.715 * greeting, 0.021, -0.294 + 0.363 * greeting, 'YXZ')
    palm.rotation.set(
      -0.335 * (1 - greeting) + 0.034 * Math.sin(t * 3.4),
      -0.31 * greeting,
      0.06 + greeting * 0.366 * Math.sin(4.036 * t),
    )
  }
}

function fieldSleeves(root: T.Group, color: number, face: T.Group) {
  const m = new Tailor()
  const upper = new Tailor()
  const elbows = [-1, 1].map((s) => {
    const joint = new T.Vector3(s * 0.23, 0.148, 0.165)
    upper.curve(
      color,
      [
        [s * 0.081, 0.291, 0],
        [s * 0.145, 0.298, 0.012],
        [s * 0.198, 0.278, 0.053],
        [s * 0.222, 0.2, 0.111],
        joint.toArray(),
      ],
      0.069,
      11,
    )
    upper.oval(color, joint.toArray(), [0.073, 0.072, 0.072])
    return joint
  })
  upper.build(root, false)
  m.fit(color, [
    [0, 0.069],
    [0.15, 0.073],
    [0.56, 0.067],
    [0.722, 0.061],
    [0.776, 0.066],
    [0.861, 0.055],
  ])
  m.fit(0x214949, [
    [0.836, 0.051],
    [0.854, 0.058],
    [0.961, 0.057],
    [0.972, 0.047],
    [0.97, 0],
  ])
  m.fit(0xdcb780, [
    [0.88, 0.0585],
    [0.901, 0.0585],
  ])
  const left = m.build(root, false)
  const right = left.clone()
  root.add(right)
  const axis = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  const sleeves = [left, right]
  for (const sleeve of sleeves) sleeve.name = 'balloon-sleeve'
  return () => {
    face.updateMatrix()
    for (let i = 0; i < 2; i++) {
      dir.copy(grip[i]).applyMatrix4(face.matrix).sub(elbows[i])
      const sleeve = sleeves[i]
      sleeve.position.copy(elbows[i])
      sleeve.scale.y = dir.length()
      sleeve.quaternion.setFromUnitVectors(axis, dir.normalize())
    }
  }
}

function traveller(rig: T.Group, waving: boolean, other: boolean) {
  const root = new T.Group()
  root.name = waving ? 'balloon-waving' : 'balloon-watching'
  root.position.set(waving ? -0.274 : 0.277, 0, waving ? 0.378 : 0.321)
  rig.add(root)
  const jacket = waving ? (other ? 0x397c86 : 0xb9432b) : other ? 0x905233 : 0x23575a
  pullover(root, jacket, waving ? ochre : 0x943533, waving)
  const { face, blink } = portrait(root, waving, other)
  const wave = waving ? knitSleeve(root, jacket) : null
  const adjust = waving ? null : fieldSleeves(root, jacket, face)
  return (time: number) => {
    const t = time + (other ? 5.24 : 0)
    const greeting = smooth(-0.52, 0.326, Math.cos((t - 3.6) * 0.539))
    if (waving) {
      root.rotation.y = 0.027
      face.rotation.set(
        0.178 + 0.138 * greeting + 0.034 * Math.sin(t * 1.19),
        0.196 * (1 - greeting) + 0.073 * Math.cos(t * 0.88),
        0.052 * Math.sin(t * 1.33) + 0.07 * greeting,
        'YXZ',
      )
      wave!(t, greeting)
      blink!(t)
    } else {
      root.rotation.y = 0.068 * Math.sin(t * 0.46 + 0.79)
      face.rotation.set(0.264 + 0.083 * Math.cos(t * 0.82), 0.156 * Math.sin(t * 0.49 + 0.82), -0.023, 'YXZ')
      adjust!()
    }
  }
}

// A continuous woven sleeve. Adjacent rows cross opposite sides of the
// same stakes. Shade the turned edges in the mesh to keep distant rows quiet.
function wicker(rig: T.Group, b: Tailor) {
  const radius = (y: number) => 0.918 + y * 0.126
  const sides = 120,
    stakes = 40
  const xyz: number[] = [],
    rgb: number[] = [],
    indices: number[] = []
  const tint = new T.Color()
  const tones = [0xcf8b4a, 0xc68444, 0xd99a5a, 0xcb8948, 0xd69352]
  const profile = [
    [0, -0.007, 0.61],
    [0.16, 0, 0.92],
    [0.62, 0.003, 1],
    [0.88, 0.001, 1.04],
    [1, -0.007, 0.7],
  ]
  for (let row = 0; row < 18; row++) {
    const base = xyz.length / 3
    profile.forEach(([v, r, shade], j) => {
      const y = -0.914 + 0.046 * (row + v)
      for (let i = 0; i < sides; i++) {
        const a = (2 * Math.PI * i) / sides
        const weave = Math.cos(stakes * 0.5 * a + row * Math.PI)
        const d = radius(y) + 0.019 + r + 0.013 * weave
        xyz.push(d * Math.sin(a), y, d * Math.cos(a))
        tint
          .set(tones[row % tones.length])
          .multiplyScalar(shade * (0.84 + 0.13 * weave + 0.033 * Math.sin(11 * a + 5 * row)))
        rgb.push(tint.r, tint.g, tint.b)
        if (!j) continue
        const k = base + j * sides + i,
          l = base + j * sides + ((i + 1) % sides)
        indices.push(k - sides, l - sides, k, k, l - sides, l)
      }
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const wrap = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))
  rig.add(wrap)
  const hide = 0x78402b
  b.lathe(
    0x835032,
    [0, 0, 0],
    [
      [0, -0.987],
      [0.794, -0.987],
      [radius(-0.945), -0.945],
      [radius(-0.04), -0.04],
      [0.85, -0.035],
      [0.72, -0.868],
      [0, -0.868],
    ],
    80,
  )
  for (let i = 0; i < stakes; i++) {
    const a = (2 * Math.PI * i) / stakes
    const stake = (y: number): Point => [(radius(y) + 0.013) * Math.sin(a), y, (radius(y) + 0.013) * Math.cos(a)]
    b.rod(0xb47037, stake(-0.92), stake(-0.078), 0.012, 0.012, 7)
  }
  b.lathe(
    hide,
    [0, 0, 0],
    [
      [0.753, -0.976],
      [0.794, -0.998],
      [0.823, -0.986],
      [0.845, -0.96],
      [0.851, -0.909],
      [0.84, -0.899],
      [0.773, -0.91],
    ],
    80,
  )
  b.lathe(
    hide,
    [0, 0, 0],
    [
      [0.856, -0.104],
      [0.946, -0.1],
      [0.96, -0.086],
      [0.964, -0.016],
      [0.958, 0.008],
      [0.939, 0.026],
      [0.87, 0.03],
      [0.844, 0.019],
      [0.833, -0.011],
      [0.837, -0.088],
      [0.86, -0.103],
    ],
    96,
  )
  b.lathe(
    0xa96136,
    [0, 0, 0],
    [
      [0.954, -0.07],
      [0.965, -0.067],
      [0.965, -0.054],
      [0.954, -0.05],
    ],
    96,
  )
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4
    b.at([0, 0, 0], a, () => {
      b.rod(hide, [0, -0.925, 0.842], [0, -0.016, 0.956], 0.029, 0.032, 12)
      for (const y of [-0.164, -0.84]) {
        const z = radius(y) + 0.063
        b.oval(brass, [0, y, z], [0.023, 0.023, 0.012])
      }
      if (i % 2 === 0) {
        // Gathered canvas ballast, suspended by its neck from the leather band.
        b.curve(
          0x673d2c,
          [
            [0, -0.145, 0.965],
            [0, -0.22, 0.982],
            [0, -0.283, 1],
            [0, -0.335, 1.009],
          ],
          0.012,
          8,
        )
        b.fit(0xe3b36c, [
          [-0.694, 0, 0, 0.981],
          [-0.689, 0.061, 0.055, 0.981],
          [-0.667, 0.095, 0.083, 0.982],
          [-0.609, 0.117, 0.099, 0.98],
          [-0.536, 0.109, 0.095, 0.984],
          [-0.447, 0.085, 0.079, 0.996],
          [-0.372, 0.047, 0.044, 1.009],
          [-0.343, 0.037, 0.037, 1.012],
          [-0.297, 0.059, 0.052, 1.014],
          [-0.304, 0, 0, 1.014],
        ])
        b.fit(hide, [
          [-0.366, 0.041, 0.041, 1.01],
          [-0.36, 0.051, 0.05, 1.01],
          [-0.337, 0.049, 0.049, 1.011],
          [-0.33, 0.04, 0.04, 1.012],
        ])
        b.fit(0xad6839, [
          [-0.621, 0.117, 0.101, 0.981],
          [-0.608, 0.119, 0.101, 0.981],
          [-0.593, 0.118, 0.101, 0.981],
        ])
      }
    })
  }
}

export function* basket(canopy: T.Mesh, other: boolean) {
  const rig = new T.Group()
  rig.name = 'balloon-basket'
  rig.position.y = -8.54
  canopy.add(rig)
  const b = new Tailor()
  const rim = 0x74422a
  wicker(rig, b)
  for (const sign of [-1, 1])
    for (const back of [-1, 1]) {
      const x = 0.698 * sign,
        z = 0.562 * back
      b.rod(iron, [x, 0, z], [x, 1.553, z], 0.023, 0.026, 10)
      b.rod(0xb96f39, [x, -0.075, z], [x, 0.346, z], 0.042, 0.038, 10)
      for (const k of [-1, 1])
        b.rod(rim, [x, 1.53, z], [x * (k > 0 ? 1 : 0.46), 2.244, z * (k > 0 ? 0.57 : 1.2)], 0.014)
      if (back > 0) b.rod(iron, [x, 1.536, z], [x, 1.536, -z], 0.025)
      if (sign > 0) b.rod(iron, [x, 1.536, z], [-x, 1.536, z], 0.025)
    }
  b.rod(iron, [-0.711, 1.521, 0], [0.711, 1.521, 0], 0.047)
  b.tube(iron, [0, 1.63, 0], 0.203, 0.152, 0.274, 24)
  for (let i = 0; i < 4; i++) b.tube(brass, [0, 1.552 + i * 0.051, 0], 0.204, 0.204, 0.019, 20)
  b.build(rig, false)
  const flame = new T.Mesh(new T.ConeGeometry(0.127, 0.51, 14), new T.MeshBasicMaterial({ color: 0xffc657 }))
  rig.add(flame)
  yield
  const wave = traveller(rig, true, other)
  yield
  const watch = traveller(rig, false, other)
  const point = new T.Vector3()
  const closeup = { point: new T.Vector3(), span: 1.29 * canopy.scale.x }
  return {
    point,
    closeup,
    update(time: number, pulse: number) {
      wave(time)
      watch(time)
      flame.scale.y = 0.12 + 0.86 * pulse
      flame.position.y = 1.77 + 0.25 * flame.scale.y
      rig.rotation.y = Math.atan2(1.8 - canopy.position.x, -29.1 - canopy.position.z) - canopy.rotation.y
      // Track the cabin at normal magnification and the space between the
      // two faces when close. The anchor ignores small head gestures.
      rig.localToWorld(point.set(0, 0.235, 0))
      rig.localToWorld(closeup.point.set(0, 0.51, 0.38))
    },
  }
}
