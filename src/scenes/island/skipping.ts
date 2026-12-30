import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { Model } from '../../core/model'
import type { Pastime } from '../../core/scene'
import { ContactShadows } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { seaLevel } from './surf'
import { ground } from './terrain'

const x = 12,
  z = 74.75
export const skippingPoint = new T.Vector3(x, ground(x, z) + 0.25, z)

function flatStones(scene: T.Scene) {
  const palette = [0x44535b, 0x708983, 0xd4b58b, 0x897970, 0xb7c6bd]
  const m = new CraftModel({ woods: new Set(), stones: new Set(palette) })
  const shade = new ContactShadows()
  const rand = random(287)
  function pebble(px: number, pz: number, size: number, lift = 0) {
    const y = ground(px, pz)
    m.lump(
      palette[Math.floor(rand() * palette.length)],
      [px, y + lift, pz],
      [size, size * 0.37, size * 0.78],
      [0.16, rand() * 6, 0.1 * rand()],
      2,
      0.07,
    )
    if (!lift) shade.add([px, y, pz], size * 1.1, size, 0.55, 0, true, ground)
  }
  // Follow the low strip from the shell hollow to the last walkable shelf.
  for (const [cx, cz] of [
    [13, 52],
    [10, 55],
    [9, 58],
    [9, 62],
    [10.5, 66],
    [12, 70],
    [12, 73.4],
  ]) {
    for (let i = 0; i < 6; i++) pebble(cx + rand() - 0.5, cz + rand() * 1.7, 0.055 + rand() * 0.11)
  }
  for (let i = 0; i < 19; i++) pebble(x + (rand() - 0.5) * 2.2, z - rand() * 0.65, 0.08 + rand() * 0.12)
  for (let i = 0; i < 5; i++)
    pebble(x + 0.033 * Math.sin(i), z, 0.35 - i * 0.05, 0.08 + 0.157 * i - 0.011 * i * i)
  m.mount(scene).name = 'skipping-stones'
  shade.mount(scene)
}

