import * as T from 'three'
import { addWinterberryTwig, winterBarkWoods, winterBerryGlaze } from '../../core/botany'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { bark, type Point } from '../../core/model'
import { ContactShadows } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { ground } from './terrain'

const x = -29,
  z = -9,
  y = ground(x, z)
const snow = 0xe5f3ff
export const logPoint: Point = [x, y + 0.52, z]

function pinecone(m: CraftModel, pos: Point, angle: number) {
  m.at(pos, angle, () => {
    m.lump(0x482a1a, [0, 0, 0], [0.052, 0.054, 0.106], undefined, 1)
    for (let i = 0; i < 33; i++) {
      const a = 2.4 * i,
        t = i / 33
      const r = 0.044 * Math.sin(Math.PI * (0.13 + t * 0.84)) ** 0.6
      m.lump(
        i % 3 ? 0xae6941 : 0xd29358,
        [Math.sin(a) * r, Math.cos(a) * r, t * 0.185 - 0.092],
        [0.023, 0.014, 0.037],
        [-0.5, 0, -a],
        0,
      )
    }
  })
}

function makeWinterberryShrub(seed: number) {
  const shrub = new CraftModel({ woods: winterBarkWoods, glaze: winterBerryGlaze })
  const rng = random(seed)
  // Four asymmetrically arching woody stems rise from a clustered root crown.
  const stems = 4
  const a0 = rng() * Math.PI * 2
  for (let i = 0; i < stems; i++) {
    const a = a0 + i * 2.399 + (rng() - 0.5) * 0.42
    const spread = 0.24 + rng() * 0.34
    const rise = 0.58 + rng() * 0.46
    const offset = 0.025 + rng() * 0.035
    addWinterberryTwig(
      shrub,
      [Math.cos(a) * offset, -0.05, Math.sin(a) * offset],
      Math.cos(a) * spread,
      rise,
      Math.sin(a) * spread,
      rng,
      { dense: i < 2, snowCap: i % 2 === 0, leaves: true, baseRadius: 0.011 + rng() * 0.004 },
    )
  }
  const holder = new T.Group()
  const built = shrub.mount(holder, false)
  return { geometry: built.geometry, material: built.material }
}

function winterberries(scene: T.Scene, colliders: ColliderSet) {
  const drifts = new CraftModel({ woods: new Set() })
  const rng = random(832)
  const sites: [number, number, number, number][] = []
  // A few twigs at the edge of the post shelter, taller bunches beyond
  // the boulder. The same plant recurs on sheltered banks across the valley.
  for (const [cx, cz, h] of [
    [-19.8, 1.3, 0.64],
    [-21, -2.6, 0.83],
    [-24, -5.7, 0.69],
    [-29.8, -9, 0.96],
    [-28, -7.4, 0.65],
    [-31, 13, 1.05],
    [-29, 24, 0.88],
    [-13, -25, 0.91],
    [-16, -27, 0.66],
    [12, 15, 0.72],
    [21, 5.3, 0.68],
    [32, -16, 1],
    [34, -15, 0.67],
    [18, -32, 0.84],
    [25, 24, 0.96],
  ]) {
    if (colliders.hits(cx, cz)) continue
    const base = ground(cx, cz)
    sites.push([cx, base, cz, h])
    // A low snow drift hugs the slope at the roots, even across a terrain triangle.
    drifts.patch(
      14,
      4,
      (u, v) => {
        const a = u * Math.PI * 2,
          r = h * (1 - v) * (0.48 + 0.055 * Math.sin(3 * a))
        const px = cx + r * Math.sin(a),
          pz = cz + 0.72 * r * Math.cos(a)
        const rise = h * (0.125 * Math.sin(1.76 * v) - 0.032)
        return [[px, ground(px, pz) + rise, pz], snow]
      },
      true,
    )
  }
  drifts.mount(scene, false).name = 'winter-berry-drifts'
  if (!sites.length) return
  const variants = [makeWinterberryShrub(8321), makeWinterberryShrub(8329)]
  const pose = new T.Object3D()
  for (let v = 0; v < variants.length; v++) {
    const picked = sites.filter((_, idx) => idx % 2 === v)
    if (!picked.length) continue
    const inst = new T.InstancedMesh(variants[v].geometry, variants[v].material, picked.length)
    inst.name = v === 0 ? 'winter-berries' : 'winter-berries-alt'
    inst.receiveShadow = true
    picked.forEach(([cx, base, cz, h], idx) => {
      pose.position.set(cx, base, cz)
      pose.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI * 2, (rng() - 0.5) * 0.08)
      pose.scale.set(h * (0.94 + rng() * 0.14), h, h * (0.94 + rng() * 0.14))
      pose.updateMatrix()
      inst.setMatrixAt(idx, pose.matrix)
    })
    inst.computeBoundingSphere()
    scene.add(inst)
  }
}

