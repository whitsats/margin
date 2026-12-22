import type { ContactShadows } from '../../core/shade'
import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { Model, iron, brass, type Point } from '../../core/model'
import { pitch, paint } from './coach'

const radius = 0.318
const hub = 0x53606a,
  steel = 0x8b9597,
  shadow = 0x222931

// The axle boxes stay on their springs. Rotate only the wheel and the bolted
// faceplate, using the train's travelled distance even through deceleration.
export function bogies(group: T.Group, m: Model) {
  const disc = new Model(true)
  const lathe = (color: number, x: number, len: number, r: number) => {
    disc.rod(color, [x - len / 2, 0, 0], [x + len / 2, 0, 0], r, r, 32)
  }
  lathe(shadow, -0.065, 0.025, 0.342)
  lathe(steel, 0, 0.12, radius)
  lathe(iron, 0.067, 0.025, 0.278)
  lathe(shadow, 0.082, 0.011, 0.22)
  lathe(hub, 0.094, 0.026, 0.161)
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4
    disc.lump(steel, [0.107, 0.129 * Math.sin(a), 0.129 * Math.cos(a)], [0.013, 0.012, 0.012], undefined, 1)
  }
  disc.box(0xe3b767, [0.09, 0.241, 0], [0.012, 0.069, 0.036])
  const proto = disc.build(group)
  proto.removeFromParent()
  const wheels = new T.InstancedMesh(proto.geometry, proto.material, 24)
  wheels.name = 'train-wheels'
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(wheels)
  const centers: T.Vector3[] = []
  for (const cz of [-pitch, 0, pitch]) {
    m.box(shadow, [0, 0.699, cz], [2.482, 0.162, 12.36])
    m.box(iron, [0, 0.407, cz], [1.616, 0.414, 4.17])
    for (const s of [-1, 1]) {
      for (const end of [-1, 1]) {
        const z = cz + end * 3.954
        m.box(iron, [s * 0.937, 0.517, z], [0.172, 0.127, 2.21])
        for (const dz of [-0.764, 0.764]) {
          centers.push(new T.Vector3(s * 0.72, radius, z + dz))
          m.rod(shadow, [0, radius, z + dz], [s * 0.97, radius, z + dz], 0.094, 0.094, 12)
          m.box(hub, [s * 0.959, 0.382, z + dz], [0.112, 0.254, 0.279])
          m.rod(steel, [s * 1.014, radius, z + dz], [s * 1.057, radius, z + dz], 0.084, 0.084, 18)
          m.rod(brass, [s * 1.06, radius, z + dz], [s * 1.07, radius, z + dz], 0.045, 0.045, 12)
        }
        m.box(iron, [s * 0.928, 0.18, z], [0.178, 0.068, 0.79])
        for (const dz of [-0.165, 0.165])
          for (let i = 0; i < 6; i++)
            m.tube(i % 2 ? shadow : hub, [s * 0.921, 0.237 + i * 0.04, z + dz], 0.112, 0.112, 0.04, 12)
        m.rod(shadow, [s * 0.923, 0.242, z - 0.346], [s * 0.923, 0.492, z - 0.517], 0.055)
        m.rod(shadow, [s * 0.923, 0.242, z + 0.346], [s * 0.923, 0.492, z + 0.517], 0.055)
      }
      for (let j = 0; j < 4; j++) {
        m.box(hub, [s * 0.828, 0.403, cz + (j - 1.5) * 0.996], [0.056, 0.345, 0.902])
        for (let k = 0; k < 4; k++)
          m.box(shadow, [s * 0.857, 0.342 + k * 0.044, cz + (j - 1.5) * 0.996], [0.016, 0.018, 0.544])
      }
    }
  }
  const pose = new T.Object3D()
  return (travel: number) => {
    for (let i = 0; i < centers.length; i++) {
      const p = centers[i]
      pose.position.copy(p)
      pose.rotation.set(travel / radius, p.x > 0 ? 0 : Math.PI, 0, 'XYZ')
      pose.updateMatrix()
      wheels.setMatrixAt(i, pose.matrix)
    }
    wheels.instanceMatrix.needsUpdate = true
  }
}

