import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { bark, brass, pine } from '../../core/model'
import type { Pastime } from '../../core/scene'
import { random } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { buildMapleLeafGeo } from './maple'
import { ground, pathX } from './terrain'

const z = 18.3,
  x = pathX(z)
const rackX = -0.14,
  rackZ = 18.65
const rackY = ground(rackX, rackZ)
export const broomPoint = new T.Vector3(rackX, rackY + 0.63, rackZ)

function bambooBroom(scene: T.Scene) {
  const stand = new CraftModel({ woods: new Set([bark, pine]), stones: new Set([0x686a5a]) })
  stand.at([rackX, rackY, rackZ], 0, () => {
    stand.lump(0x686a5a, [0.16, 0.045, -0.12], [0.22, 0.14, 0.21], undefined, 2)
    stand.bead(0x6f803c, [0.24, 0.11, -0.06], [0.09, 0.025, 0.08], undefined, 0, 0.12)
    stand.rod(bark, [0.16, 0, -0.12], [0.16, 0.96, -0.12], 0.037, 0.032, 12)
    stand.tube(brass, [0.16, 0.955, -0.12], 0.034, 0.034, 0.018, 12)
    stand.rod(bark, [0.16, 0.88, -0.12], [0.16, 0.91, 0.08], 0.026, 0.022, 10)
    stand.rod(bark, [0.16, 0.91, 0.08], [0.16, 0.98, 0.08], 0.021, 0.016, 10)
    stand.curve(
      0x8b3a24,
      [
        [0.125, 0.86, -0.12],
        [0.16, 0.91, -0.085],
        [0.195, 0.86, -0.12],
        [0.16, 0.84, -0.155],
      ],
      0.008,
      14,
      true,
    )
  })
  stand.mount(scene)
  const m = new CraftModel({
    woods: new Set([0xa08543, 0x705633, pine, 0xc6974f, 0xddb367, 0x96562b, 0xcc9847]),
    weaves: new Set([0x813526, 0x902d1e, 0xe2aa52]),
  })
  const rng = random(919)
  m.rod(0xa08543, [0, 0.29, 0], [0, 1.55, 0], 0.026, 0.019, 14)
  for (let i = 0; i < 5; i++) {
    const y = 0.43 + 0.23 * i
    m.tube(0x705633, [0, y, 0], 0.028, 0.027, 0.016, 14)
    m.tube(pine, [0, y + 0.009, 0], 0.027, 0.026, 0.007, 14)
  }
  m.curve(
    0x813526,
    [
      [0, 1.52, 0],
      [-0.04, 1.603, 0],
      [0, 1.65, 0],
      [0.04, 1.603, 0],
      [0, 1.52, 0],
    ],
    0.006,
    18,
  )
  // Gently curved natural bamboo twigs fanning out from the wrapped collar.
  for (let i = 0; i < 72; i++) {
    const u = i / 36 - 1,
      d = (rng() - 0.5) * 0.056
    const hue = [0xc6974f, 0xddb367, 0x96562b, 0xcc9847][i % 4]
    const bot: [number, number, number] = [u * 0.22, 0.016 * rng() + u * u * 0.024, d]
    const mid: [number, number, number] = [u * 0.105, 0.205, d * 0.72 + Math.sin(i) * 0.006]
    const top: [number, number, number] = [u * 0.022, 0.365, d * 0.48]
    m.rod(hue, bot, mid, 0.0046, 0.0068, 5)
    m.rod(hue, mid, top, 0.0068, 0.0085, 5)
  }
  // Curved braided crimson & rattan binding loops hugging the tapered twig bundle.
  for (const [y, col, thick] of [
    [0.17, 0x902d1e, 0.009],
    [0.195, 0xe2aa52, 0.007],
    [0.292, 0x902d1e, 0.009],
    [0.316, 0xe2aa52, 0.0075],
  ] as const) {
    const w = 0.226 - y * 0.56
    const d = 0.036 - y * 0.022
    m.curve(
      col,
      [
        [-w, y, 0],
        [-w * 0.6, y, d],
        [w * 0.6, y, d],
        [w, y, 0],
        [w * 0.6, y, -d],
        [-w * 0.6, y, -d],
      ],
      thick,
      20,
      true,
    )
    for (let i = -2; i <= 2; i++) {
      const px = i * w * 0.36
      m.rod(0xe2aa52, [px, y - 0.012, -d], [px, y + 0.012, d], 0.004, 0.004, 4)
    }
  }
  const broom = m.mount(scene, false)
  broom.name = 'bamboo-broom'
  return broom
}