export function buildSnowLog(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  winterberries(scene, colliders)
  const log = new T.Group()
  log.name = 'snowbound-log'
  // Lay the trunk along the contour, with its sawn end towards the approach.
  const yaw = Math.atan2(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
  const dx = 1.35 * Math.cos(yaw),
    dz = -1.35 * Math.sin(yaw)
  log.position.set(x, y, z)
  log.rotation.y = yaw
  scene.add(log)
  colliders.segment(x - dx, z - dz, x + dx, z + dz, 0.49)
  const shade = new ContactShadows()
  shade.foot([x, y, z], 1.33, 0.21, 0.24, 0.44, yaw, true, ground)
  shade.mount(scene, 'snow-log-shadow')
  const m = new CraftModel({ woods: new Set([bark]) })
  const rng = random(683)
  const grain = new T.Color()
  m.patch(
    64,
    21,
    (u, v) => {
      const a = 2 * Math.PI * u
      const ridge = Math.sin(17 * a + Math.sin(6 * v + 3 * a)) + 0.53 * Math.sin(28 * a + 9 * v)
      const r = 0.249 + 0.036 * v + 0.012 * ridge + 0.009 * Math.cos(5 * a)
      grain.set(0x815542).multiplyScalar(0.9 + 0.26 * ridge + 0.14 * rng())
      return [[(v - 0.5) * 2.7, 0.16 + r * Math.cos(a), r * Math.sin(a)], grain]
    },
    true,
    bark,
  )
  m.rod(bark, [-1.35, 0.16, 0], [1.35, 0.16, 0], 0.232, 0.264, 28)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const r = (0.223 + side * 0.016) * (1 - i * 0.167)
      const d = 1.351 + 0.003 * i
      m.rod(i % 2 ? 0xb58058 : 0xd6a574, [side * d, 0.16, 0], [side * (d + 0.004), 0.16, 0], r, r, 22)
    }
    for (let i = 0; i < 5; i++) {
      const u = side * (0.56 + i * 0.132)
      m.lump(snow, [u, 0.392 + u * 0.015, rng() * 0.06], [0.296, 0.136 + rng() * 0.032, 0.243], [0.1, 0, 0], 2)
    }
    m.rod(bark, [side * 0.96, 0.28, 0], [side * 1.05, 0.62, -0.21], 0.075, 0.05)
    m.lump(snow, [side * 1.05, 0.62, -0.21], [0.063, 0.037, 0.057], undefined, 1)
  }
  pinecone(m, [-0.065, 0.484, -0.05], -1.33)
  pinecone(m, [0.112, 0.483, 0.01], 0.67)
  m.mount(log)
  const powder = new CraftModel({ woods: new Set() })
  for (let i = 0; i < 4; i++) {
    powder.lump(snow, [(i - 1.5) * 0.15, 0.016, rng() * 0.026], [0.31, 0.139 + rng() * 0.024, 0.259], undefined, 2)
  }
  const cap = powder.mount(log, false)
  cap.name = 'log-powder'
  cap.position.y = 0.406
  const flakes = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ color: snow, transparent: true, opacity: 0.76, depthWrite: false }),
    92,
  )
  flakes.name = 'brushed-snow'
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  flakes.boundingSphere = new T.Sphere(new T.Vector3(0, 0.4, -0.52), 1.6)
  flakes.count = 0
  log.add(flakes)
  const specks = Array.from({ length: flakes.instanceMatrix.count }, () => ({
    x: (rng() - 0.5) * 0.76,
    lift: 0.43 + rng() * 1.8,
    drift: rng() * 1.2,
    size: 0.004 + rng() ** 2 * 0.019,
  }))
  const pose = new T.Object3D()
  let age = 14
  interactions.add({
    point: new T.Vector3(...logPoint),
    range: 3.3,
    radius: 0.81,
    when: () => age >= 14,
    label: () => '拂去倒木上的雪',
    use: () => {
      age = 0
      return { kind: 'toast', stamp: 'cones', text: '雪底下，挨着两颗松果', sound: { kind: 'snow' } }
    },
  })
  return (dt: number) => {
    if (age >= 14) return
    age = Math.min(14, age + dt)
    const snowDepth = 1 - smooth(0, 0.42, age) + smooth(6, 14, age)
    cap.position.z = -0.27 * smooth(0, 0.42, age) * smooth(1, 0.42, age)
    cap.visible = snowDepth > 0.01
    cap.scale.y = Math.max(snowDepth, 0.01)
    flakes.count = 0
    if (age > 1) return
    for (const f of specks) {
      const t = age - 0.3 * (f.x + 0.38)
      if (t <= 0) continue
      const h = 0.53 + f.lift * t - 4.9 * t * t
      if (h < -0.16) continue
      pose.position.set(f.x + t * (0.51 + f.x), h, -0.095 - (f.drift + 0.85) * t)
      pose.scale.setScalar(f.size * smooth(-0.12, 0.25, h))
      pose.updateMatrix()
      flakes.setMatrixAt(flakes.count++, pose.matrix)
    }
    flakes.instanceMatrix.needsUpdate = true
  }
}
