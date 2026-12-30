import * as T from 'three'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { smooth } from '../../core/shapes'
import type { Tabletop } from './pastimes'
import type { Site } from './site'

const papers = [
  { name: '海蓝', face: 0xfff6dc, lining: 0x297e93, border: 0x58b6be },
  { name: '柿红', face: 0xffe9c5, lining: 0xb43c24, border: 0xf16839 },
  { name: '青竹', face: 0xf0f3cd, lining: 0x386354, border: 0x72af66 },
]

function writingDesk(site: Site) {
  const m = new CraftModel({ woods: new Set([pine, bark, oak]), weaves: new Set([0x386354]) })
  site.foot(0, 0, 0.86, 0.665)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const u = 0.53 * s,
        v = 0.272 * k
      const h = site.foot(u, v, 0.156, 0.165)
      m.box(oak, [u, (h + 0.864) * 0.5, v], [0.081, 0.95 - h, 0.081])
      m.tube(brass, [u, 0.686, v], 0.062, 0.062, 0.027, 12)
      m.rod(bark, [s * 0.52, 0.54, v], [s * 0.214, 0.854, v], 0.034)
    }
    m.box(bark, [0.525 * s, 0.807, 0], [0.097, 0.136, 0.73])
  }
  for (let j = 0; j < 5; j++) m.box(pine, [0, 0.884, (j - 2) * 0.153], [1.35, 0.063, 0.151])
  // A pad held down against the wind, a metal clip and a worn pencil.
  m.at([-0.373, 0.918, -0.016], 0.19, () => {
    m.box(0x386354, [0, 0.006, 0], [0.336, 0.014, 0.42])
    for (let i = 0; i < 5; i++)
      m.box(papers[i % 3].face, [0, 0.015 + 0.003 * i, 0], [0.306, 0.003, 0.384], [0, 0.011 * i, 0])
    for (let j = 0; j < 10; j++) m.box(0x88a4af, [0.003, 0.029, -0.117 + 0.028 * j], [0.246, 0.001, 0.00155])
    m.box(iron, [0, 0.035, -0.184], [0.129, 0.014, 0.042])
    m.tube(brass, [0, 0.043, -0.184], 0.011, 0.011, 0.007, 10)
    m.rod(0xe49c28, [0.19, 0.009, -0.142], [0.205, 0.009, 0.105], 0.011, 0.011)
    m.rod(pine, [0.205, 0.009, 0.105], [0.207, 0.009, 0.137], 0.011, 0.001)
    m.rod(bark, [0.207, 0.009, 0.129], [0.207, 0.009, 0.138], 0.003, 0.001)
    m.rod(0xa34537, [0.19, 0.009, -0.14], [0.188, 0.009, -0.167], 0.011, 0.011)
  })
  for (let i = 0; i < 3; i++)
    m.box(papers[i].border, [0.461, 0.922 + i * 0.008, -0.157], [0.252, 0.007, 0.245], [0, i * 0.17 - 0.1, 0])
  // Turned brass paperweight holding the stacked letter sheets against the ridge wind.
  m.lathe(
    brass,
    [0.44, 0.942, -0.16],
    [
      [0.036, 0],
      [0.038, 0.012],
      [0.032, 0.02],
      [0.012, 0.028],
      [0.016, 0.04],
      [0, 0.044],
    ],
    18,
  )
  // The pennants mark the launch point from up the path.
  const h = site.foot(0.956, -0.14, 0.2, 0.2)
  m.rod(bark, [0.956, h - 0.05, -0.14], [0.956, 2.07, -0.14], 0.037, 0.023, 12)
  m.lathe(
    brass,
    [0.956, 2.055, -0.14],
    [
      [0.026, 0],
      [0.038, 0.02],
      [0.034, 0.05],
      [0.014, 0.078],
      [0, 0.09],
    ],
    16,
  )
  for (let i = 0; i < 3; i++)
    for (const dy of [0, -0.174])
      m.tube(brass, [0.956, 2.036 - 0.23 * i + dy, -0.14], 0.033, 0.033, 0.022, 12)
  m.mount(site.frame)
  const pennants = new Model(true)
  const baseCol = new T.Color(),
    foldCol = new T.Color(),
    tint = new T.Color()
  for (let i = 0; i < 3; i++) {
    const y = -0.23 * i
    const length = 0.46 - 0.048 * i
    baseCol.set(papers[i].border)
    foldCol.copy(baseCol).multiplyScalar(0.84)
    pennants.patch(10, 3, (u, v) => {
      const taper = 1 - u * 0.9
      const py = y - 0.087 - u * 0.022 + (v - 0.5) * 0.174 * taper
      const pz = u * (0.055 * Math.sin(u * 4.5 + i * 1.6) + 0.048 * u)
      tint.copy(baseCol).lerp(foldCol, 0.35 * (0.5 + 0.5 * Math.sin(u * 4.5 + i * 1.6)))
      return [[u * length, py, pz], tint]
    })
  }
  const streamer = pennants.build(
    site.frame,
    false,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
  )
  streamer.position.set(0.956, 2.036, -0.14)
  return streamer
}