export function buildSkipping(scene: T.Scene, interactions: InteractionList) {
  flatStones(scene)
  const eye = new T.Vector3(x, ground(x, z) + 1.22, z + 0.28)
  const geometry = new T.IcosahedronGeometry(1, 1)
  const slate = new Model(true)
  slate.lump(0x485659, [0, 0, 0], [1, 1, 1], undefined, 2)
  for (const u of [0.21, 0.31]) {
    slate.curve(
      0xcacdba,
      Array.from({ length: 20 }, (_, i) => {
        const a = (i * Math.PI) / 10
        return [u + Math.sin(a) * 0.12, Math.cos(a) * 0.954, Math.sin(a) * 0.967]
      }),
      u < 0.3 ? 0.052 : 0.023,
      28,
      true,
    )
  }
  const pebble = slate.toGeometry()
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.43 })
  const group = new T.Group()
  group.name = 'skipping-flight'
  scene.add(group)
  const stones = Array.from({ length: 5 }, () => {
    const mesh = new T.Mesh(pebble, material)
    mesh.scale.set(0.095, 0.027, 0.073)
    mesh.visible = false
    group.add(mesh)
    return { mesh, velocity: new T.Vector3(), hits: 0 }
  })
  const ripples = Array.from({ length: 18 }, () => ({ x: 0, z: 0, age: 3 }))
  const foam = new T.MeshBasicMaterial({
    color: 0xe1ffff,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })
  const ringMaterial = new T.MeshBasicMaterial({
    color: 0xd6ffff,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const rings = new T.InstancedMesh(
    new T.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2),
    ringMaterial,
    ripples.length * 2,
  )
  const drops = new T.InstancedMesh(geometry, foam, ripples.length * 12)
  rings.name = 'skipping-ripples'
  drops.name = 'skipping-spray'
  for (const mesh of [rings, drops]) {
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    group.add(mesh)
  }
  const pose = new T.Object3D()
  const tint = new T.Color()
  let next = 0,
    ripple = 0,
    charging = false,
    held = 0,
    angle = 0
  function aim() {
    const mesh = stones[next].mesh
    mesh.visible = true
    const power = smooth(0, 1.15, held)
    mesh.position.set(eye.x - 0.11 + angle * 0.19, eye.y - 0.43 + power * 0.09, eye.z + 0.81 - power * 0.21)
    mesh.rotation.set(-0.19, angle + power * 1.34, 0.42 - 0.28 * power)
  }

  const pastime: Pastime = {
    hint: '按住蓄力，左右滑动瞄准，松手打水漂',
    cancel() {
      if (charging) stones[next].mesh.visible = charging = false
    },
    gesture(phase, ray) {
      if (phase === 'start') {
        charging = true
        held = 0
      }
      if (!charging) return
      angle = T.MathUtils.clamp(Math.atan2(ray.direction.x, ray.direction.z), -0.48, 0.48)
      aim()
      if (phase !== 'end') return
      const stone = stones[next]
      const power = smooth(0, 1.15, held)
      const speed = 7.1 + 5.8 * power
      stone.velocity.set(Math.sin(angle) * speed, -1.2 + power * 0.85, Math.cos(angle) * speed)
      stone.hits = 0
      next = (next + 1) % stones.length
      charging = false
      return { stamp: 'skip' }
    },
  }

  interactions.add({
    point: skippingPoint,
    radius: 1.05,
    range: 4.1,
    label: () => '捡块扁石打水漂',
    use: () => ({
      kind: 'sit',
      eye,
      yaw: Math.PI,
      pitch: -0.31,
      rest: { posture: 'standing', exitLabel: '放下石片', pastime },
    }),
  })

  return (dt: number, time: number) => {
    if (!group.visible && !charging && !stones.some((s) => s.mesh.visible)) return
    let note: number | undefined
    if (charging) {
      held += dt
      aim()
    }
    for (const s of stones) {
      if (!s.mesh.visible || (charging && s === stones[next])) continue
      const p = s.mesh.position,
        v = s.velocity
      // Resolve even the shortest bounce on a slow frame, against the same swell as the boat.
      for (let left = dt; left > 0; ) {
        const h = Math.min(1 / 90, left)
        left -= h
        p.addScaledVector(v, h)
        p.y -= 4.905 * h * h
        v.y -= 9.81 * h
        s.mesh.rotation.y += h * 24
        const surface = seaLevel(p.x, p.z, time - left)
        if (p.y > surface || v.y > 0) continue
        const r = ripples[ripple++ % ripples.length]
        r.x = p.x
        r.z = p.z
        r.age = -h * 0.5
        note = s.hits++
        v.x *= 0.83
        v.z *= 0.83
        if (Math.hypot(v.x, v.z) < 4.2 || s.hits >= 6) {
          s.mesh.visible = false
          break
        }
        p.y = surface + 0.025
        v.y = 2.05 * Math.pow(0.81, s.hits - 1)
        s.mesh.rotation.z *= 0.55
      }
    }
    rings.count = drops.count = 0
    for (const r of ripples) {
      if (r.age >= 2.1) continue
      const age = (r.age += dt)
      const y = seaLevel(r.x, r.z, time) + 0.035
      for (const delay of [0, 0.17]) {
        const t = age - delay
        if (t < 0 || t >= 1.9) continue
        const radius = 0.084 + 0.92 * t
        pose.position.set(r.x, y, r.z)
        pose.scale.set(radius, 1, radius)
        pose.updateMatrix()
        rings.setMatrixAt(rings.count, pose.matrix)
        rings.setColorAt(rings.count++, tint.setScalar(1 - smooth(0.25, 2, t)))
      }
      if (age > 0.6) continue
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4
        const lift = age * (1.4 + (i % 5) * 0.38 - 4.905 * age)
        if (lift <= 0) continue
        pose.position.set(r.x + Math.sin(a) * age, y + lift, r.z + (0.45 + Math.cos(a)) * age)
        pose.scale.set(0.024, 0.032 + lift * 0.12, 0.024)
        pose.updateMatrix()
        drops.setMatrixAt(drops.count++, pose.matrix)
      }
    }
    group.visible = charging || rings.count > 0 || stones.some((s) => s.mesh.visible)
    rings.instanceMatrix.needsUpdate = drops.instanceMatrix.needsUpdate = true
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true
    return note
  }
}
