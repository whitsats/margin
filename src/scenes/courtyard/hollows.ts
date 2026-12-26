import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { leaf } from '../../core/props'
import { ContactShadows } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { buildMapleLeafGeo } from './maple'
import { ground } from './terrain'
import { GardenModel, stone, stoneLight } from './timber'

export const leafHollows = [
  [34, -10],
  [-26, 14],
] as const

// Sheltered pockets of fallen leaves beyond the waterwheel and the bamboo walk.
export function buildLeafHollows(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const m = new GardenModel()
  const shade = new ContactShadows()
  const rng = random(972)
  const geo = buildMapleLeafGeo()
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const palette = [0xc34220, 0xec812c, 0xe7ae38, 0xaf321d, 0xb35f26]
  const pose = new T.Object3D(),
    tint = new T.Color(),
    up = new T.Vector3(0, 1, 0)
  const normal = new T.Vector3()
  const place = (x: number, z: number, yaw: number, size: number, lift: number) => {
    normal.set(ground(x - 0.1, z) - ground(x + 0.1, z), 0.2, ground(x, z - 0.1) - ground(x, z + 0.1)).normalize()
    pose.position.set(x, ground(x, z) + lift, z)
    pose.quaternion.setFromUnitVectors(up, normal)
    pose.rotateY(yaw)
    pose.scale.setScalar(size)
  }

  // Discontinuous drifts catch on the uphill edge of the mossy stones.
  const pockets = [
    [27.6, -1],
    [29.3, -4.7],
    [31.4, -6.5],
    [36.2, -13.5],
    [18, 21],
    [11.6, -25.6],
    [15, -27],
    [-25, -22],
    [-22, 11.4],
    [-28, 15.6],
    [-10.5, 22],
    [-20, 25],
  ]
  const litter = new T.InstancedMesh(geo, mat, pockets.length * 39)
  litter.name = 'maple-drifts'
  litter.count = 0
  for (const [cx, cz] of pockets) {
    for (let i = 0; i < 39; i++) {
      const x = cx + (rng() - 0.5) * 2.8,
        z = cz + Math.sin(x) * 0.48 + (rng() - 0.5) * 1.23
      if (colliders.hits(x, z)) continue
      place(x, z, rng() * 6.28, 0.64 + rng() * 0.67, 0.011)
      pose.updateMatrix()
      litter.setMatrixAt(litter.count, pose.matrix)
      litter.setColorAt(litter.count++, tint.set(palette[i % palette.length]))
    }
  }
  litter.receiveShadow = true
  scene.add(litter)

  const hollows = leafHollows.map(([cx, cz], index) => {
    const cy = ground(cx, cz)
    const root = new T.Vector3(cx, cy + 0.12, cz)
    for (const [dx, dz, r] of [
      [-0.83, -0.5, 0.47],
      [0.05, -0.91, 0.59],
      [0.76, -0.65, 0.31],
      [1, 0.28, 0.21],
    ]) {
      const x = cx + (index ? -dx : dx),
        z = cz + dz,
        y = ground(x, z)
      if (r > 0.36) colliders.circle(x, z, r + 0.06)
      m.lump(dx > 0.5 ? stoneLight : stone, [x, y, z], [r, r * 0.62, r * 0.84], [0.14, dx, 0.08], 1)
      shade.add([x, y, z], r, r * 0.9, 0.56, 0, true, ground)
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4,
          w = (0.15 + rng() * 0.18) * r
        m.lump(
          j % 2 ? 0x647337 : 0x798839,
          [x + r * 0.37 * Math.cos(a), y + 0.495 * r, z + r * 0.36 * Math.sin(a)],
          [w, 0.12 * r, w],
          [0, a, 0],
          1,
        )
      }
      for (let j = 0; j < 23; j++) {
        const px = x + Math.sin(j * 2.4) * r,
          pz = z + Math.cos(j * 2.4) * r
        leaf(m, j % 2 ? 0x617835 : 0x93a449, [px, ground(px, pz), pz], j * 2.4, 0.26, 0.08 + rng() * 0.31, 0.04)
      }
    }
    shade.add([cx, cy, cz], 0.71, 0.63, 0.49, 0, true, ground)
    for (const [dx, dz, h] of [
      [-0.104, 0, 0.145],
      [0.06, -0.05, 0.184],
      [0.04, 0.1, 0.106],
    ]) {
      const x = cx + dx,
        z = cz + dz,
        y = ground(x, z)
      m.rod(0xfde7c4, [x, y, z], [x, y + h, z], h * 0.18, h * 0.094, 10)
      m.lathe(
        0xffdcab,
        [x, y + h, z],
        [
          [0, -0.16 * h],
          [0.49 * h, 0],
          [0.12 * h, 0.04 * h],
        ],
        18,
      )
      m.lathe(
        0xb84c1c,
        [x, y + h, z],
        [
          [0.52 * h, -0.03 * h],
          [0.49 * h, 0.11 * h],
          [0.34 * h, 0.29 * h],
          [0.18 * h, 0.35 * h],
          [0, 0.37 * h],
        ],
        18,
      )
    }
    const leaves = new T.InstancedMesh(geo, mat, 126)
    leaves.name = `leaf-hollow-${index}`
    leaves.instanceMatrix.setUsage(T.DynamicDrawUsage)
    leaves.boundingSphere = new T.Sphere(root.clone(), 2.5)
    leaves.receiveShadow = true
    scene.add(leaves)
    const seeds = Array.from({ length: leaves.count }, (_, i) => {
      leaves.setColorAt(i, tint.set(i % 3 ? palette[i % palette.length] : palette[index ? 2 : 0]))
      return {
        r: 0.079 + 0.695 * rng(),
        a: i * 2.4,
        yaw: rng() * 6.28,
        size: 0.78 + rng() * 0.62,
        lift: 0.014 + 0.036 * rng(),
        duration: 1.7 + 1.2 * rng(),
        height: 0.35 + rng() * 0.97,
      }
    })
    let age = 4,
      turn = 0
    const animate = () => {
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i]
        const t = T.MathUtils.clamp((age - s.r * 0.62) / s.duration, 0, 1)
        const k = smooth(0, 1, t),
          wind = Math.sin(t * Math.PI)
        const a = s.a + turn + k * 1.86
        const r = s.r + wind * (0.44 + 0.18 * Math.sin(i))
        const x = cx + Math.sin(a) * r,
          z = cz + Math.cos(a) * r
        place(x, z, s.yaw + turn + k * 1.86, s.size, s.lift + wind * s.height + 0.082 * smooth(0.48, 0, r))
        pose.rotateX(wind * Math.sin(t * 11 + i))
        pose.rotateZ(wind * Math.cos(t * 7 + i))
        pose.updateMatrix()
        leaves.setMatrixAt(i, pose.matrix)
      }
      leaves.instanceMatrix.needsUpdate = true
    }
    animate()
    interactions.add({
      point: root,
      range: 3.2,
      radius: 0.86,
      when: () => age >= 3.4,
      label: () => '扬起一捧落叶',
      use: () => {
        age = 0
        turn += 1.86
        return { kind: 'toast', stamp: 'mushrooms', text: '落叶底下，三朵小蘑菇', sound: { kind: 'rustle' } }
      },
    })
    return (dt: number) => {
      if (age >= 3.4) return
      age += dt
      animate()
    }
  })
  m.mount(scene).name = 'mossy-leaf-banks'
  shade.mount(scene, 'leaf-bank-shadows')
  return (dt: number) => {
    for (const lift of hollows) lift(dt)
  }
}
