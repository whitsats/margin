import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { Model, type Point } from '../../core/model'
import { leaf } from '../../core/props'
import { ContactShadows } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { addScallopShell } from './bottle'
import { ground } from './terrain'

const x = 14,
  z = 49.5,
  y = ground(x, z)
export const shellPoint: Point = [x, y + 0.12, z]

// Two sides of the same fluted fan. The lip curls over from coral to nacre.
function scallop() {
  const fan = new Model(true)
  const tint = new T.Color()
  const pearl = new T.Color(0xffedd6),
    coral = new T.Color(0xc14e3a)
  for (const inner of [false, true]) {
    fan.patch(64, 16, (u, v) => {
      const a = (inner ? u - 0.5 : 0.5 - u) * 2.24
      const ridge = Math.cos(26 * Math.PI * u)
      const r = (0.03 + v * 0.41) * (1 - 0.115 * a * a + 0.011 * ridge)
      const dome = Math.sin(v * Math.PI) * (1 - 0.58 * a * a)
      const h = (inner ? 0.083 : 0.092) * dome + 0.008 * ridge * Math.sin(v * Math.PI * 0.93)
      const band = Math.cos(42 * v + ridge * 0.65)
      const blush = inner ? 0.055 + 0.12 * v : 0.39 + 0.23 * ridge + 0.058 * band + 0.18 * (1 - v)
      tint.copy(pearl).lerp(coral, blush)
      return [[Math.sin(a) * r, h, Math.cos(a) * r], tint]
    })
  }
  fan.lump(0xdd876b, [0, 0, 0.008], [0.093, 0.024, 0.047], undefined, 1)
  return fan
}

export function buildShellHollow(scene: T.Scene, interactions: InteractionList) {
  const shade = new ContactShadows()
  const sand = new CraftModel({ woods: new Set(), glaze: new Set([0x69aea5]) })
  const rand = random(783)
  // Fragments collect at the rims of the sand hollows, in broken arcs
  // with gaps between them. Sample each fragment on the actual slope.
  const beds = [
    [7.6, 35.7],
    [11.2, 37.6],
    [14.7, 42],
    [12.4, 45.8],
    [x, z],
    [16.5, 51],
    [32, 35],
    [37.5, 39],
    [44, 27],
    [51, 18],
    [61, 6],
    [74, -10],
  ]
  for (const [cx, cz] of beds) {
    const angle = rand() * 6.28
    const close = cx === x
    for (let i = 0; i < (close ? 58 : 27); i++) {
      const a = angle + rand() * (close ? 5 : 2.4)
      const r = 0.48 + rand() * 0.83
      const px = cx + Math.cos(a) * r * 1.48,
        pz = cz + Math.sin(a) * r
      const py = ground(px, pz)
      if (py < 0.7 || py > 1.94 || Math.hypot(px - 8, pz - 36) < 0.64) continue
      const s = 0.024 + rand() ** 3 * 0.13
      if (i % 8 === 0) {
        const first = sand.positions.length
        addScallopShell(sand, [px, py, pz], a, 0.53 + rand() * 0.52)
        for (let k = first; k < sand.positions.length; k += 3) {
          sand.positions[k + 1] += ground(sand.positions[k], sand.positions[k + 2]) - py
        }
      } else {
        const color = [0x7a7470, 0xbb9370, 0xe6ceac, 0x69aea5, 0x8d8980][i % 5]
        sand.lump(color, [px, py, pz], [s, s * 0.47, s * 0.72], [0.12, a, 0.16], 1)
      }
      if (s > 0.113 && rand() < 0.44) {
        for (let k = 0; k < 9; k++) {
          leaf(
            sand,
            k % 2 ? 0x919953 : 0xb8b869,
            [px, py - 0.02, pz],
            k * 2.4,
            0.12 + rand() * 0.18,
            0.19 + rand() * 0.26,
            0.019,
          )
        }
      }
    }
  }
  sand.mount(scene, false).name = 'south-cove-shells'
  const hinge = new T.Group()
  hinge.name = 'south-cove-scallop'
  hinge.position.set(x + 0.063, y + 0.098, z + 0.195)
  hinge.rotation.y = -2.83
  scene.add(hinge)
  const lid = scallop().build(
    hinge,
    true,
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x655142 }),
  )
  lid.name = 'scallop-lid'
  const base = lid.clone()
  base.name = 'scallop-base'
  base.scale.y = -1
  hinge.add(base)
  // The sun-warmed white stone mentioned on the fourth slip in the bottle.
  const stone = new CraftModel({ woods: new Set(), glaze: new Set([0xfff6de]) })
  stone.lump(0xfff6de, [0, -0.036, 0.241], [0.08, 0.051, 0.065], [0, 0.3, 0.08], 2, 0.1)
  stone.mount(hinge, false)
  shade.foot([x, y, z], 0.15, 0.145, 0.17, 0.51, 0, true, ground)
  shade.mount(scene, 'scallop-shadow')

  let open = false
  let progress = 0
  interactions.add({
    point: new T.Vector3(...shellPoint),
    radius: 0.54,
    range: 3.12,
    label: () => (open ? '轻轻合上扇贝' : '掀开沙里的扇贝'),
    use: () => {
      open = !open
      return {
        kind: 'toast',
        stamp: open ? 'shell' : undefined,
        text: open ? '贝壳里，一颗晒暖的白石头' : '替它遮一会儿太阳',
        sound: { kind: open ? 'water' : 'rustle' },
      }
    },
  })
  return (dt: number) => {
    progress = T.MathUtils.clamp(progress + dt * (open ? 1.16 : -0.87), 0, 1)
    lid.rotation.x = -0.026 - 1.78 * smooth(0, 1, progress)
  }
}