// The south flagstones follow the hillside with a 5.2 cm rise.
const paving = (px: number, pz: number) => ground(px, pz) + 0.062
const limit = T.MathUtils.clamp
export function buildSweeping(scene: T.Scene, interactions: InteractionList) {
  const broom = bambooBroom(scene)
  const rng = random(715)
  const count = 165
  const colors = [0xb33316, 0xff9d24, 0xd84916, 0xd37419, 0xa22c1b, 0xf1be36]
  const leaves = new T.InstancedMesh(
    buildMapleLeafGeo(),
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    count,
  )
  leaves.name = 'swept-maples'
  leaves.receiveShadow = true
  leaves.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Keep culling conservative as whole piles move and fly up.
  leaves.boundingSphere = new T.Sphere(new T.Vector3(x, ground(x, z), z), 3)
  scene.add(leaves)
  const tint = new T.Color()
  const litter = Array.from({ length: count }, (_, i) => {
    leaves.setColorAt(i, tint.set(colors[i % colors.length]))
    const position = new T.Vector2(x + (rng() - 0.5) * 2.41, z + (rng() - 0.5) * 1.98)
    return {
      position,
      start: position.clone(),
      end: position.clone(),
      yaw: rng() * 6.28,
      size: 0.79 + rng() * 0.66,
      tier: rng(),
      lift: 0,
      flight: 0,
      duration: 0,
      spin: 0,
    }
  })
  const pose = new T.Object3D()
  const hit = new T.Vector3(),
    cursor = new T.Vector2(),
    last = new T.Vector2()
  let active = false,
    dragging = false,
    dirty = true,
    hush = 0

  function rack() {
    active = false
    broom.position.set(rackX - 0.045, rackY, rackZ)
    broom.rotation.set(0, -0.24, -0.18)
  }
  rack()
  function placeBroom(px: number, pz: number, angle: number) {
    broom.position.set(px, paving(px, pz) + 0.035, pz)
    broom.rotation.set(0.33, angle - 0.52, -0.57, 'YXZ')
  }

  function scatter() {
    for (const l of litter) {
      l.start.copy(l.position)
      l.end.set(x + (rng() - 0.5) * 2.5, z + (rng() - 0.5) * 2.06)
      l.duration = 0.86 + rng() * 1.07
      l.flight = l.duration
      l.spin = (rng() - 0.5) * 9
    }
    dirty = true
  }

  // Step along the entire drag, so a single fast swipe still catches leaves
  // between samples. A little sideways slip keeps the pile from becoming a line.
  function push() {
    const distance = cursor.distanceTo(last)
    if (distance < 0.002) return false
    const steps = Math.ceil(distance / 0.046)
    const dx = (cursor.x - last.x) / steps,
      dz = (cursor.y - last.y) / steps
    let moved = false
    for (let i = 0; i < steps; i++) {
      last.x += dx
      last.y += dz
      for (const l of litter) {
        const p = l.position
        if (l.flight || p.distanceToSquared(last) > 0.084) continue
        const slip = (l.tier - 0.5) * 0.23
        p.x = limit(p.x + dx - dz * slip, x - 1.36 + l.tier * 0.15, x + 1.36 - l.tier * 0.15)
        p.y = limit(p.y + dz + dx * slip, z - 1.14 + l.tier * 0.17, z + 1.14 - l.tier * 0.17)
        l.yaw += 0.13 * (l.tier - 0.5)
        moved = true
      }
    }
    dirty ||= moved
    return moved
  }

  const pastime: Pastime = {
    hint: '拖动竹扫帚，把红叶拢成一堆',
    cancel() {
      dragging = false
    },
    gesture(phase, ray) {
      if (ray.direction.y > -0.1) {
        dragging = false
        return
      }
      if (phase === 'start') dragging = true
      if (!dragging) return
      if (phase === 'end') dragging = false
      let h = paving(x, z)
      for (let i = 0; i < 4; i++) {
        ray.at((h - ray.origin.y) / ray.direction.y, hit)
        h = paving(hit.x, hit.z)
      }
      cursor.set(limit(hit.x, x - 1.48, x + 1.48), limit(hit.z, z - 1.25, z + 1.25))
      if (phase === 'start') last.copy(cursor)
      placeBroom(cursor.x, cursor.y, limit((cursor.x - last.x) * 2, -0.48, 0.48))
      if (!push()) return
      if (hush > 0) return { stamp: 'sweep' }
      hush = 0.19
      return { stamp: 'sweep', sound: { kind: 'sweep' } }
    },
  }
  interactions.add({
    point: broomPoint,
    radius: 0.91,
    range: 3.65,
    label: () => '拿起竹扫帚',
    use: () => {
      active = true
      placeBroom(x + 0.46, z + 0.58, 0)
      return {
        kind: 'sit',
        eye: new T.Vector3(x, ground(x, z) + 1.76, z + 1.34),
        yaw: 0,
        pitch: -0.9,
        rest: {
          posture: 'standing',
          exitLabel: '放下扫帚',
          pastime,
          leave: rack,
          extra: {
            label: '踢散落叶',
            use: () => {
              scatter()
              return { kind: 'toast', text: '又是一阵红叶雨', sound: { kind: 'rustle' } }
            },
          },
        },
      }
    },
  })

  function update(dt: number) {
    if (active && hush > 0) hush -= dt
    if (!dirty) return
    dirty = false
    for (let i = 0; i < count; i++) {
      const l = litter[i],
        p = l.position
      let tilt = 0
      if (l.flight > 0) {
        l.flight = Math.max(0, l.flight - dt)
        const t = 1 - l.flight / l.duration
        const arc = 4 * t * (1 - t)
        p.lerpVectors(l.start, l.end, 1 - (1 - t) ** 2)
        p.x += Math.sin(t * 8 + l.tier * 6) * arc * 0.16
        l.lift = arc * (0.42 + 0.65 * l.tier)
        l.yaw += dt * l.spin
        tilt = Math.sin(t * 13 + l.spin) * arc
        dirty = true
      } else {
        let nearby = 0
        for (const other of litter) {
          if (other.tier < l.tier && other.position.distanceToSquared(p) < 0.027) nearby++
        }
        l.lift = Math.min(0.22, 0.008 * nearby) + l.tier * 0.009
      }
      pose.position.set(p.x, paving(p.x, p.y) + l.lift, p.y)
      pose.rotation.set(0.17 + tilt, 0, 0)
      pose.rotateY(l.yaw)
      pose.scale.setScalar(l.size)
      pose.updateMatrix()
      leaves.setMatrixAt(i, pose.matrix)
    }
    leaves.instanceMatrix.needsUpdate = true
  }
  update(0)
  return update
}
