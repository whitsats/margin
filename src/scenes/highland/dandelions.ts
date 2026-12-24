import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { Model } from '../../core/model'
import { leaf } from '../../core/props'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { ground } from './terrain'

export const dandelionSpots: readonly [number, number][] = [
  [-5.8, 15.8],
  [4.2, -14.5],
]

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
        [tip[0] + dir.x * 0.007 + bx * 0.016, tip[1] + dir.y * 0.007 + by * 0.016, tip[2] + dir.z * 0.007 + bz * 0.016],
        0.0012,
        0.0007,
        3,
      )
    }
  }
  const puffStarGeo = new T.BufferGeometry()
  puffStarGeo.setAttribute('position', new T.Float32BufferAttribute(puffModel.positions, 3))
  puffStarGeo.setAttribute('color', new T.Float32BufferAttribute(puffModel.colors, 3))
  puffStarGeo.computeVertexNormals()
  const puffStarMat = new T.MeshLambertMaterial({ vertexColors: true })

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
    calyxModel.rod(0x557b37, [Math.cos(a) * 0.006, -0.01, Math.sin(a) * 0.006], [Math.cos(a) * 0.025, -0.026, Math.sin(a) * 0.025], 0.0038, 0.0014, 4)
  }
  const calyxGeo = new T.BufferGeometry()
  calyxGeo.setAttribute('position', new T.Float32BufferAttribute(calyxModel.positions, 3))
  calyxGeo.setAttribute('color', new T.Float32BufferAttribute(calyxModel.colors, 3))
  calyxGeo.computeVertexNormals()
  const calyxMat = new T.MeshLambertMaterial({ vertexColors: true })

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
      bloomModel.rod(col, [Math.cos(a) * 0.006, 0.003, Math.sin(a) * 0.006], [Math.cos(a) * len, lift, Math.sin(a) * len], 0.0042, 0.0022, 4)
    }
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    bloomModel.rod(0x557b37, [Math.cos(a) * 0.006, -0.006, Math.sin(a) * 0.006], [Math.cos(a) * 0.022, -0.018, Math.sin(a) * 0.022], 0.0035, 0.0014, 4)
  }
  const bloomGeo = new T.BufferGeometry()
  bloomGeo.setAttribute('position', new T.Float32BufferAttribute(bloomModel.positions, 3))
  bloomGeo.setAttribute('color', new T.Float32BufferAttribute(bloomModel.colors, 3))
  bloomGeo.computeVertexNormals()
  const bloomMat = new T.MeshLambertMaterial({ vertexColors: true })

  // Drifting parachute seed (tiny achene, gossamer stalk, 8-ray white umbrella).
  const seedModel = new Model(true)
  seedModel.lump(0x6c5938, [0, -0.022, 0], [0.0042, 0.0085, 0.0042], [0, 0, 0], 1, 0.04)
  seedModel.rod(0xfaf6eb, [0, -0.016, 0], [0, 0.014, 0], 0.0013, 0.0011, 4)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8
    seedModel.rod(0xffffff, [0, 0.012, 0], [Math.cos(a) * 0.023, 0.025, Math.sin(a) * 0.023], 0.0013, 0.0007, 3)
  }
  const seedGeo = new T.BufferGeometry()
  seedGeo.setAttribute('position', new T.Float32BufferAttribute(seedModel.positions, 3))
  seedGeo.setAttribute('color', new T.Float32BufferAttribute(seedModel.colors, 3))
  seedGeo.computeVertexNormals()
  const seedMat = new T.MeshLambertMaterial({ vertexColors: true })

  const rnd = random(839)
  const leafModel = new CraftModel({ woods: new Set() })
  const dummy = new T.Object3D()

  interface SeedParticle {
    age: number
    life: number
    x: number
    y: number
    z: number
    vx: number
    vy: number
    vz: number
    spin: number
  }
  interface StalkRig {
    pivot: T.Group
    puff?: T.Group
    tipOffset: T.Vector3
    phase: number
  }
  interface Patch {
    stalks: StalkRig[]
    regrow: number
    gust: number
    seeds: T.InstancedMesh
    particles: SeedParticle[]
  }

  let line = 0
  const patches: Patch[] = dandelionSpots.map(([px, pz], idx) => {
    const py = ground(px, pz)
    const stalks: StalkRig[] = []
    const totalStems = 8 // 6 white seed puffballs + 2 companion golden blossoms!

    for (let i = 0; i < totalStems; i++) {
      const isBloom = i >= 6
      const a = (i / totalStems) * Math.PI * 2 + rnd() * 0.42
      const r = 0.07 + rnd() * 0.34
      const sx = px + Math.cos(a) * r
      const sz = pz + Math.sin(a) * r
      const sy = ground(sx, sz)
      const h = isBloom ? 0.21 + rnd() * 0.09 : 0.29 + rnd() * 0.16
      const leanX = Math.cos(a) * 0.048
      const leanZ = Math.sin(a) * 0.048

      // Grounded basal dandelion leaf rosette radiating cleanly around the stem root.
      for (let l = 0; l < 5; l++) {
        leaf(leafModel, l % 2 ? 0x4f7836 : 0x699043, [sx, sy + 0.012, sz], a + l * 1.26, 0.145, 0.078, 0.026)
      }

      // Flexible animated stem pivot so each dandelion nods gently in the mountain breeze & bends when blown!
      const pivot = new T.Group()
      pivot.position.set(sx, sy, sz)
      const sm = new Model(true)
      sm.curve(
        0x5f8540,
        [
          [0, -0.02, 0],
          [leanX * 0.45, h * 0.54, leanZ * 0.45],
          [leanX, h, leanZ],
        ],
        0.0052,
        8,
      )
      sm.build(pivot, false)

      const head = new T.Group()
      head.position.set(leanX, h + 0.014, leanZ)
      let puff: T.Group | undefined
      if (isBloom) {
        const bm = new T.Mesh(bloomGeo, bloomMat)
        bm.rotation.set(leanZ * 2.2, a, -leanX * 2.2)
        head.add(bm)
      } else {
        const calyx = new T.Mesh(calyxGeo, calyxMat)
        puff = new T.Group()
        puff.name = 'dandelion-puff'
        puff.add(new T.Mesh(puffStarGeo, puffStarMat), new T.Mesh(puffMistGeo, puffMistMat))
        head.add(calyx, puff)
      }
      pivot.add(head)
      group.add(pivot)
      stalks.push({ pivot, puff, tipOffset: new T.Vector3(sx + leanX, sy + h + 0.02, sz + leanZ), phase: i * 1.27 + idx })
    }

    const particles: SeedParticle[] = Array.from({ length: 36 }, () => ({
      age: 99,
      life: 5.5,
      x: px,
      y: py,
      z: pz,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
    }))
    const seeds = new T.InstancedMesh(seedGeo, seedMat, particles.length)
    seeds.name = `dandelion-seeds-${idx}`
    seeds.instanceMatrix.setUsage(T.DynamicDrawUsage)
    seeds.boundingSphere = new T.Sphere(new T.Vector3(px, py + 2.0, pz), 9.5)
    for (let i = 0; i < particles.length; i++) {
      dummy.scale.setScalar(0)
      dummy.updateMatrix()
      seeds.setMatrixAt(i, dummy.matrix)
    }
    seeds.instanceMatrix.needsUpdate = true
    group.add(seeds)

    const patch: Patch = { stalks, regrow: 1, gust: 0, seeds, particles }

    interactions.add({
      point: new T.Vector3(px, py + 0.36, pz),
      range: 3.1,
      radius: 0.65,
      label: () => '轻吹蒲公英',
      use: () => {
        patch.regrow = 0
        patch.gust = 1
        const puffStalks = patch.stalks.filter((s) => s.puff)
        for (let i = 0; i < patch.particles.length; i++) {
          const p = patch.particles[i]
          const src = puffStalks[i % puffStalks.length].tipOffset
          p.age = -(i % 6) * 0.055
          p.life = 4.6 + rnd() * 2.8
          p.x = src.x + (rnd() - 0.5) * 0.06
          p.y = src.y + (rnd() - 0.5) * 0.06
          p.z = src.z + (rnd() - 0.5) * 0.06
          p.vx = 0.64 + rnd() * 0.58
          p.vy = 0.3 + rnd() * 0.42
          p.vz = -0.38 + (rnd() - 0.5) * 0.48
          p.spin = (rnd() - 0.5) * 3.1
        }
        return {
          kind: 'toast',
          text: dandelionLines[line++ % dandelionLines.length],
          sound: { kind: 'rustle' },
        }
      },
    })

    return patch
  })

  leafModel.mount(group, false)

  return (dt: number, time: number) => {
    for (const patch of patches) {
      patch.regrow = Math.min(1, patch.regrow + dt * 0.11)
      patch.gust *= Math.exp(-3.4 * dt)
      const puffScale = smooth(0.22, 1, patch.regrow)

      for (const s of patch.stalks) {
        const swayZ = Math.sin(time * 1.65 + s.phase) * 0.055 - patch.gust * 0.24
        const swayX = Math.cos(time * 1.35 + s.phase * 0.7) * 0.04 + patch.gust * 0.12
        s.pivot.rotation.set(swayX, 0, swayZ)
        if (s.puff) {
          s.puff.visible = puffScale > 0.02
          s.puff.scale.setScalar(Math.max(0.01, puffScale))
        }
      }

      let moving = false
      for (let i = 0; i < patch.particles.length; i++) {
        const p = patch.particles[i]
        if (p.age >= p.life) continue
        p.age += dt
        if (p.age < 0 || p.age >= p.life) {
          dummy.scale.setScalar(0)
          dummy.updateMatrix()
          patch.seeds.setMatrixAt(i, dummy.matrix)
          moving = true
          continue
        }
        const gust = Math.sin(time * 2.2 + i * 1.4) * 0.24
        p.x += (p.vx + gust) * dt
        p.y += (p.vy * Math.exp(-p.age * 0.34) + 0.085 * Math.sin(time * 2.8 + i)) * dt
        p.z += (p.vz + Math.cos(time * 1.8 + i) * 0.22) * dt
        const fade = Math.min(1, p.age * 4) * Math.min(1, (p.life - p.age) * 1.2)
        dummy.position.set(p.x, p.y, p.z)
        dummy.rotation.set(0.35 * Math.sin(time * 2.4 + i), time * p.spin, 0.35 * Math.cos(time * 2.1 + i))
        dummy.scale.setScalar(fade * 1.15)
        dummy.updateMatrix()
        patch.seeds.setMatrixAt(i, dummy.matrix)
        moving = true
      }
      if (moving) patch.seeds.instanceMatrix.needsUpdate = true
    }
  }
}
