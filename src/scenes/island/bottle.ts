import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { bark, oak, type Point } from '../../core/model'
import { ContactShadows } from '../../core/shade'
import { smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { ground } from './terrain'

const bottleX = 8.0,
  bottleZ = 36.0
const bottleY = ground(bottleX, bottleZ)
export const bottlePoint: Point = [bottleX, bottleY + 0.16, bottleZ]

const bottleNotes = [
  '如果你在南湾捡到这只瓶子，\n说明潮水终于把上个月的信送上了岸。\n\n不必回信，\n替我听五分钟浪声就好。',
  '灯塔的红白墙从海上看很小，\n像一枚落在绿草坡上的棋子。\n\n甲板风大，字写得歪歪扭扭。',
  '今天风向偏南，\n海鸥一直跟着船尾飞了半小时。\n\n希望你那里也是好天气。',
  '把一块被海水磨圆的白石头\n留在了沙滩上。\n\n下一次涨潮前，它都在晒太阳。',
]

/** Fluted pale-coral scallop shell resting naturally in coastal sand. */
export function addScallopShell(m: CraftModel, pos: Point, yaw: number, scale: number) {
  const outer = new T.Color(0xf2d9c6)
  const ribTint = new T.Color(0xdba28b)
  const c = new T.Color()
  m.at(pos, yaw, () => {
    m.patch(
      34,
      8,
      (u, v) => {
        const fan = (0.5 - u) * 2.08
        const r = (0.014 + v * (0.115 + Math.sin(u * Math.PI * 11) * 0.004)) * scale
        const x = Math.sin(fan) * r
        const z = Math.cos(fan) * r
        const flute = Math.sin(u * Math.PI * 11) * 0.008 * scale * v
        const dome = Math.sin(v * Math.PI) * 0.028 * scale
        c.copy(outer).lerp(ribTint, (0.5 + 0.5 * Math.sin(u * Math.PI * 11)) * 0.55 * v)
        return [[x, dome + flute + 0.003, z], c]
      },
      false,
    )
  })
}

/** Tapered ribbed spiral sea-auger shell resting alongside the scallop shells. */
function addSpiralShell(m: CraftModel, pos: Point, yaw: number, scale: number) {
  const cream = new T.Color(0xf4e8d5)
  const band = new T.Color(0xc99672)
  const c = new T.Color()
  m.at(pos, yaw, () => {
    m.patch(
      14,
      18,
      (u, v) => {
        const a = u * Math.PI * 2
        const len = v * 0.115 * scale
        const whorl = 1 + 0.16 * Math.sin(v * Math.PI * 10 + u * Math.PI * 2)
        const r = Math.max(0.002, (1 - v) * 0.026 * scale * whorl)
        const x = Math.cos(a) * r
        const y = 0.016 * scale * (1 - v * 0.55) + Math.sin(a) * r
        c.copy(cream).lerp(band, (0.5 + 0.5 * Math.sin(v * Math.PI * 10 + u * Math.PI * 2)) * 0.6)
        return [[x, y, len], c]
      },
      true,
    )
  })
}

/**
 * Handcrafted sea-glass drift bottle nestled in warm south-cove sand:
 * - weathered driftwood branch, coastal pebbles, two fluted scallop shells, a spiral auger shell & sea-glass pebbles
 * - hand-blown sea-green glass bottle with lipped neck collar, hemp twine, tapered cork & crimson-sealed parchment scroll
 * - gentle tactile inspection rock animation when the player reads a note
 */
export function buildIslandDriftBottle(scene: T.Scene, interactions: InteractionList) {
  const group = new T.Group()
  group.name = 'island-drift-bottle'
  group.position.set(bottleX, bottleY, bottleZ)
  scene.add(group)

  const m = new CraftModel({
    woods: new Set([oak, bark, 0x9e8c77, 0xb89668]),
    stones: new Set([0x9c968b, 0x878177, 0xb4ab9b]),
    glaze: new Set([0x69b8a9, 0x8ad0c2]),
  })
  const shade = new ContactShadows()

  // Weathered sun-bleached driftwood branch, coastal pebbles, shells & smooth frosted sea-glass shards.
  const spine = new T.CatmullRomCurve3([
    new T.Vector3(-0.46, -0.014, 0.16),
    new T.Vector3(-0.32, 0.024, 0.114),
    new T.Vector3(-0.19, 0.046, 0.048),
    new T.Vector3(0.06, 0.029, -0.14),
    new T.Vector3(0.32, -0.013, -0.26),
  ])
  const grain = new T.Color(),
    dark = new T.Color(0x80583b)
  // Bleached ridges follow the twist of the branch, fading into sand at the ends.
  m.patch(
    32,
    24,
    (u, v) => {
      const p = spine.getPoint(v)
      const a = u * Math.PI * 2
      const stripe = Math.sin(8 * a + 2.8 * v + 0.66 * Math.cos(3 * a + 7 * v))
      const taper = Math.sin(v * Math.PI) ** 0.32
      const r = (0.036 + stripe * 0.004 + 0.003 * Math.cos(3 * a + v)) * taper
      const w = r * Math.sin(a)
      grain.set(0xe0c69d).lerp(dark, 0.39 - stripe * 0.24 + 0.084 * Math.sin(27 * a + 5 * v))
      return [[p.x + 0.54 * w, p.y + r * Math.cos(a), p.z + 0.84 * w], grain]
    },
    true,
    0x9e8c77,
  )
  m.rod(0xb89668, [-0.176, 0.04, 0.036], [-0.216, 0.099, -0.064], 0.025, 0.017, 10)
  m.rod(0xb89668, [-0.215, 0.094, -0.06], [-0.296, 0.11, -0.139], 0.018, 0.008, 8)
  m.rod(0x9e8c77, [-0.222, 0.096, -0.072], [-0.208, 0.127, -0.127], 0.011, 0.004, 6)
  m.stone(0x9c968b, [0.24, 0.025, 0.14], [0.11, 0.045, 0.09], 0.7)
  m.stone(0x878177, [-0.26, 0.018, -0.22], [0.085, 0.036, 0.07], 1.9)
  m.stone(0xb4ab9b, [0.14, 0.016, 0.25], [0.062, 0.024, 0.052], 2.5)
  // Two tiny wave-frosted sea-glass pebbles glinting softly in the sand.
  m.lump(0x69b8a9, [-0.04, 0.012, 0.24], [0.024, 0.008, 0.019], [0.1, 0.8, 0], 1, 0.05)
  m.lump(0x8ad0c2, [0.22, 0.011, 0.03], [0.019, 0.007, 0.015], [0, 2.1, 0.1], 1, 0.05)
  addScallopShell(m, [-0.15, 0, 0.22], 0.45, 1.0)
  addScallopShell(m, [0.32, 0, -0.06], -1.25, 0.82)
  addSpiralShell(m, [-0.305, 0.002, 0.197], -0.65, 1.0)
  // The display crosses a crease in the one-metre sand grid.
  for (let i = 0; i < m.positions.length; i += 3) {
    m.positions[i + 1] += ground(bottleX + m.positions[i], bottleZ + m.positions[i + 2]) - bottleY
  }
  m.mount(group)

  // Tilted glass bottle sub-assembly resting half-nestled in the warm sand.
  const bottle = new T.Group()
  const restY = 0.057
  bottle.position.set(0.018, restY, 0.004)
  bottle.rotation.set(1.54, 0.28, -0.18, 'YXZ')
  group.add(bottle)

  // Rolled cream parchment scroll tied with a crimson ribbon + wax seal, tapered cork stopper & knotted hemp twine.
  const inside = new CraftModel({ woods: new Set([0xb89668, oak]) })
  inside.tube(0xf7ebd0, [0, 0.118, 0], 0.022, 0.024, 0.158, 18)
  inside.tube(0xc55238, [0, 0.118, 0], 0.0255, 0.0255, 0.014, 18)
  inside.lump(0xb23925, [0.004, 0.118, -0.025], [0.013, 0.013, 0.005], [0, 0, 0], 1, 0.04)
  inside.lathe(
    0xb89668,
    [0, 0.305, 0],
    [
      [0.019, 0],
      [0.021, 0.024],
      [0.024, 0.056],
      [0.021, 0.062],
      [0, 0.063],
    ],
    18,
  )
  for (let k = 0; k < 3; k++) {
    inside.tube(0xd2b37d, [0, 0.278 + k * 0.008, 0], 0.0315, 0.0315, 0.006, 18)
  }
  inside.curve(
    0xd2b37d,
    [
      [0.03, 0.282, 0],
      [0.042, 0.264, 0.014],
      [0.038, 0.244, 0.022],
    ],
    0.0034,
    8,
  )
  inside.mount(bottle, true)

  // Hand-blown sea-green glass bottle shell with authentic concave punt base & rolled lip collar.
  const glassProfile = [
    [0.0, 0.012],
    [0.036, 0.004],
    [0.053, 0.0],
    [0.063, 0.015],
    [0.064, 0.155],
    [0.056, 0.196],
    [0.034, 0.233],
    [0.026, 0.265],
    [0.027, 0.31],
    [0.033, 0.318],
    [0.032, 0.326],
    [0.025, 0.328],
  ].map(([r, y]) => new T.Vector2(r, y))
  const glassMesh = new T.Mesh(
    new T.LatheGeometry(glassProfile, 32),
    new T.MeshPhongMaterial({
      color: 0x6ec0b0,
      emissive: 0x1c4c48,
      specular: 0xfff8e6,
      shininess: 98,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  )
  glassMesh.name = 'drift-bottle-glass'
  glassMesh.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float edge = pow(1.-max(dot(normal,normalize(vViewPosition)),0.), 2.);
      outgoingLight += vec3(.13,.32,.28) * edge;
      diffuseColor.a += .46 * edge;
      #include <opaque_fragment>
    `,
    )
  }
  bottle.add(glassMesh)

  shade.foot([bottleX, bottleY, bottleZ], 0.36, 0.32, 0.22, 0.24, 0.5, true, ground)
  shade.add([bottleX + 0.08, bottleY, bottleZ + 0.14], 0.077, 0.19, 0.57, 0.45, true, ground)
  shade.mount(scene, 'bottle-shadow')

  let page = 0
  let inspection = 2

  interactions.add({
    point: new T.Vector3(...bottlePoint),
    range: 3.1,
    radius: 0.62,
    label: () => '拾起岸边漂流瓶',
    use: () => {
      inspection = 0
      return {
        kind: 'note',
        stamp: 'bottle',
        text: bottleNotes[page++ % bottleNotes.length],
      }
    },
  })

  return (dt: number) => {
    if (inspection >= 2) return
    inspection = Math.min(2, inspection + dt)
    const lift = smooth(0, 0.35, inspection) * smooth(1.65, 0.5, inspection)
    bottle.position.y = restY + lift * 0.075
    bottle.rotation.x = 1.54 - lift * 0.28
    bottle.rotation.y = 0.28 + lift * Math.sin(inspection * 5) * 0.13
  }
}
