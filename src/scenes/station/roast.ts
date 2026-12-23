import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { postFoot, pottery } from '../../core/details'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { bark, brass, iron, Model, oak, pine, type Point } from '../../core/model'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { buildSignpost } from '../../core/signpost'
import { random } from '../../core/shapes'
import { steam } from '../../core/steam'
import { CraftModel } from '../../core/surface'
import { eastWalk } from '../walks'
import { ground } from './terrain'

const hutX = 25.4,
  hutZ = -13.2
const hutY = ground(hutX, hutZ)
const hutYaw = -0.35
const hutBase: Point = [hutX, hutY, hutZ]

const brazierLocal: Point = [-0.08, 0.14, 0.34]
const brazierWorld = offsetPoint(hutBase, hutYaw, brazierLocal[0], brazierLocal[2], brazierLocal[1] + 0.62)
export const brazierPoint: Point = brazierWorld

const roastLines = [
  '炭火噼啪亮起，烤红薯的甜香散进雪夜',
  '铜壶里的水微微咕嘟，风雪在檐外慢了下来',
  '炭灰下又泛出橘红，手心很快暖和了',
  '捧着热茶看山谷对面，列车灯光正好穿过雪林',
]

export function buildRoast(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const snow = 0xebf3fc,
    roofSlate = 0x3b4a59,
    timber = 0x5c3e32,
    enamel = 0x2a5458,
    copper = 0xc57544,
    yamSkin = 0x7b3332,
    yamGold = 0xf2b544,
    icicle = 0xc8e4f7

  const m = new CraftModel({
    woods: new Set([timber, oak, pine, bark, 0x7c5742, 0x8a644c]),
    stones: new Set([0x4c535b]),
    glaze: new Set([enamel, 0x9b4538, copper]),
  })
  const shade = new ContactShadows()
  const lights = new Model(true)
  const halos: number[] = []
  const rnd = random(619)

  // Snow-capped fork signpost beside the foot of the stairs and level crossing.
  buildSignpost(
    scene,
    1.55,
    13.4,
    ground,
    [
      { label: '东坡暖亭', target: [25.4, -10.8] },
      { label: '林间邮筒', target: [-17.6, 2.25] },
    ],
    { snow: true, shade, name: 'station-signpost' },
  )
  colliders.circle(1.55, 13.4, 0.36)

  const addCageLamp = (x: number, y: number, z: number) => {
    m.tube(iron, [x, y - 0.16, z], 0.142, 0.124, 0.064)
    lights.tube(0xffc36e, [x, y, z], 0.114, 0.1, 0.26)
    for (const dx of [-0.076, 0.076]) {
      for (const dz of [-0.076, 0.076]) {
        m.rod(iron, [x + dx, y - 0.14, z + dz], [x + dx, y + 0.14, z + dz], 0.01)
      }
    }
    m.tube(iron, [x, y + 0.185, z], 0.052, 0.178, 0.112)
    m.lump(snow, [x, y + 0.21, z], [0.16, 0.068, 0.168], undefined, 1)
    halos.push(x, y, z)
  }

  // Five warm snow-capped path lantern stakes leading from the crossing up to the east knoll.
  for (const [d, side, h] of [
    [2.8, 1.15, 0.68],
    [8.8, -1.18, 0.56],
    [15.2, 1.12, 0.64],
    [21.4, -1.14, 0.58],
    [26.8, 1.18, 0.72],
  ]) {
    const { x, z } = eastWalk.at(d, side)
    const y = ground(x, z)
    m.tube(oak, [x, y + h * 0.5 - 0.14, z], 0.09, 0.122, h + 0.12)
    addCageLamp(x, y + h + 0.09, z)
    m.lump(snow, [x, y, z], [0.3, 0.13, 0.27], undefined, 1)
    shade.add([x, y, z], 0.34, 0.28, 0.42, 0, true, ground)
    colliders.circle(x, z, 0.34)
  }

  // Subtle weathered wooden stepping logs along the snowy climb.
  for (let d = 1.6; d < eastWalk.length - 1.5; d += 1.45) {
    const { x, z, yaw } = eastWalk.at(d, (rnd() - 0.5) * 0.18)
    const y = ground(x, z)
    m.at([x, y, z], yaw, () => {
      m.box(d % 2.9 < 1.45 ? 0x7c5742 : 0x8a644c, [0, 0.015, 0], [0.88, 0.07, 0.22])
      m.lump(snow, [0.36, 0.055, 0], [0.16, 0.04, 0.12], undefined, 1, 0.06)
    })
  }

  // Open-sided snow-roofed timber warming shelter on the east overlook knoll.
  m.at(hutBase, hutYaw, () => {
    // Grounded timber deck foundation.
    m.box(timber, [0, -0.1, 0], [2.44, 0.48, 1.88])
    for (let i = 0; i < 6; i++) {
      m.box(i % 2 ? 0x7c5742 : 0x8a644c, [0, 0.14, -0.75 + i * 0.3], [2.46, 0.06, 0.27])
    }
    // Corner posts + back windbreak plank siding.
    const corners: [number, number, number][] = [
      [-1.08, -0.78, 2.02],
      [1.08, -0.78, 2.02],
      [-1.08, 0.78, 2.48],
      [1.08, 0.78, 2.48],
    ]
    for (const [px, pz, ph] of corners) {
      m.box(timber, [px, 0.14 + ph * 0.5, pz], [0.14, ph, 0.14])
      postFoot(m, [px, 0.14, pz], 0.14)
    }
    // Horizontal weatherboard back wall + low side snow skirts.
    for (let k = 0; k < 8; k++) {
      m.box(k % 2 ? 0x7c5742 : oak, [0, 0.3 + k * 0.22, -0.78], [2.14, 0.2, 0.075])
    }
    for (const s of [-1, 1]) {
      m.rod(oak, [s * 1.08, 1.84, 0.78], [s * 0.52, 2.44, 0.78], 0.055)
      m.rod(oak, [s * 1.08, 2.08, -0.78], [s * 1.08, 2.52, 0.78], 0.065)
      for (let k = 0; k < 3; k++) {
        m.box(oak, [s * 1.08, 0.3 + k * 0.22, -0.18], [0.065, 0.19, 1.15])
      }
    }
    // Front & back purlins + slanted slate roof + thick sculpted snow drift + icicles.
    m.box(timber, [0, 2.56, 0.78], [2.52, 0.13, 0.14])
    m.box(timber, [0, 2.1, -0.78], [2.52, 0.13, 0.14])
    const pitch = -Math.atan2(0.46, 1.56)
    m.box(roofSlate, [0, 2.38, 0.02], [2.88, 0.12, 2.32], [pitch, 0, 0])
    m.box(snow, [0, 2.49, 0.02], [2.92, 0.15, 2.36], [pitch, 0, 0])
    for (let i = -3; i <= 3; i++) {
      m.lump(snow, [i * 0.41, 2.74, 1.08], [0.28, 0.11, 0.24], undefined, 1, 0.07)
      if (i % 2 === 0) m.rod(icicle, [i * 0.38, 2.66, 1.12], [i * 0.38, 2.38 - Math.abs(i) * 0.03, 1.12], 0.022, 0.004, 6)
    }

    // Hanging warm enamel lantern beneath the front eave.
    m.rod(iron, [0.76, 2.56, 0.84], [0.76, 2.18, 0.84], 0.015)
    m.lathe(
      enamel,
      [0.76, 2.14, 0.84],
      [
        [0.2, 0],
        [0.14, 0.05],
        [0.06, 0.11],
        [0.02, 0.12],
      ],
      18,
    )

    // Stone hearth plinth + cast-iron sweet-potato charcoal brazier.
    const [bx, by, bz] = brazierLocal
    m.box(0x4c535b, [bx, by + 0.04, bz], [0.96, 0.08, 0.96])
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4
      m.curve(
        iron,
        [
          [bx + Math.cos(a) * 0.34, by + 0.08, bz + Math.sin(a) * 0.34],
          [bx + Math.cos(a) * 0.28, by + 0.26, bz + Math.sin(a) * 0.28],
          [bx + Math.cos(a) * 0.24, by + 0.42, bz + Math.sin(a) * 0.24],
        ],
        0.024,
        10,
      )
    }
    m.lathe(
      iron,
      [bx, by + 0.3, bz],
      [
        [0.0, 0.0],
        [0.24, 0.02],
        [0.33, 0.12],
        [0.37, 0.26],
        [0.41, 0.38],
        [0.43, 0.41],
        [0.38, 0.42],
        [0.35, 0.32],
      ],
      28,
    )
    // Brass handles & iron grill bars across the top of the brazier.
    for (const s of [-1, 1]) {
      m.curve(
        brass,
        [
          [bx + s * 0.39, by + 0.62, bz - 0.09],
          [bx + s * 0.47, by + 0.61, bz],
          [bx + s * 0.39, by + 0.62, bz + 0.09],
        ],
        0.015,
        10,
      )
    }
    for (let k = -3; k <= 3; k++) {
      const len = Math.sqrt(Math.max(0.02, 0.37 * 0.37 - (k * 0.095) ** 2))
      m.rod(iron, [bx - len, by + 0.72, bz + k * 0.095], [bx + len, by + 0.72, bz + k * 0.095], 0.008)
    }

    // Three roasted sweet potatoes resting on the grill (one split open showing warm golden flesh).
    m.lump(yamSkin, [bx - 0.15, by + 0.77, bz + 0.12], [0.115, 0.052, 0.055], [0.05, 0.42, 0.08], 1, 0.12)
    m.lump(yamSkin, [bx - 0.05, by + 0.765, bz + 0.2], [0.105, 0.048, 0.05], [-0.04, -0.35, 0.05], 1, 0.12)
    m.lump(yamSkin, [bx - 0.18, by + 0.76, bz - 0.04], [0.092, 0.046, 0.052], [0.06, 0.9, -0.05], 1, 0.12)
    m.lump(yamGold, [bx - 0.14, by + 0.79, bz + 0.12], [0.058, 0.028, 0.032], [0.05, 0.42, 0.08], 1, 0.06)

    // Hammered copper kettle simmering on the right side of the grill.
    const kx = bx + 0.14,
      ky = by + 0.73,
      kz = bz - 0.07
    m.lathe(
      copper,
      [kx, ky, kz],
      [
        [0.09, 0],
        [0.135, 0.03],
        [0.142, 0.1],
        [0.115, 0.17],
        [0.078, 0.195],
        [0.085, 0.215],
        [0.058, 0.22],
        [0, 0.228],
      ],
      22,
    )
    m.lump(brass, [kx, ky + 0.242, kz], [0.022, 0.02, 0.022], undefined, 1)
    m.curve(
      copper,
      [
        [kx + 0.11, ky + 0.08, kz],
        [kx + 0.17, ky + 0.13, kz],
        [kx + 0.21, ky + 0.2, kz],
      ],
      0.016,
      10,
    )
    m.curve(
      iron,
      [
        [kx, ky + 0.19, kz - 0.1],
        [kx, ky + 0.34, kz],
        [kx, ky + 0.19, kz + 0.1],
      ],
      0.009,
      12,
    )

    // Side tea-bench with two ceramic winter mugs + firewood crate.
    m.box(oak, [0.76, 0.56, -0.22], [0.54, 0.06, 0.44])
    for (const dx of [-0.21, 0.21]) {
      for (const dz of [-0.16, 0.16]) m.rod(timber, [0.76 + dx, 0.14, -0.22 + dz], [0.76 + dx, 0.55, -0.22 + dz], 0.028)
    }
    pottery(m, [0.66, 0.59, -0.14], enamel, 0x623922, true)
    pottery(m, [0.86, 0.59, -0.3], 0x9b4538, 0x623922, true)
    // Split firewood logs stacked neatly at the left corner.
    m.box(timber, [-0.82, 0.28, -0.34], [0.46, 0.28, 0.48])
    for (let i = 0; i < 6; i++) {
      m.rod(i % 2 ? bark : oak, [-0.94 + (i % 3) * 0.12, 0.32 + Math.floor(i / 3) * 0.1, -0.56], [-0.94 + (i % 3) * 0.12, 0.32 + Math.floor(i / 3) * 0.1, -0.12], 0.048, 0.046, 8)
    }
  })

  // Glowing charcoal bed inside the brazier.
  const coalModel = new Model(true)
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      r = 0.05 + 0.26 * Math.sqrt(i / 28)
    const cp = offsetPoint(hutBase, hutYaw, brazierLocal[0] + r * Math.sin(a), brazierLocal[2] + r * Math.cos(a), brazierLocal[1] + 0.62 + 0.02 * Math.sin(i * 3))
    coalModel.lump([0xc62d10, 0xf25d18, 0xff922d, 0xa8210a][i % 4], cp, [0.042, 0.024, 0.034], [0.2, a, 0.1], 1, 0.05)
  }
  const coalMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const coals = coalModel.build(scene, false, coalMat)
  coals.name = 'roast-coals'

  // Hanging lantern bulb + halos + warm local firelight.
  const eaveLamp = offsetPoint(hutBase, hutYaw, 0.76, 0.84, 2.09)
  lights.lump(0xffd98a, eaveLamp, [0.068, 0.075, 0.068], undefined, 1)
  halos.push(...eaveLamp)

  const brazierHalo = haloDots([brazierWorld[0], brazierWorld[1] + 0.08, brazierWorld[2]], 1.45, 0xff7b28)
  const pathHalos = haloDots(halos, 2.2, 0xffb35a)
  const fireLight = new T.PointLight(0xff8e3c, 2.6, 11.5, 1.5)
  fireLight.position.set(brazierWorld[0], brazierWorld[1] + 0.45, brazierWorld[2])
  const eaveLight = new T.PointLight(0xffca7a, 1.8, 8.5, 1.55)
  eaveLight.position.set(eaveLamp[0], eaveLamp[1] - 0.1, eaveLamp[2])

  // Rising warm sparks over the brazier embers.
  const sparkGeo = new T.SphereGeometry(0.015, 5, 4)
  const sparkMat = new T.MeshBasicMaterial({ color: 0xffb148, toneMapped: false })
  const sparks = new T.InstancedMesh(sparkGeo, sparkMat, 18)
  sparks.name = 'roast-sparks'
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  sparks.boundingSphere = new T.Sphere(new T.Vector3(...brazierWorld), 1.6)
  const dummy = new T.Object3D()

  // Kettle, sweet potato & hot mug steam wisps!
  const kettleSteamPt = offsetPoint(hutBase, hutYaw, brazierLocal[0] + 0.35, brazierLocal[2] - 0.07, brazierLocal[1] + 0.96)
  const yamSteamPt = offsetPoint(hutBase, hutYaw, brazierLocal[0] - 0.14, brazierLocal[2] + 0.12, brazierLocal[1] + 0.83)
  const mugSteamPt = offsetPoint(hutBase, hutYaw, 0.66, -0.14, 0.74)
  const hutSteam = steam(scene, [kettleSteamPt, yamSteamPt, mugSteamPt], 0.42)

  colliders.box(hutX, hutZ, 1.38, 1.08, hutYaw)
  shade.foot(hutBase, 1.35, 1.02, 0.4, 0.56, hutYaw, false, ground)
  m.mount(scene).name = 'east-warming-hut'
  shade.mount(scene, 'roast-shadows')
  const lightMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  lights.build(scene, false, lightMat)
  scene.add(pathHalos, brazierHalo, fireLight, eaveLight, sparks)

  let stoke = 0
  let line = 0
  const fireOrigin = new T.Vector3(...brazierWorld)

  interactions.add({
    point: fireOrigin,
    range: 3.3,
    radius: 0.76,
    label: () => '拨炭烤红薯',
    use: () => {
      stoke = 1
      return {
        kind: 'toast',
        text: roastLines[line++ % roastLines.length],
        sound: { kind: 'sizzle' },
      }
    },
  })

  return (dt: number, time: number, night: number, eye: T.Vector3) => {
    stoke = Math.max(0, stoke - dt * 0.22)
    const flicker = 1 + 0.08 * Math.sin(time * 7.2) + 0.05 * Math.cos(time * 12.1)
    const boost = 1 + stoke * 0.85
    fireLight.intensity = (1.6 + night * 2.4) * flicker * boost
    eaveLight.intensity = 0.4 + night * 2.2
    pathHalos.material.opacity = 0.14 + 0.66 * night
    brazierHalo.material.opacity = (0.2 + 0.24 * night + 0.28 * stoke) * flicker
    coalMat.color.setRGB(1 + stoke * 0.25, 0.88 + stoke * 0.22, 0.8)
    lightMat.color.setScalar(0.75 + 0.45 * night)
    hutSteam(time, true)

    for (let i = 0; i < sparks.count; i++) {
      const speed = 0.36 + 0.24 * (i % 4) + stoke * 0.45
      const t = (time * speed + i * 0.173) % 1
      const angle = i * 2.4 + time * 1.4
      const rad = 0.08 + 0.18 * t
      dummy.position.set(
        brazierWorld[0] + Math.cos(angle) * rad,
        brazierWorld[1] + 0.05 + t * (0.65 + stoke * 0.55),
        brazierWorld[2] + Math.sin(angle) * rad,
      )
      const s = Math.sin(t * Math.PI) * (0.65 + stoke * 0.75)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      sparks.setMatrixAt(i, dummy.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
    return eye.distanceTo(fireOrigin)
  }
}
