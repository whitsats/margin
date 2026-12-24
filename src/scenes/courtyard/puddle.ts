import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { leaf } from '../../core/props'
import { ContactShadows } from '../../core/shade'
import { clamp, mix } from '../../core/shapes'
import { ground } from './terrain'
import { GardenModel, stone, stoneLight } from './timber'

const puddleX = -3.7,
  puddleZ = -25.0
const puddleY = ground(puddleX, puddleZ)
export const puddlePoint: [number, number, number] = [puddleX, puddleY + 0.25, puddleZ]

const puddleLines = [
  '指尖轻点微凉的雨水，一圈圈细纹把倒映的红叶轻轻晃开',
  '昨夜落雨积在古苔石洼里，漂着一枚还没沉下去的红枫叶',
  '山风吹过水镜，石边青苔带着淡淡的林间湿气',
]

/**
 * Handcrafted weathered granite rainwater basin tucked in the maple verge beside the upper stairs:
 * - sculpted hollow granite stone basin raised cleanly above surrounding meadow blades
 * - layered olive moss cushions, flanking river stones & fallen crimson/amber maple leaves
 * - sky-tinted reflective rainwater mirror with a gently bobbing floating maple leaf
 * - interactive + occasional ambient raindrop concentric ripples
 */
export function buildCourtyardPuddle(scene: T.Scene, interactions: InteractionList) {
  const group = new T.Group()
  group.name = 'courtyard-rain-basin'
  scene.add(group)

  const m = new GardenModel()
  const shade = new ContactShadows()
  m.at([puddleX, puddleY, puddleZ], 0.42, () => {
    // Sculpted low mossy granite catch-basin (tsukubai-inspired natural hollowed stone).
    m.lathe(
      stone,
      [0, -0.06, 0],
      [
        [0.54, 0],
        [0.56, 0.12],
        [0.52, 0.2],
        [0.44, 0.252],
        [0.37, 0.262],
        [0.31, 0.244],
        [0.265, 0.206],
        [0, 0.2],
      ],
      28,
    )
    // Natural weathered granite rim ledges & smooth river pebbles nestled against the base.
    m.stone(stoneLight, [-0.52, 0.08, 0.22], [0.22, 0.105, 0.18], 1.1)
    m.stone(stone, [0.49, 0.065, -0.24], [0.19, 0.095, 0.16], 2.4)
    m.stone(stoneLight, [0.22, 0.045, 0.48], [0.14, 0.06, 0.11], 0.5)
    m.stone(stone, [-0.36, 0.04, -0.44], [0.13, 0.055, 0.11], 1.8)
    // Submerged smooth river pebbles faintly visible beneath the translucent rainwater mirror.
    m.stone(0x636661, [-0.08, 0.204, 0.05], [0.055, 0.018, 0.042], 0.8)
    m.stone(0x76746c, [0.09, 0.203, -0.07], [0.045, 0.015, 0.036], 2.2)
    m.stone(0x565a55, [0.03, 0.202, 0.12], [0.034, 0.013, 0.028], 1.4)

    // Organic low-profile olive-moss cushions hugging the damp stone lip.
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52 + 0.14
      const r = 0.385 + (i % 3) * 0.022
      m.lump(i % 2 ? 0x566c35 : 0x677a3c, [Math.cos(a) * r, 0.252, Math.sin(a) * r], [0.062, 0.008, 0.045], [0, a, 0], 2)
    }
    // Fallen autumn maple leaves resting naturally along the stone rim and surrounding verge.
    leaf(m, 0xc94222, [-0.37, 0.258, -0.17], 0.65, 0.088, 0.012, 0.034)
    leaf(m, 0xe28d2b, [0.39, 0.11, 0.34], 2.15, 0.082, 0.01, 0.03)
    leaf(m, 0xb8361c, [-0.21, 0.08, 0.53], 3.85, 0.078, 0.01, 0.028)
    leaf(m, 0xd96b27, [0.32, 0.256, 0.19], -1.1, 0.072, 0.01, 0.026)
  })
  m.mount(group)
  shade.foot([puddleX, puddleY, puddleZ], 0.58, 0.54, 0.24, 0.44, 0, true, ground)
  shade.mount(group, 'puddle-shadow')

  const waterSurfaceY = puddleY + 0.236
  const puddle = new T.Mesh(
    new T.CircleGeometry(0.292, 32),
    new T.MeshPhongMaterial({
      color: 0x5c7f8a,
      emissive: 0x1e3239,
      specular: 0xfff8e6,
      shininess: 110,
      transparent: true,
      opacity: 0.76,
    }),
  )
  puddle.name = 'rain-basin-water'
  puddle.rotation.x = -Math.PI / 2
  puddle.position.set(puddleX, waterSurfaceY, puddleZ)
  group.add(puddle)

  // Delicate floating crimson maple leaf gently bobbing on the rainwater mirror!
  const floatLeaf = new T.Group()
  floatLeaf.name = 'rain-basin-leaf'
  floatLeaf.position.set(puddleX + 0.04, waterSurfaceY + 0.004, puddleZ - 0.03)
  const lm = new GardenModel()
  leaf(lm, 0xc93b1f, [0, 0, 0], 0.4, 0.086, 0.008, 0.032)
  lm.mount(floatLeaf, false)
  group.add(floatLeaf)

  // Three staggered concentric ripple rings triggered by touch or an occasional falling dewdrop.
  const ripples = Array.from({ length: 3 }, () => {
    const ring = new T.Mesh(
      new T.RingGeometry(0.016, 0.025, 32),
      new T.MeshBasicMaterial({
        color: 0xeaf6f9,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.set(puddleX, waterSurfaceY + 0.003, puddleZ)
    group.add(ring)
    return { mesh: ring, age: 9, duration: 1.6 }
  })

  let line = 0
  let rippleBoost = 0
  let nextDrop = 4.5
  let rippleIdx = 0

  const spawnRipple = (ox = 0, oz = 0, delay = 0, duration = 1.65) => {
    const r = ripples[rippleIdx++ % ripples.length]
    r.age = -delay
    r.duration = duration
    r.mesh.position.set(puddleX + ox, waterSurfaceY + 0.003, puddleZ + oz)
  }

  interactions.add({
    point: new T.Vector3(...puddlePoint),
    range: 3.3,
    radius: 0.68,
    label: () => '轻触苔石水洼',
    use: () => {
      rippleBoost = 1
      spawnRipple(0.0, 0.0, 0, 1.55)
      spawnRipple(0.01, -0.01, 0.24, 1.65)
      spawnRipple(-0.01, 0.01, 0.5, 1.75)
      return {
        kind: 'toast',
        text: puddleLines[line++ % puddleLines.length],
        sound: { kind: 'water' },
      }
    },
  })

  return (dt: number, time: number) => {
    rippleBoost = Math.max(0, rippleBoost - dt * 0.42)
    nextDrop -= dt
    if (nextDrop <= 0) {
      nextDrop = 5.5 + (Math.sin(time * 1.7) * 0.5 + 0.5) * 4.0
      spawnRipple(Math.sin(time * 2.3) * 0.08, Math.cos(time * 1.9) * 0.08, 0, 1.7)
    }

    for (const r of ripples) {
      if (r.age < r.duration) {
        r.age += dt
        if (r.age < 0) {
          ;(r.mesh.material as T.MeshBasicMaterial).opacity = 0
          continue
        }
        const u = clamp(r.age / r.duration)
        const ease = 1 - (1 - u) * (1 - u)
        const s = 1 + ease * 9.8
        r.mesh.scale.set(s, s, 1)
        ;(r.mesh.material as T.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * (1 - u) * 0.62
      } else {
        ;(r.mesh.material as T.MeshBasicMaterial).opacity = 0
      }
    }

    // Gentle drift & ripple rocking of the floating maple leaf inside the stone basin.
    const driftR = 0.045 + rippleBoost * 0.045
    floatLeaf.position.set(
      puddleX + Math.cos(time * 0.38) * driftR,
      waterSurfaceY + 0.004 + Math.sin(time * 2.4) * 0.0012 + rippleBoost * Math.sin(time * 9.5) * 0.0035,
      puddleZ + Math.sin(time * 0.31) * driftR,
    )
    floatLeaf.rotation.set(
      rippleBoost * Math.sin(time * 8.5) * 0.14,
      mix(0.4, 0.9, Math.sin(time * 0.22) * 0.5 + 0.5) + rippleBoost * 0.35,
      rippleBoost * Math.cos(time * 7.8) * 0.14,
    )
  }
}
