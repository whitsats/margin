import * as T from 'three'
import { Model, brass, oak, pine, type Point } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { mix, smooth } from '../../core/shapes'
import { floor, picnic } from './terrain'
import { kitePaper } from './kitePaper'

const reel = new T.Vector3(picnic.x + 0.94, picnic.y + 0.79, picnic.z - 1.22)
const rest = new T.Vector3(picnic.x + 0.79, picnic.y + 1.24, picnic.z - 1.5)
const parked = new T.Euler(-0.18, 0.65, 0.063, 'YXZ')
const height = 0.62,
  drop = 0.88,
  half = 0.845
const hitch: Point = [0, -0.025, 0.292]
const skin = (x: number, y: number) => 0.081 - 0.188 * x * x - 0.061 * y * y
const base: Point = [0, -drop, skin(0, -1)]
const silk = 0xffe3a5,
  cord = 0xbc3420,
  ink = 0x203e48

// Parameterise four bays across a single connected sheet. Only the unsupported
// paper bellies in the wind. The spars and the folded perimeter stay put.
function sail() {
  const columns = 48,
    rows = 32
  const p: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    give: number[] = []
  const at = (i: number, j: number) =>
    i === 0 ? 0 : i === columns ? 1 + (columns - 1) * (rows + 1) : 1 + (i - 1) * (rows + 1) + j
  for (let i = 0; i <= columns; i++) {
    const x = (i * 2) / columns - 1,
      w = 1 - Math.abs(x)
    for (let j = 0; j <= (w ? rows : 0); j++) {
      const v = (j * 2) / rows - 1,
        y = v * w
      const billow = Math.sin(Math.PI * Math.abs(x)) * Math.sin(Math.PI * Math.abs(v))
      const crease = 0.005 * Math.sin(x * 44 + y * 15) + 0.0035 * Math.sin(59 * y + x * 24)
      p.push(half * x, (y > 0 ? height : drop) * y, skin(x, y) - billow * (0.049 + crease))
      uv.push(0.5 + x * 0.5, 0.587 + (y * (y > 0 ? height : drop)) / 1.5)
      give.push(billow * (x < 0 ? -1 : 1))
    }
    if (!i) continue
    for (let j = 0; j < rows; j++) {
      const a = at(i - 1, j),
        b = at(i, j),
        c = at(i, j + 1),
        d = at(i - 1, j + 1)
      if (b !== c) indices.push(a, b, c)
      if (a !== d) indices.push(a, c, d)
    }
  }
  const geometry = new T.BufferGeometry()
  const position = new T.Float32BufferAttribute(p, 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, kitePaper())
  sheet.name = 'kite-paper'
  sheet.castShadow = true
  const normals = geometry.getAttribute('normal')
  if (normals instanceof T.BufferAttribute) normals.setUsage(T.DynamicDrawUsage)
  const flex = (t: number, lift: number) => {
    const a = lift * 0.012 * Math.sin(t * 4.82),
      b = lift * 0.01 * Math.cos(t * 4.33)
    for (let i = 0; i < give.length; i++) position.setZ(i, p[i * 3 + 2] + give[i] * (give[i] > 0 ? a : b))
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }
  return { sheet, flex }
}

function frame(kite: T.Group) {
  const m = new Model(true)
  const rib = (x: number, y: number, z: number): Point => [half * x, (y > 0 ? height : drop) * y, skin(x, y) + z]
  const arc = (point: (t: number) => Point) => Array.from({ length: 17 }, (_, i) => point(i / 16))
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      m.curve(
        0xcb843d,
        arc((t) => rib(side * t, sign * (1 - t), -0.002)),
        0.006,
        24,
      )
    }
    // Back of the bow, with whipped joints and reinforcement at each end.
    m.curve(
      pine,
      arc((t) => rib(side * t, 0, -0.014)),
      0.011,
      24,
    )
    for (const f of [0.052, 0.58, 0.938]) {
      for (let j = 0; j < 5; j++) {
        const x = side * (f + j * 0.005)
        m.rod(
          j === 0 || j === 4 ? ink : silk,
          rib(x, 0, -0.014),
          rib(x + 0.0046 * side, 0, -0.014),
          0.014,
          0.014,
          10,
        )
      }
    }
    m.curve(
      0x774529,
      arc((t) => rib(0, side * t, -0.013)),
      0.012,
      24,
    )
    for (const [x, y] of [
      [side * 0.239, 0],
      [0, side * 0.36],
    ]) {
      const foot = rib(x, y, 0.007)
      m.rod(0x966334, foot, hitch, 0.0023)
      m.lump(0xe4a655, foot, [0.018, 0.018, 0.009], undefined, 2)
      m.lump(0x783c27, [foot[0], foot[1], foot[2] + 0.007], [0.007, 0.007, 0.007], undefined, 2)
    }
    m.curve(
      cord,
      [
        [0, -0.02, 0.287],
        [side * 0.044, -0.027, 0.303],
        [side * 0.039, -0.007, 0.304],
        [0, -0.022, 0.293],
      ],
      0.0045,
      11,
    )
  }
  m.lump(cord, hitch, [0.016, 0.016, 0.014], undefined, 2)
  for (let i = 0; i < 6; i++) {
    const y = base[1] + i * 0.006
    m.rod(i === 3 ? silk : cord, [0, y, base[2]], [0, y + 0.006, base[2]], 0.019, 0.019, 10)
  }
  m.build(kite, false).name = 'kite-bamboo'
}

