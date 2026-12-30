import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { archedLeaf } from '../../core/botany'
import { oak, pine, bark, brass, iron, type Point } from '../../core/model'
import { ContactShadows } from '../../core/shade'
import { random } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { bambooWalk } from '../walks'
import { ground } from './terrain'

const base: Point = [22.85, ground(22.85, -3.65), -3.65]
const axle = 1.105
export const wheelPoint: Point = [base[0], base[1] + axle, base[2] + 0.28]
const palette = { woods: new Set([pine, oak, bark]), stones: new Set([0x737971]) }

function buildWheel(frame: T.Group) {
  const m = new CraftModel(palette)
  const count = 16,
    arc = (2 * Math.PI) / count
  for (let i = 0; i < count; i++) {
    const a = i * arc,
      rot: Point = [0, 0, a]
    const at = (r: number, z: number): Point => [Math.cos(a) * r, Math.sin(a) * r, z]
    m.box(i % 2 ? oak : pine, at(0.708, 0), [0.233, 0.038, 0.401], rot)
    for (const s of [-1, 1]) {
      m.box(bark, at(0.698, s * 0.218), [0.112, 0.281, 0.058], rot)
      m.box(oak, at(0.697, s * 0.251), [0.082, 0.275, 0.017], rot)
      m.rod(brass, at(0.692, s * 0.252), at(0.692, s * 0.271), 0.022)
      if (i % 2 === 0) m.box(pine, at(0.37, s * 0.185), [0.64, 0.064, 0.053], rot)
    }
  }
  m.rod(bark, [0, 0, -0.262], [0, 0, 0.262], 0.157, 0.157, 24)
  m.rod(brass, [0, 0, 0.248], [0, 0, 0.28], 0.13, 0.13, 24)
  const wheel = m.mount(frame)
  wheel.name = 'bamboo-waterwheel'
  wheel.position.y = axle
  return wheel
}

