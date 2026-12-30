import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { Model } from '../../core/model'
import { leaf } from '../../core/props'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { dandelionSpots, ground } from './terrain'

export { dandelionSpots }

const dandelionLines = [
  '一口气吹散满蓬绒球，白色小伞顺着山风飘向云海',
  '几十粒蒲公英种子在阳光里打着旋，越飘越远',
  '山风接住了刚飞起的绒毛，替它们去看看远方的雪峰',
]

/**
 * Handcrafted alpine ridge dandelion patches:
 * - airy 32-filament Fibonacci starburst puffballs with sculpted green calyx cups & faint sunlit mist aura
 * - companion bright golden dandelion blooms with concentric ray florets nestled in basal leaf rosettes
 * - curved flexible stems that bend gracefully with your breath as 36 parachute seeds spiral toward the cloud sea
 */
export function buildHighlandDandelions(scene: T.Scene, interactions: InteractionList) {
  const group = new T.Group()
  group.name = 'highland-dandelions'
  scene.add(group)

  // 1. Airy 32-filament Fibonacci radiating starburst pappus crown.
  const puffModel = new Model(true)
  const dir = new T.Vector3(),
    t1 = new T.Vector3(),
    t2 = new T.Vector3(),
    ref = new T.Vector3()
  const rays = 32
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < rays; i++) {
    const y = 1 - ((i + 0.5) / rays) * 1.82
    const r = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    dir.set(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize()
    ref.set(Math.abs(dir.y) > 0.8 ? 1 : 0, Math.abs(dir.y) > 0.8 ? 0 : 1, 0)
    t1.crossVectors(dir, ref).normalize()
    t2.crossVectors(dir, t1).normalize()
    const base: [number, number, number] = [dir.x * 0.013, dir.y * 0.013, dir.z * 0.013]
    const tip: [number, number, number] = [dir.x * 0.058, dir.y * 0.058, dir.z * 0.058]
    puffModel.rod(0xfaf7ee, base, tip, 0.0014, 0.001, 3)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2
      const bx = t1.x * Math.cos(a) + t2.x * Math.sin(a)
      const by = t1.y * Math.cos(a) + t2.y * Math.sin(a)
      const bz = t1.z * Math.cos(a) + t2.z * Math.sin(a)
      puffModel.rod(
        0xffffff,
        tip,
        [
          tip[0] + dir.x * 0.007 + bx * 0.016,
          tip[1] + dir.y * 0.007 + by * 0.016,
          tip[2] + dir.z * 0.007 + bz * 0.016,
        ],
        0.0012,
        0.0007,
        3,
      )
    }
  }
  const puffStarGeo = puffModel.toGeometry()
  const petals = new T.MeshLambertMaterial({ vertexColors: true })

  const puffMistGeo = new T.IcosahedronGeometry(0.054, 2)
  const puffMistMat = new T.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  })

  // Sculpted green involucre calyx cup & receptacle disc underneath each puffball!
  const calyxModel = new Model(true)
  calyxModel.lump(0x7c744c, [0, 0, 0], [0.015, 0.013, 0.015], [0, 0, 0], 1, 0.06)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    calyxModel.rod(
      0x557b37,
      [Math.cos(a) * 0.006, -0.01, Math.sin(a) * 0.006],
      [Math.cos(a) * 0.025, -0.026, Math.sin(a) * 0.025],
      0.0038,
      0.0014,
      4,
    )
  }
  const calyxGeo = calyxModel.toGeometry()

  // Companion bright golden-yellow dandelion blossom (layered inner & outer ray florets)!
  const bloomModel = new Model(true)
  bloomModel.lump(0xd9921c, [0, 0.005, 0], [0.014, 0.009, 0.014], [0, 0, 0], 1, 0.05)
  for (let ring = 0; ring < 2; ring++) {
    const n = ring === 0 ? 12 : 16
    const len = ring === 0 ? 0.024 : 0.036
    const lift = ring === 0 ? 0.014 : 0.008
    const col = ring === 0 ? 0xf6b928 : 0xffd242
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.2
      bloomModel.rod(
        col,
        [Math.cos(a) * 0.006, 0.003, Math.sin(a) * 0.006],
        [Math.cos(a) * len, lift, Math.sin(a) * len],
        0.0042,
        0.0022,
        4,
      )
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    bloomModel.rod(
      0x557b37,
      [Math.cos(a) * 0.006, -0.006, Math.sin(a) * 0.006],
      [Math.cos(a) * 0.022, -0.018, Math.sin(a) * 0.022],
      0.0035,
      0.0014,
      4,
    )
  }
  const bloomGeo = bloomModel.toGeometry()

  // Drifting parachute seed (tiny achene, gossamer stalk, 8-ray white umbrella).
  const seedModel = new Model(true)
  seedModel.lump(0x6c5938, [0, -0.022, 0], [0.0042, 0.0085, 0.0042], [0, 0, 0], 1, 0.04)
  seedModel.rod(0xfaf6eb, [0, -0.016, 0], [0, 0.014, 0], 0.0013, 0.0011, 4)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8
    seedModel.rod(0xffffff, [0, 0.012, 0], [Math.cos(a) * 0.023, 0.025, Math.sin(a) * 0.023], 0.0013, 0.0007, 3)
  }
  const seedGeo = seedModel.toGeometry()

  const rnd = random(839)
  const leafModel = new CraftModel({ woods: new Set() })
  const dummy = new T.Object3D()

  const stem = new Model(true)
  stem.curve(
    0x5f8540,
    [
      [0, -0.05, 0],
      [0.022, 0.54, 0],
      [0.048, 1, 0],
    ],
    0.0052,
    7,
  )
  const stemGeo = stem.toGeometry()

  const flowers = 6
  const patches = dandelionSpots.map(([px, pz], idx) => {
    const py = ground(px, pz)
    const point = new T.Vector3(px, py + 0.36, pz)
    function instances(geo: T.BufferGeometry, material: T.Material, count: number, radius = 1.15) {
      const mesh = new T.InstancedMesh(geo, material, count)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(point.clone(), radius)
      mesh.receiveShadow = true
      group.add(mesh)
      return mesh
    }
    const stems = instances(stemGeo, petals, flowers + 2)
    const blooms = instances(bloomGeo, petals, 2)
    const cups = instances(calyxGeo, petals, flowers)
    const puffs = instances(puffStarGeo, petals, flowers)
    puffs.name = 'dandelion-puff'
    const mist = instances(puffMistGeo, puffMistMat, flowers)
    const parts = [stems, blooms, cups, puffs, mist]
    const seeds = instances(seedGeo, petals, 36, 11)
    seeds.name = `dandelion-seeds-${idx}`
    seeds.count = 0
    const stalks = Array.from({ length: flowers + 2 }, (_, i) => {
      const angle = (i * Math.PI) / 4 + rnd() * 0.42
      const r = 0.13 + rnd() * 0.29
      const x = px + Math.cos(angle) * r,
        z = pz + Math.sin(angle) * r
      const root = new T.Vector3(x, ground(x, z), z)
      const height = i >= flowers ? 0.24 + rnd() * 0.09 : 0.33 + rnd() * 0.16
      for (let l = 0; l < 5; l++) {
        leaf(leafModel, l % 2 ? 0x4f7836 : 0x699043, [x, root.y + 0.012, z], angle + l * 1.26, 0.145, 0.078, 0.026)
      }
      return { root, angle, height, phase: i * 1.27 + idx, head: new T.Vector3() }
    })
    const particles = Array.from({ length: 36 }, (_, i) => ({
      from: stalks[i % flowers].head,
      delay: i * 0.011,
      life: 0,
      position: new T.Vector3(),
      speed: new T.Vector3(),
      spin: 0,
    }))
    const breath = new T.Vector2()
    const recovery = 8.5
    let elapsed = recovery
    let line = idx
    interactions.add({
      point,
      range: 3.1,
      radius: 0.65,
      when: () => elapsed >= recovery,
      label: () => '轻吹蒲公英',
      use: (eye) => {
        elapsed = 0
        breath.set(px - eye.x, pz - eye.z)
        if (breath.lengthSq() < 0.01) breath.set(1, -0.4)
        breath.normalize()
        for (const p of particles) {
          p.life = 4.6 + rnd() * 2.6
          const speed = 0.58 + rnd() * 0.46,
            side = (rnd() - 0.5) * 0.64
          p.speed.set(breath.x * speed - breath.y * side, 0.4 + rnd() * 0.41, breath.y * speed + breath.x * side)
          p.spin = (rnd() - 0.5) * 3.1
        }
        return { kind: 'toast', stamp: 'seeds', text: dandelionLines[line++ % dandelionLines.length], sound: { kind: 'rustle' } }
      },
    })

    return (dt: number, time: number, eye?: T.Vector3) => {
      const last = elapsed
      elapsed = Math.min(recovery, elapsed + dt)
      if (last >= recovery && eye && eye.distanceToSquared(point) > 34 * 34) return
      const bend = smooth(0, 0.19, elapsed) * Math.exp(-2.8 * elapsed) * 0.45
      for (let i = 0; i < stalks.length; i++) {
        const s = stalks[i]
        const swayX = Math.cos(time * 1.35 + s.phase * 0.7) * 0.04 + breath.y * bend
        const swayZ = Math.sin(time * 1.65 + s.phase) * 0.055 - breath.x * bend
        dummy.position.copy(s.root)
        dummy.rotation.set(swayX, -s.angle, swayZ, 'XZY')
        dummy.scale.set(1, s.height, 1)
        dummy.updateMatrix()
        stems.setMatrixAt(i, dummy.matrix)
        s.head.set(0.048, 1, 0).applyMatrix4(dummy.matrix)
        dummy.position.copy(s.head)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        if (i >= flowers) blooms.setMatrixAt(i - flowers, dummy.matrix)
        else {
          cups.setMatrixAt(i, dummy.matrix)
          const t = elapsed - i * 0.011
          const scale = 1 - smooth(0, 0.42, t) + smooth(2.2 + i * 0.19, 7.5 + i * 0.18, t)
          dummy.scale.setScalar(Math.max(0.001, scale))
          dummy.updateMatrix()
          puffs.setMatrixAt(i, dummy.matrix)
          mist.setMatrixAt(i, dummy.matrix)
        }
      }
      for (const part of parts) part.instanceMatrix.needsUpdate = true
      puffs.visible = mist.visible = elapsed < 0.48 || elapsed > 2.2
      if (last >= recovery) return

      // The seeds leave the bent heads in waves, then turn into the prevailing mountain breeze.
      seeds.count = 0
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const age = elapsed - p.delay
        if (age <= 0 || age >= p.life) continue
        if (last <= p.delay) p.position.copy(p.from)
        const gust = Math.exp(-age * 0.84)
        const step = Math.min(dt, age)
        p.position.x += (p.speed.x * gust + 0.66 * (1 - gust) + Math.sin(time * 2.2 + i * 1.4) * 0.24) * step
        p.position.y += (p.speed.y * Math.exp(-age * 0.34) + 0.085 * Math.sin(time * 2.8 + i)) * step
        p.position.z += (p.speed.z * gust - 0.3 * (1 - gust) + Math.cos(time * 1.8 + i) * 0.22) * step
        dummy.position.copy(p.position)
        dummy.rotation.set(0.35 * Math.sin(time * 2.4 + i), time * p.spin, 0.35 * Math.cos(time * 2.1 + i))
        dummy.scale.setScalar(1.24 * smooth(0, 0.16, age) * smooth(p.life, p.life - 0.95, age))
        dummy.updateMatrix()
        seeds.setMatrixAt(seeds.count++, dummy.matrix)
      }
      if (seeds.count) seeds.instanceMatrix.needsUpdate = true
    }
  })
  leafModel.mount(group, false)
  const update = (dt: number, time: number, eye?: T.Vector3) => {
    for (const animate of patches) animate(dt, time, eye)
  }
  update(0, 0)
  return update
}