function windingDrum(scene: T.Scene) {
  const stand = new CraftModel({ woods: new Set([oak, pine]) })
  stand.rod(oak, [0, -0.86, 0], [0, -0.16, 0], 0.041, 0.035, 14)
  for (const s of [-1, 1]) {
    stand.curve(
      pine,
      [
        [0, -0.227, 0],
        [s * 0.113, -0.144, 0],
        [s * 0.141, -0.073, 0],
        [s * 0.141, 0.005, 0],
      ],
      0.021,
      16,
    )
    stand.rod(ink, [s * 0.115, 0, 0], [s * 0.163, 0, 0], 0.033, 0.033, 20)
  }
  // A small cradle catches the foot of the kite at the end of the return.
  const tip = new T.Vector3(...base).applyEuler(parked).add(rest).sub(reel)
  stand.rod(oak, [0, tip.y - 0.103, 0], [tip.x, tip.y - 0.037, tip.z], 0.023, 0.021, 12)
  stand.tube(brass, [tip.x, tip.y - 0.024, tip.z], 0.035, 0.025, 0.055, 20)
  for (let i = 0; i < 8; i++) stand.tube(i % 3 ? cord : silk, [0, -0.224 - i * 0.009, 0], 0.046, 0.046, 0.009, 16)
  stand.mount(scene, false).position.copy(reel)
  const m = new CraftModel({ woods: new Set([oak, pine]) })
  m.rod(0xe6c593, [-0.099, 0, 0], [0.099, 0, 0], 0.062, 0.062, 32)
  for (let j = -13; j <= 13; j++) {
    const x = j * 0.007
    m.rod(j % 4 === 0 ? 0xe8c48d : 0xffe6b8, [x - 0.003, 0, 0], [x + 0.003, 0, 0], 0.065, 0.065, 28)
  }
  for (const side of [-1, 1]) {
    const x = side * 0.105
    m.rod(pine, [x - side * 0.011, 0, 0], [x + 0.011 * side, 0, 0], 0.111, 0.111, 36)
    m.rod(oak, [x - 0.005, 0, 0], [x + 0.005, 0, 0], 0.114, 0.114, 36)
    m.rod(brass, [side * 0.149, 0, 0], [side * 0.17, 0, 0], 0.02, 0.02, 16)
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3
      m.lump(brass, [side * 0.116, 0.078 * Math.sin(a), 0.078 * Math.cos(a)], [0.005, 0.008, 0.008], undefined, 1)
    }
  }
  m.rod(ink, [0.17, 0, 0], [0.17, 0.083, 0], 0.013, 0.012, 12)
  m.rod(brass, [0.17, 0.083, 0], [0.259, 0.083, 0], 0.009, 0.01, 12)
  m.rod(oak, [0.19, 0.083, 0], [0.251, 0.083, 0], 0.019, 0.017, 18)
  const drum = m.mount(scene, false)
  drum.name = 'kite-drum'
  drum.position.copy(reel)
  return drum
}

