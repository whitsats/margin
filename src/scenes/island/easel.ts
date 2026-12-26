import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { oak, pine, bark, brass, type Point } from '../../core/model'
import { print } from '../../core/prints'
import { book } from '../../core/props'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { CraftModel } from '../../core/surface'
import { easelWalk } from '../walks'
import type { Obstacle } from './landmarks'
import { buildPennants } from './pennants'
import { ground } from './terrain'

const base: Point = [36, ground(36, -4.9), -4.9]
const yaw = -1.67
export const canvasPoint = offsetPoint(base, yaw, 0, 0.094, 1.34)
const cream = 0xffe3aa,
  coral = 0xd35237,
  sea = 0x357e86

function parasol(m: CraftModel) {
  m.rod(oak, [0, -0.56, 0], [0, 3.06, 0], 0.041)
  m.tube(brass, [0, 2.15, 0], 0.074, 0.073, 0.18)
  m.lump(brass, [0, 3.09, 0], [0.083, 0.095, 0.083], undefined, 1)
  // Each gore sags between two spokes and ends in a scalloped valance.
  for (let i = 0; i < 12; i++) {
    const tint = i % 2 ? cream : coral
    const edge = (u: number, v: number): Point => {
      const a = ((i + u) * Math.PI) / 6,
        r = v * 1.65
      return [Math.sin(a) * r, 3.05 - 0.61 * v ** 1.55 - 0.042 * v * Math.sin(Math.PI * u), Math.cos(a) * r]
    }
    m.patch(6, 8, (u, v) => [edge(u, v), tint], false, tint)
    m.patch(
      6,
      2,
      (u, v) => {
        const [x, y, z] = edge(u, 1)
        return [[x, y - v * (0.089 + 0.109 * Math.sin(Math.PI * u)), z], tint]
      },
      false,
      tint,
    )
    m.rod(pine, [0, 2.15, 0], edge(0, 0.57), 0.013)
    m.curve(cream, [edge(0, 0), edge(0, 0.5), edge(0, 1)], 0.012, 8)
  }
}

export function buildEasel(scene: T.Scene, blocks: Obstacle[], interactions: InteractionList) {
  easelWalk.pave(scene, ground, [0xbb9e80, 0xccb59b, 0xab9d89, 0xd2bfa0], 198)
  const m = new CraftModel({ woods: new Set([oak, pine, bark]), weaves: new Set([cream, coral, sea]) })
  const shade = new ContactShadows()
  const flutter = buildPennants(scene, m, shade, blocks)
  const pole = offsetPoint(base, yaw, -0.63, -0.49)
  m.at(pole, 0, () => parasol(m))
  blocks.push([pole[0], pole[2], 0.36], [base[0], base[2], 0.77])
  shade.add(pole, 1.51, 1.45, 0.32, 0, true, ground)
  m.at(base, yaw, () => {
    for (const s of [-1, 1]) {
      m.rod(oak, [s * 0.513, -0.13, 0.12], [s * 0.049, 1.945, -0.105], 0.044, 0.037)
      m.box(oak, [s * 0.62, 1.34, 0.045], [0.044, 0.838, 0.087])
      m.box(pine, [0, 1.34 + s * 0.396, 0.045], [1.21, 0.046, 0.087])
    }
    m.rod(bark, [0, -0.19, -0.79], [0, 1.8, -0.13], 0.051)
    m.box(pine, [0, 1.308, -0.101], [0.093, 1.505, 0.078])
    m.box(cream, [0, 1.34, 0.037], [1.202, 0.75, 0.071])
    m.box(oak, [0, 0.887, 0.079], [1.42, 0.068, 0.294])
    m.box(bark, [0, 1.786, 0.012], [0.24, 0.068, 0.21])
    m.rod(brass, [0, 1.793, 0.112], [0, 1.793, 0.144], 0.021)
    // A mixing palette, sketchbook and water jar with individual brushes.
    book(m, [-0.409, 0.923, 0.077], 0.08, 0x306469, 0.345, 0.21, 0.052)
    m.lump(0xe6b474, [0.036, 0.943, 0.119], [0.267, 0.026, 0.154], undefined, 2, 0.045)
    for (const [i, c] of [sea, 0x325b79, cream, 0xe8a536, coral, 0x784632].entries()) {
      const a = i * 0.52
      m.lump(
        c,
        [0.046 + 0.193 * Math.cos(a), 0.969, 0.114 + 0.093 * Math.sin(a)],
        [0.031, 0.011, 0.024],
        undefined,
        1,
        0.09,
      )
    }
    m.lathe(
      0x5b9389,
      [0.494, 0.923, 0.132],
      [
        [0.072, 0],
        [0.086, 0.033],
        [0.079, 0.16],
        [0.084, 0.17],
        [0.072, 0.175],
        [0.065, 0.133],
      ],
      18,
    )
    for (let i = -2; i <= 2; i++) {
      const end: Point = [0.494 + i * 0.059, 1.34 - 0.06 * Math.abs(i), 0.164 + 0.02 * Math.sin(i * 2)]
      m.rod(i % 2 ? pine : bark, [0.494, 0.96, 0.132], end, 0.008)
      m.rod(brass, end, [end[0] + i * 0.007, end[1] + 0.043, end[2]], 0.01, 0.014)
      m.lump(i % 2 ? coral : sea, [end[0] + i * 0.01, end[1] + 0.064, end[2]], [0.014, 0.035, 0.014], undefined, 1)
    }
  })
  const mesh = m.mount(scene)
  mesh.name = 'hillside-studio'
  mesh.material.side = T.DoubleSide
  shade.add(base, 0.79, 0.56, 0.48, yaw, true, ground)
  shade.mount(scene, 'studio-shadows')
  const paintings = (['harbour', 'cape', 'peaks'] as const).map((kind) =>
    print(scene, kind, canvasPoint, 1.193, 0.739, yaw),
  )
  const titles = ['白帆归港', '海岬的灯', '山那边的雪']
  let page = 0
  function showPage() {
    paintings.forEach((picture, i) => {
      if (picture) picture.visible = i === page
    })
  }
  showPage()
  interactions.add({
    point: new T.Vector3(...canvasPoint),
    range: 3.15,
    radius: 0.59,
    label: () => '翻看下一幅画',
    use: () => {
      page = (page + 1) % paintings.length
      showPage()
      return { kind: 'toast', stamp: 'easel', text: '《' + titles[page] + '》', sound: { kind: 'rustle' } }
    },
  })
  return flutter
}
