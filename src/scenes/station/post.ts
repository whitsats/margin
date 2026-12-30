import * as T from 'three'
import { snowPillow } from '../../core/botany'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { Model, brass, iron, oak, pine, bark, type Point } from '../../core/model'
import { ContactShadows } from '../../core/shade'
import { CraftModel } from '../../core/surface'
import { mailWalk } from '../walks'
import { ground } from './terrain'

const base: Point = [-17.6, ground(-17.6, 2.25), 2.25]
export const letterbox: Point = [base[0], base[1] + 1.24, base[2] + 0.25]

const letters = [
  '你走后，雪又下了一夜。\n早晨去收信，才发现通往邮筒的脚印，\n一半是我的，一半是野兔的。',
  '上次你问，末班车开去哪里。\n今天我坐到了终点。\n出站就闻到烤红薯的香气。',
  '围巾织好了，比图纸长出一截。\n等你来，一人围一半。\n我在站台靠炉子的那一侧。',
  '山谷里亮起了绿光。\n我把信纸翻了个面，想画给你看。\n结果一直抬着头，天就亮了。',
]

export function buildPost(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const red = 0xc43628,
    trim = 0x802129,
    snow = 0xe6f2ff
  const m = new CraftModel({ woods: new Set([oak, pine, bark]), glaze: new Set([red, trim]) })
  const shade = new ContactShadows(),
    lights = new Model(true)
  const halos: number[] = []
  const lamp = (x: number, y: number, z: number) => {
    m.lathe(
      iron,
      [x, y - 0.19, z],
      [
        [0.135, 0],
        [0.148, 0.024],
        [0.118, 0.054],
        [0.128, 0.07],
      ],
      16,
    )
    m.tube(brass, [x, y - 0.128, z], 0.124, 0.124, 0.012, 16)
    lights.tube(0xffc16e, [x, y, z], 0.112, 0.102, 0.26, 16)
    for (const dx of [-0.082, 0.082])
      for (const dz of [-0.082, 0.082]) {
        m.rod(iron, [x + dx, y - 0.14, z + dz], [x + dx, y + 0.15, z + dz], 0.01, 0.01, 6)
      }
    m.lathe(
      iron,
      [x, y + 0.135, z],
      [
        [0.186, 0],
        [0.174, 0.022],
        [0.108, 0.068],
        [0.052, 0.112],
        [0.022, 0.134],
        [0, 0.14],
      ],
      16,
    )
    snowPillow(m, [x, y + 0.222, z], [0.16, 0.062, 0.168])
    halos.push(x, y, z + 0.12)
  }
  // Short lamps mark the bend round the end of the rail fence.
  for (const [d, offset, h] of [
    [1.7, -1.05, 0.6],
    [6.7, 0.96, 0.39],
    [13.6, 1.12, 0.67],
    [21.5, -1.1, 0.52],
    [27.6, 1.17, 0.69],
  ]) {
    const { x, z } = mailWalk.at(d, offset),
      y = ground(x, z)
    m.tube(oak, [x, y + h / 2 - 0.14, z], 0.093, 0.129, h + 0.1, 14)
    m.tube(iron, [x, y + h - 0.11, z], 0.1, 0.102, 0.03, 14)
    lamp(x, y + h + 0.1, z)
    snowPillow(m, [x, y + 0.01, z], [0.3, 0.11, 0.27])
    shade.add([x, y, z], 0.36, 0.29, 0.43, 0, true, ground)
    colliders.circle(x, z, 0.36)
  }
  const [px, py, pz] = base
  m.at(base, 0, () => {
    for (const s of [-1, 1]) {
      m.box(bark, [s * 0.78, 0.92, -0.23], [0.128, 2.64, 0.143])
      m.rod(oak, [s * 0.78, 1.67, -0.23], [s * 0.28, 2.18, -0.23], 0.057)
      m.box(brass, [s * 0.78, 1.66, -0.23], [0.14, 0.065, 0.155])
      const slope = -s * 0.395
      m.box(iron, [s * 0.562, 2.386, 0], [1.24, 0.116, 1.21], [0, 0, slope])
      m.box(snow, [s * 0.583, 2.48, 0], [1.274, 0.128, 1.25], [0, 0, slope])
      for (const z of [-0.48, 0.48]) m.box(oak, [s * 0.5, 2.31, z], [1.114, 0.103, 0.094], [0, 0, slope])
    }
    m.box(oak, [0, 2.11, -0.2], [1.88, 0.124, 0.135])
    m.rod(snow, [0, 2.74, -0.61], [0, 2.74, 0.61], 0.095, 0.095, 10)
    m.rod(iron, [0.76, 2.11, 0], [0.76, 1.93, 0], 0.018)
    // Spun enamel body, brass bands, projecting letter slot and collection door.
    m.lathe(
      red,
      [0, 0, 0],
      [
        [0.25, -0.22],
        [0.25, 0.34],
        [0.32, 0.4],
        [0.32, 1.42],
        [0.35, 1.49],
        [0.35, 1.54],
        [0.3, 1.61],
        [0.21, 1.68],
        [0, 1.73],
      ],
      36,
    )
    m.lathe(
      iron,
      [0, 0, 0],
      [
        [0.38, -0.18],
        [0.38, 0.16],
        [0.33, 0.2],
        [0.28, 0.2],
        [0.28, 0.34],
      ],
      28,
    )
    for (const y of [0.43, 1.46]) m.tube(brass, [0, y, 0], 0.332, 0.333, 0.035, 36)
    m.lump(snow, [0, 1.649, 0], [0.336, 0.114, 0.327], undefined, 2, 0.03)
    m.box(trim, [0, 0.86, 0.303], [0.411, 0.69, 0.078])
    m.box(red, [0, 0.86, 0.323], [0.373, 0.634, 0.058])
    m.box(iron, [0, 1.311, 0.302], [0.41, 0.095, 0.067])
    m.box(trim, [0, 1.397, 0.335], [0.484, 0.047, 0.185], [0.22, 0, 0])
    m.box(0xffefbd, [0, 0.934, 0.356], [0.264, 0.161, 0.012])
    for (const s of [-1, 1]) m.rod(trim, [s * 0.13, 1.012, 0.364], [0, 0.915, 0.364], 0.007)
    m.rod(brass, [0, 0.69, 0.348], [0, 0.69, 0.383], 0.037)
    m.box(iron, [0, 0.684, 0.384], [0.01, 0.034, 0.005])
  })
  lamp(px + 0.76, py + 1.694, pz)
  colliders.box(px, pz - 0.03, 0.84, 0.31)
  shade.foot(base, 0.36, 0.36, 0.23, 0.62, 0, true, ground)
  m.mount(scene).name = 'forest-post'
  shade.mount(scene, 'post-shadows')
  lights.build(scene, false, new T.MeshBasicMaterial({ vertexColors: true }))
  const glow = haloDots(halos, 2.28, 0xffae62)
  const light = new T.PointLight(0xffbf79, 1.6, 4.2, 1.6)
  light.position.set(px + 0.65, py + 1.71, pz + 0.44)
  scene.add(glow, light)
  let next = 0
  interactions.add({
    point: new T.Vector3(...letterbox),
    range: 3,
    radius: 0.51,
    label: () => '读一封来信',
    use: () => ({ kind: 'note', stamp: 'letter', text: letters[next++ % letters.length] }),
  })
  return (night: number) => {
    glow.material.opacity = 0.1 + 0.63 * night
    light.intensity = 0.32 + 1.77 * night
  }
}
