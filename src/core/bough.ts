import { Color, Vector3 } from 'three'
import { smooth, type Batch, type XYZ } from './shapes'

export type Section = [center: XYZ, radius: number, color: number]

// A branch is a continuous sweep. Reuse both rings at a bend, including
// their normals and colour, so a change of direction cannot open a slit.
// Only the two ends have caps. No extra draw calls or per-tree materials.
export function bough(batch: Batch, path: Section[], sides: number, parentRadius = 0) {
  const center = new Vector3(),
    incoming = new Vector3(),
    outgoing = new Vector3()
  const tangent = new Vector3(),
    u = new Vector3(),
    v = new Vector3()
  const radial = new Vector3()
  const origin = path[0][0]
  const seed = path[0][0][0] * 2.671 + path[0][0][2] * 0.748
  const rings = Array.from({ length: sides * 2 }, () => ({
    point: new Vector3(),
    normal: new Vector3(),
    color: new Color(),
  }))
  const emit = (i: number) => {
    const { point, normal, color } = rings[i]
    batch.vertex(point, normal, color)
  }
  for (let k = 0; k < path.length; k++) {
    const [p, r, tint] = path[k]
    center.fromArray(p)
    const prev = path[Math.max(0, k - 1)],
      next = path[Math.min(k + 1, path.length - 1)]
    incoming.fromArray(prev[0]).sub(center).negate()
    outgoing.fromArray(next[0]).sub(center)
    const slope = (prev[1] - next[1]) / (incoming.length() + outgoing.length())
    tangent.copy(incoming.normalize()).add(outgoing.normalize()).normalize()
    // Transport the section frame from its predecessor. Projecting on
    // the new tangent plane avoids an abrupt spin on near-vertical limbs.
    if (!k) Math.abs(tangent.x) < 0.87 ? u.set(1, 0, 0) : u.set(0, 0, 1)
    u.addScaledVector(tangent, -u.dot(tangent)).normalize()
    v.crossVectors(u, tangent)
    const current = (k % 2) * sides,
      last = sides - current
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides
      const rib = Math.sin(3 * a + seed + k * 0.21) + 0.58 * Math.cos(5 * a - seed - k * 0.33)
      const { point, normal, color } = rings[current + i]
      normal.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      point.copy(center).addScaledVector(normal, r * (1 + 0.044 * rib))
      normal.addScaledVector(tangent, slope).normalize()
      color.setHex(tint).multiplyScalar(1 + 0.088 * rib)
      // Match the light on the parent trunk across the widening collar,
      // then let the branch take over as it clears the trunk.
      if (parentRadius && k < 3) {
        radial.set(point.x - origin[0], 0, point.z - origin[2])
        const contact = 1 - smooth(0.72, 1.68, radial.length() / parentRadius)
        normal.lerp(radial.normalize(), 0.85 * contact).normalize()
      }
    }
    if (k)
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        emit(last + i)
        emit(current + i)
        emit(last + j)
        emit(last + j)
        emit(current + i)
        emit(current + j)
      }
    if (!k || k === path.length - 1) {
      for (let i = 1; i < sides - 1; i++) {
        emit(current)
        emit(current + i + (k ? 1 : 0))
        emit(current + i + (k ? 0 : 1))
      }
    }
  }
}

// Round a woody elbow while keeping both endpoints on the source branch
// and in the leaf spray. A short collar raises the limb out of the trunk.
export function limb(
  batch: Batch,
  base: Section,
  bend: Section,
  tip: Section,
  detailed: boolean,
  parentRadius: number,
) {
  if (!detailed) {
    bough(batch, [base, bend, tip], 5)
    return
  }
  const between = (s: Section, t: number): Section => {
    const p = s[0],
      q = bend[0],
      a = 1 - t
    return [[p[0] * a + q[0] * t, p[1] * a + q[1] * t, p[2] * a + q[2] * t], s[1] * a + bend[1] * t, bend[2]]
  }
  const reach = Math.hypot(bend[0][0] - base[0][0], bend[0][2] - base[0][2])
  const collar = between(base, Math.min(0.42, parentRadius / Math.max(0.01, reach)))
  collar[0][1] += base[1] * 0.47
  collar[1] *= 1.13
  collar[2] = base[2]
  const near = between(base, 0.78),
    far = between(tip, 0.78)
  const joint: XYZ = [0, 0, 0]
  for (let i = 0; i < 3; i++) joint[i] = 0.25 * (near[0][i] + far[0][i]) + 0.5 * bend[0][i]
  bough(
    batch,
    [
      [base[0], Math.min(base[1] * 1.14, parentRadius * 0.81), base[2]],
      collar,
      near,
      [joint, bend[1], bend[2]],
      far,
      tip,
    ],
    8,
    parentRadius,
  )
}