export function collector(m: Model) {
  m.box(paint.roof, [0, 3.29, 0], [1.16, 0.104, 1.88])
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      m.tube(0x844c37, [s * 0.443, 3.396, d * 0.857], 0.082, 0.078, 0.162, 12)
      m.rod(iron, [s * 0.443, 3.468, d * 0.855], [s * 0.443, 3.737, d * 0.953], 0.029)
      m.rod(iron, [s * 0.443, 3.737, d * 0.953], [s * 0.443, 4.047, 0], 0.022)
      m.rod(iron, [s * 0.443, 3.468, d * 0.855], [s * 0.443, 3.737, -d * 0.953], 0.019)
    }
  }
  m.box(iron, [0, 4.056, 0], [1.509, 0.043, 0.153])
  m.box(0xc59552, [0, 4.085, 0], [1.352, 0.026, 0.084])
}
// Rail heads, contact wire and moving parts use the same datum. The posts
// stay on the far side of the line and clear the timber crossing.
export const railTop = 2.225
export const railAxis = 4.6
export const portalZ = 81
// Allow the last car to recede into darkness before the nose reaches the end.
export const darkDepth = 26
export const tunnelLength = 72
export const contact = railTop + 4.098
export function rails(m: Model, start: number, end: number, shade?: ContactShadows) {
  for (let z = start + 0.46; z < end; z += 0.92) {
    if (Math.abs(z) < 78) shade?.foot([4.6, 2, z], 1.225, 0.12, 0.116, 0.41)
    m.box(0x473832, [4.6, 2.04, z], [2.45, 0.11, 0.24])
    if (Math.abs(z) > 34 || (z > 8.6 && z < 12.7)) continue
    for (const x of [3.88, 5.32]) {
      m.box(0x454042, [x, 2.102, z], [0.34, 0.016, 0.171])
      for (const d of [-1, 1]) m.tube(iron, [x + d * 0.117, 2.119, z], 0.022, 0.023, 0.019, 6)
    }
  }
  for (const x of [3.88, 5.32]) {
    for (let a = start; a < end; a += 14) {
      const length = Math.min(14, end - a),
        z = a + length / 2
      m.box(0x645450, [x, 2.161, z], [0.054, 0.108, length])
      m.box(0x404449, [x, 2.115, z], [0.154, 0.023, length])
      m.box(0x95a0a8, [x, railTop - 0.018, z], [0.089, 0.036, length])
    }
  }
}
export function trackwork(m: Model, colliders: ColliderSet, shade: ContactShadows) {
  rails(m, -portalZ, portalZ, shade)
  for (let z = -73; z <= 59; z += 22) {
    const x = 7.86
    m.tube(0x54565a, [x, 2.17, z], 0.18, 0.251, 0.694, 12)
    m.rod(iron, [x, 2.3, z], [x, 7.435, z], 0.095, 0.059, 10)
    m.rod(iron, [x, 7.13, z], [4.34, 7.13, z], 0.041)
    m.rod(iron, [x, 5.875, z], [5.449, 7.13, z], 0.034)
    for (let i = 0; i < 4; i++) m.tube(0x874c36, [4.6, 7.04 - 0.05 * i, z], 0.069, 0.069, 0.045, 12)
    m.rod(0x574342, [4.6, 7.15, z], [4.6, contact, z], 0.016)
    m.tube(0xfff4e6, [x, 7.447, z], 0.06, 0.082, 0.045, 12)
    colliders.circle(x, z, 0.39)
    const end = z + 22
    const line = (t: number): Point => [4.6, 6.865 - 0.283 * Math.sin(Math.PI * t), z + t * 22]
    m.rod(0x303e47, [4.6, contact, z], [4.6, contact, end], 0.014)
    m.curve(0x303e47, [line(0), line(0.25), line(0.5), line(0.75), line(1)], 0.012, 10)
    for (const t of [0.25, 0.5, 0.75]) m.rod(iron, line(t), [4.6, contact, z + t * 22], 0.009)
  }
  m.rod(0x303e47, [railAxis, contact, -portalZ], [railAxis, contact, -73], 0.014)
}