// Split the sheet along the folds. The centre keel hangs under the wings,
// whose outer tips turn up slightly. Two thin bands wrap around the folds.
function paperPlane(palette: number) {
  const { face, lining, border } = papers[palette]
  const sheet = new Model(true)
  const nose: Point = [0, 0, -0.31],
    bottom: Point = [0, -0.069, 0.129]
  for (const s of [-1, 1]) {
    const fold: Point = [s * 0.026, 0.006, 0.172]
    const tip: Point = [s * 0.206, 0.026, 0.219]
    const outer: Point = [s * 0.218, 0.046, 0.235]
    sheet.face(lining, nose, bottom, fold)
    sheet.face(border, nose, tip, outer)
    function at(p: Point, v: number): Point {
      return [p[0] * v, p[1] * v, T.MathUtils.lerp(nose[2], p[2], v)]
    }
    const cuts = [0, 0.667, 0.7, 0.731, 0.819, 1]
    for (let i = 1; i < cuts.length; i++) {
      const col = [face, border, face, lining, face][i - 1]
      const a = at(fold, cuts[i - 1]),
        b = at(tip, cuts[i - 1])
      const c = at(fold, cuts[i]),
        d = at(tip, cuts[i])
      sheet.face(col, a, c, d)
      if (i !== 1) sheet.face(col, a, d, b)
    }
  }
  return sheet.toGeometry()
}