// Lay the two hems along the same moving centre line. Each ribbon has a
// fixed fabric length, including its section resting on the slope.
function streamer(scene: T.Scene, side: number) {
  const n = 52
  const g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((n + 1) * 15), 3).setUsage(T.DynamicDrawUsage)
  const tint: number[] = [],
    tri: number[] = []
  const shade = new T.Color()
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j < 5; j++) {
      const hem = j === 0 || j === 4
      shade.set(hem || i === 8 || i === 46 || i === 48 ? silk : side < 0 ? 0xe23820 : 0xea9520)
      tint.push(shade.r, shade.g, shade.b)
      const k = i * 5 + j
      if (i < n && j < 4) tri.push(k, k + 1, k + 5, k + 1, k + 6, k + 5)
    }
  }
  g.setAttribute('position', pos)
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.setIndex(tri)
  const ribbon = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  ribbon.name = 'kite-streamer'
  ribbon.frustumCulled = false
  scene.add(ribbon)
  const center = new T.Vector3(),
    dir = new T.Vector3(),
    cross = new T.Vector3()
  const step = (side < 0 ? 3.6 : 2.87) / n
  const offsets = [-1, -0.8, 0, 0.8, 1]
  return (origin: T.Vector3, time: number, lift: number) => {
    center.copy(origin)
    const breeze = 0.075 + 0.925 * lift
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = side * 1.27 + time * 3.39 - 13 * u
      const roll = side * 0.4 + (1.24 * Math.sin(a * 0.57) - 0.31 * Math.sin(a)) * breeze
      const ground = center.y < picnic.y + 1 ? floor(center.x, center.z) + 0.038 : -Infinity
      const free = smooth(0, 0.44, center.y - ground)
      dir.set(
        -0.55 + 0.22 * side + 0.59 * breeze * Math.sin(a),
        -1.3 + 0.48 * breeze * Math.cos(a * 0.96),
        -0.42 + 0.26 * breeze * Math.cos(a * 0.78),
      )
      dir.normalize()
      if (i) {
        // Turn along the slope on touchdown, keeping the length of every
        // segment even where the turf slopes down away from the spool.
        if (center.y + dir.y * step < ground) {
          dir
            .set(-0.89 + 0.23 * Math.sin(a * 0.79), 0, -0.38 + 0.21 * side + 0.28 * Math.cos(u * 12 + side))
            .normalize()
          const target = floor(center.x + dir.x * step, center.z + dir.z * step) + 0.038
          const slope = T.MathUtils.clamp((target - center.y) / step, -0.99, 0.99)
          dir.multiplyScalar(Math.sqrt(1 - slope * slope))
          dir.y = slope
        }
        center.addScaledVector(dir, step)
      }
      cross
        .set(0, free - 1, free)
        .cross(dir)
        .normalize()
      cross.applyAxisAngle(dir, roll * free)
      const width = (side < 0 ? 0.048 : 0.036) * (0.31 + 0.69 * smooth(0, 0.072, u)) * (1 - 0.44 * u ** 6)
      for (let j = 0; j < 5; j++) {
        const w = offsets[j] * width
        pos.setXYZ(i * 5 + j, center.x + w * cross.x, center.y + w * cross.y, center.z + w * cross.z)
      }
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
  }
}

export function makeKite(scene: T.Scene) {
  const kite = new T.Group()
  kite.name = 'paper-kite'
  const { sheet, flex } = sail()
  kite.add(sheet)
  frame(kite)
  scene.add(kite)
  const drum = windingDrum(scene)
  const streamers = [streamer(scene, -1), streamer(scene, 1)]
  const sections = 48
  const g = new T.BufferGeometry()
  const line = new T.BufferAttribute(new Float32Array((sections + 1) * 3), 3).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', line)
  const thread = new T.Line(g, new T.LineBasicMaterial({ color: 0x694a34, transparent: true, opacity: 0.76 }))
  thread.frustumCulled = false
  thread.name = 'kite-thread'
  scene.add(thread)
  const tie = new T.Vector3(),
    tip = new T.Vector3(),
    guide = reel.clone()
  let previousLift = -1
  return (time: number, lift: number) => {
    if (previousLift === 0 && lift === 0) return
    previousLift = lift
    kite.position.set(
      rest.x + lift * (5.1 + 2.35 * Math.sin(time * 0.32)),
      rest.y + lift * (10.75 + 0.72 * Math.sin(time * 0.87)) + 1.6 * Math.sin(Math.PI * lift),
      rest.z - lift * (14.8 + 1.5 * Math.cos(time * 0.38)),
    )
    kite.rotation.set(
      mix(parked.x, 0.51 + 0.066 * Math.sin(time * 1.15), smooth(0, 0.47, lift)),
      mix(parked.y, -0.25 + 0.12 * Math.sin(time * 0.84), smooth(0, 0.51, lift)),
      mix(parked.z, 0.08 + 0.26 * Math.sin(time * 1.02), lift),
      'YXZ',
    )
    flex(time, lift)
    tie
      .set(...hitch)
      .applyQuaternion(kite.quaternion)
      .add(kite.position)
    tip
      .set(...base)
      .applyQuaternion(kite.quaternion)
      .add(kite.position)
    const distance = reel.distanceTo(tie)
    drum.rotation.x = -distance / 0.065
    guide.set(reel.x + 0.073 * Math.sin(distance * 1.7), reel.y + 0.065, reel.z)
    for (let i = 0; i <= sections; i++) {
      const t = i / sections,
        slack = 4 * t * (1 - t)
      line.setXYZ(
        i,
        mix(guide.x, tie.x, t) + slack * lift * 0.31 * Math.sin(time * 0.61 + t),
        mix(guide.y, tie.y, t) - slack * lift * 1.16,
        mix(guide.z, tie.z, t) + slack * 0.055,
      )
    }
    line.needsUpdate = true
    for (const update of streamers) update(tip, time, lift)
  }
}