export function buildMill(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  bambooWalk.pave(scene, ground, [0x8c8a74, 0x9c9681, 0x999784, 0xb7ab91], 903)
  const frame = new T.Group()
  frame.position.set(...base)
  scene.add(frame)
  const wheel = buildWheel(frame),
    m = new CraftModel(palette),
    rnd = random(413)
  const shade = new ContactShadows()
  const [x, , z] = base
  // Hewn granite lip, with a shallow pool just above the lowest paddle.
  const water = 0.393,
    stone = 0x737971
  const rim = [
    [1.28, -0.37],
    [1.39, 0.28],
    [1.38, 0.42],
    [1.33, 0.48],
    [1.19, 0.48],
    [1.13, 0.435],
    [1.11, 0.19],
  ]
  m.patch(
    56,
    rim.length - 1,
    (u, v) => {
      const [r, y] = rim[Math.round(v * (rim.length - 1))]
      const a = u * Math.PI * 2,
        k = 1 + 0.018 * Math.sin(8 * a) + 0.013 * Math.cos(15 * a)
      return [
        [Math.sin(a) * r * k, y + 0.014 * Math.sin(a * 5), Math.cos(a) * r * 0.58 * k],
        v > 0.7 ? 0x555e53 : stone,
      ]
    },
    true,
    stone,
  )
  m.lump(0x438786, [0, water - 0.015, 0], [1.19, 0.018, 0.68], undefined, 2, 0.14)
  for (let i = 0; i < 28; i++) {
    const a = rnd() * Math.PI * 2,
      radius = 0.048 + 0.115 * rnd()
    m.bead(
      i % 3 === 0 ? 0x517439 : 0x778837,
      [1.31 * Math.sin(a), 0.468, 0.726 * Math.cos(a)],
      [radius, 0.036 + 0.018 * rnd(), radius * 0.72],
      [0, a, 0],
      0,
      0.12,
    )
  }
  for (const s of [-1, 1]) {
    const z = s * 0.379
    for (const k of [-1, 1]) m.rod(bark, [k * 0.403, 0.377, z], [0, axle, z], 0.055, 0.05)
    m.box(oak, [0, axle, z], [0.26, 0.15, 0.109])
    m.box(brass, [0, axle - 0.055, z], [0.27, 0.023, 0.12])
  }
  m.rod(iron, [0, axle, -0.465], [0, axle, 0.466], 0.053)
  m.rod(brass, [0, axle, 0.466], [0, axle, 0.507], 0.061)
  // A split bamboo chute, bound to its support above the left buckets.
  const culm = 0x81903e
  m.rod(culm, [-1.48, -0.48, 0], [-1.48, 2.19, 0], 0.093, 0.077, 14)
  for (let k = 0; k < 6; k++) m.tube(0x626c2d, [-1.48, 0.239 + k * 0.365, 0], 0.1, 0.102, 0.033, 14)
  m.rod(culm, [-1.49, 1.957, 0], [-0.805, 1.888, 0], 0.107, 0.098, 18)
  m.rod(0xe4c077, [-0.805, 1.888, 0], [-0.783, 1.886, 0], 0.097, 0.097, 18)
  m.rod(0x3e4326, [-0.782, 1.886, 0], [-0.778, 1.885, 0], 0.077, 0.077, 18)
  for (let i = 0; i < 4; i++) m.tube(bark, [-1.48, 1.773 + 0.022 * i, 0], 0.109, 0.109, 0.02, 16)
  for (const s of [-1, 1]) {
    const root: Point = [s * 1.57, s * 0.23, 0.493]
    m.stone(stone, root, [0.47, 0.27, 0.41], 0.55)
    for (let i = 0; i < 16; i++)
      archedLeaf(
        m,
        i % 3 === 0 ? 0x809440 : 0x4b7638,
        root,
        rnd() * 6.28,
        0.28 + rnd() * 0.38,
        0.28 + rnd() * 0.32,
        0.042,
      )
    colliders.circle(x + root[0], z + root[2], 0.56)
  }
  colliders.box(x - 0.11, z, 1.47, 0.7)
  shade.foot(base, 1.44, 0.8, 0.33, 0.62, 0, true, ground)
  shade.mount(scene, 'mill-shadows')
  m.mount(frame)

  const stream = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new T.Vector3(-0.78, 1.858, 0),
        new T.Vector3(-0.665, 1.814, 0),
        new T.Vector3(-0.571, 1.697, 0),
        new T.Vector3(-0.533, 1.51, 0),
      ]),
      16,
      0.035,
      9,
    ),
    new T.MeshPhongMaterial({ color: 0x9cdadd, emissive: 0x285357, transparent: true, opacity: 0.78 }),
  )
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xcbe5db, transparent: true, opacity: 0.8 }),
    36,
  )
  const drop = new T.Object3D()
  const rings = new T.InstancedMesh(
    new T.RingGeometry(0.94, 1, 32),
    new T.MeshBasicMaterial({ color: 0xc7efe1, transparent: true, opacity: 0.49, depthWrite: false }),
    6,
  )
  rings.boundingSphere = new T.Sphere(new T.Vector3(0, water, 0), 1.35)
  rings.instanceMatrix.setUsage(T.DynamicDrawUsage)
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  spray.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.6)
  frame.add(stream, spray, rings)
  stream.visible = spray.visible = rings.visible = false
  let open = false,
    speed = 0
  const point = new T.Vector3(...wheelPoint)
  interactions.add({
    point,
    radius: 0.76,
    range: 3.4,
    label: () => (open ? '关上引水闸' : '引水转动水车'),
    use: () => {
      open = !open
      return {
        kind: 'toast',
          stamp: open ? 'wheel' : undefined,
        text: open ? '竹渠里的水落了下来' : '水车慢慢停了',
        sound: { kind: open ? 'water' : 'rustle' },
      }
    },
  })
  return (dt: number, time: number, eye: T.Vector3) => {
    speed = T.MathUtils.damp(speed, open ? 1 : 0, open ? 1.65 : 2.25, dt)
    wheel.rotation.z += speed * dt * 1.13
    stream.visible = open
    rings.visible = spray.visible = speed > 0.02
    if (!spray.visible) return Infinity
    drop.rotation.x = -Math.PI / 2
    rings.material.opacity = 0.5 * speed
    for (let i = 0; i < rings.count; i++) {
      const t = (time * 1.07 + i / 6) % 1
      const r = 0.023 + 0.232 * t
      drop.position.set(i % 2 ? 0.49 : -0.76, water + 0.006, 0.018)
      drop.scale.set(r, r * 0.86, 1)
      drop.updateMatrix()
      rings.setMatrixAt(i, drop.matrix)
    }
    rings.instanceMatrix.needsUpdate = true
    drop.rotation.x = 0
    for (let i = 0; i < spray.count; i++) {
      const t = (time * (1.2 + 0.14 * (i % 5)) + i * 0.618) % 1,
        lower = i % 3 === 0
      const phase = wheel.rotation.z + i * 43
      const y = lower ? water + 0.39 * t * (1 - t) : 1.626 - 1.24 * t * t
      drop.position.set(
        lower ? 0.354 + t * 0.23 : -0.565 - 0.301 * t + 0.06 * Math.cos(phase),
        y,
        0.197 * Math.sin(phase) + 0.12 * t,
      )
      const r = speed * (0.009 + 0.005 * Math.cos(i))
      drop.scale.set(r, r * (lower ? 1.23 : 1.4 + 2.5 * t), r)
      drop.updateMatrix()
      spray.setMatrixAt(i, drop.matrix)
    }
    spray.instanceMatrix.needsUpdate = true
    return eye.distanceTo(point) + 14 * (1 - speed)
  }
}