export function paperFlight(site: Site): Tabletop {
  const streamer = writingDesk(site)
  const pad = new T.Group()
  pad.name = 'paper-stack'
  site.frame.add(pad)
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const planes = papers.map((_, i) => {
    const m = new T.Mesh(paperPlane(i), material)
    m.name = 'folded-plane'
    pad.add(m)
    return m
  })
  const sky = new T.Group()
  sky.name = 'paper-flight'
  site.frame.add(sky)
  const flights = Array.from({ length: 7 }, () => {
    const plane = new T.Mesh(planes[0].geometry, material)
    plane.visible = false
    sky.add(plane)
    return { plane, age: 0, heading: 0, speed: 0, lift: 0, bank: 0 }
  })
  const eye: Point = [0, 1.605, 1.014]
  const aim = new T.Vector2()
  const onDesk = new T.Vector3(0.12, 0.961, 0.032)
  const folded = new T.Quaternion().setFromEuler(new T.Euler(-0.155, -0.53, 0, 'YXZ'))
  let paper = 0,
    next = 0,
    active = false,
    held = false,
    charge = 0,
    ready = 0
  function park() {
    pad.position.copy(onDesk)
    pad.quaternion.copy(folded)
    pad.scale.setScalar(0.91)
  }
  park()
  function select() {
    planes.forEach((p, i) => {
      p.visible = i === paper
    })
  }
  select()

  function hold(t: number) {
    const pull = held ? smooth(0, 0.93, charge) : 0
    const lean = held ? aim.y : 0
    const turn = held ? aim.x : -0.28
    pad.position.set(
      0.087 + 0.21 * turn,
      eye[1] - 0.197 + 0.156 * lean + 0.009 * Math.sin(t * 2.4),
      eye[2] - 0.818 + 0.115 * pull,
    )
    pad.rotation.set(
      0.414 + 0.38 * lean + 0.073 * pull,
      -turn,
      0.056 + 0.29 * turn + 0.044 * Math.sin(t * 2),
      'YXZ',
    )
    pad.scale.setScalar(0.83)
  }
  let clock = 0
  return {
    label: '放飞一架纸飞机',
    exit: '收好信纸',
    focus: 1.01,
    eye,
    pitch: -0.058,
    hint: '按住蓄力，滑动瞄准，松手放飞',
    enter() {
      active = true
      ready = 0
      hold(clock)
    },
    leave() {
      active = false
      held = false
      park()
    },
    cancel() {
      held = false
      charge = 0
    },
    extra: {
      label: '换张信纸',
      use() {
        paper = (paper + 1) % papers.length
        select()
        ready = 0
        return { kind: 'toast', text: '换成了' + papers[paper].name + '色的信纸', sound: { kind: 'rustle' } }
      },
    },
    gesture(phase, ray) {
      if (phase === 'start') {
        held = true
        charge = 0
        ready = 0
      }
      if (!held) return
      aim.set(
        T.MathUtils.clamp(Math.atan2(ray.direction.x, -ray.direction.z), -0.62, 0.62),
        T.MathUtils.clamp(ray.direction.y, -0.35, 0.61),
      )
      hold(clock)
      if (phase !== 'end') return
      const f = flights[next]
      next = (next + 1) % flights.length
      f.plane.geometry = planes[paper].geometry
      f.plane.position.copy(pad.position)
      f.plane.rotation.copy(pad.rotation)
      f.plane.scale.copy(pad.scale)
      f.plane.visible = true
      f.age = 0
      f.heading = aim.x
      f.speed = 3.6 + 4.1 * smooth(0, 0.93, charge)
      f.lift = f.speed * (0.19 + aim.y * 0.39)
      f.bank = pad.rotation.z
      held = false
      ready = 2.15
      park()
      return { sound: { kind: 'rustle' } }
    },
    update(dt, t) {
      clock = t
      streamer.rotation.y = 0.27 + 0.22 * Math.sin(t * 1.47)
      streamer.rotation.z = 0.058 * Math.sin(4.41 * t)
      if (active) {
        ready = Math.max(0, ready - dt)
        if (ready === 0) hold(t)
        else if (ready < 0.49) {
          const blend = smooth(0, 0.49, ready)
          hold(t)
          pad.position.lerp(onDesk, blend)
          pad.quaternion.slerp(folded, blend)
          pad.scale.setScalar(T.MathUtils.lerp(0.83, 0.91, blend))
        }
      }
      if (held) charge += dt
      for (const f of flights) {
        if (!f.plane.visible) continue
        const p = f.plane.position
        f.age += dt
        // Lose launch speed, catch a gentle updraft at the lip of the
        // plateau and bank with the crosswind before gliding into the haze.
        const updraft = smooth(-1, -4, p.z) * smooth(-10, -6, p.z)
        const breeze = Math.sin(t * 1.39 + f.age * 0.26)
        f.speed = T.MathUtils.damp(f.speed, 2.85, 0.43, dt)
        f.lift = T.MathUtils.damp(f.lift, -0.56 + 0.97 * updraft + 0.24 * breeze, 1.67, dt)
        f.bank = T.MathUtils.damp(f.bank, 0.51 * breeze + 0.15 * Math.sin(3 * t), 2.2, dt)
        f.heading -= f.bank * dt * 0.47
        p.x += (Math.sin(f.heading) * f.speed + 0.17) * dt
        p.y += f.lift * dt
        p.z -= Math.cos(f.heading) * f.speed * dt
        const pitch = T.MathUtils.damp(f.plane.rotation.x, Math.atan2(f.lift, f.speed) + 0.098, 5, dt)
        f.plane.rotation.set(pitch, -f.heading, f.bank, 'YXZ')
        f.plane.scale.setScalar(0.83 * smooth(10, 8, f.age))
        if (f.age >= 10 || p.y < site.floor(p.x, p.z) + 0.032) f.plane.visible = false
      }
    },
  }
}
