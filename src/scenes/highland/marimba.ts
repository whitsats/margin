import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { postFoot } from '../../core/details'
import type { InteractionList } from '../../core/interact'
import { bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { buildSignpost } from '../../core/signpost'
import { CraftModel } from '../../core/surface'
import { westRidgeWalk } from '../walks'
import { ground } from './terrain'

const marimbaX = -25.4,
  marimbaZ = -19.0
const marimbaYaw = 0.14
const marimbaY = ground(marimbaX, marimbaZ)

export const marimbaPoint: Point = [marimbaX, marimbaY + 1.26, marimbaZ]

const marimbaLines = [
  '木琴声散进山风里，云海远远接住了余音',
  '七枚雪松琴键依次轻晃，像把风留住了一会儿',
  '风车在左边慢慢转着，琴音落向山谷深处',
  '轻敲一串五声音阶，高坡上的下午一下子慢了下来',
]

// Bar indices struck by each of the four pentatonic phrases in audio/index.ts.
const barSequences = [
  [1, 2, 3, 5, 4],
  [3, 2, 1, 0, 3],
  [0, 1, 2, 3, 2],
  [6, 5, 3, 2, 0],
]

const hayColor = 0xd6b05c,
  hayShade = 0xb99145,
  cord = 0x7d5738

function placeHayBale(
  m: CraftModel,
  shade: ContactShadows,
  colliders: ColliderSet,
  x: number,
  z: number,
  yaw: number,
  radius = 0.56,
  length = 1.08,
) {
  const y = ground(x, z)
  m.at([x, y, z], yaw, () => {
    m.tube(hayColor, [0, radius * 0.88, 0], radius, radius, length, 20, [0, 0, Math.PI * 0.5])
    for (const s of [-0.3, 0.3]) {
      m.tube(cord, [s * length, radius * 0.88, 0], radius + 0.012, radius + 0.012, 0.032, 20, [0, 0, Math.PI * 0.5])
    }
    for (const s of [-1, 1]) {
      m.tube(hayShade, [s * length * 0.5, radius * 0.88, 0], radius * 0.72, radius * 0.72, 0.02, 18, [0, 0, Math.PI * 0.5])
      m.tube(hayColor, [s * (length * 0.5 + 0.008), radius * 0.88, 0], radius * 0.36, radius * 0.36, 0.02, 14, [0, 0, Math.PI * 0.5])
    }
  })
  shade.foot([x, y, z], length * 0.54, radius * 0.95, 0.28, 0.52, yaw, false, ground)
  colliders.circle(x, z, Math.max(radius, length * 0.5) + 0.14)
}

export function buildMarimba(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  westRidgeWalk.pave(scene, ground, [0xc9beab, 0xbab19f, 0xd4c9b6, 0xaba496], 947)

  const m = new CraftModel({
    woods: new Set([oak, pine, bark, 0x7c3e2a, 0x9e5636, 0xb86d3e, 0xc78149]),
    stones: new Set([0x848785, 0x6f7476]),
    weaves: new Set([hayColor, hayShade, cord, 0xf6ebd2, 0xc85339]),
  })
  const shade = new ContactShadows()

  // Trail fork signpost beside the main ridge path pointing to both meadows.
  buildSignpost(
    scene,
    -0.3,
    -9.0,
    ground,
    [
      { label: '西风车 · 风琴', target: [-25.4, -17.2] },
      { label: '纸风车坡', target: [30.4, 10.7] },
    ],
    { shade, name: 'highland-signpost' },
  )
  colliders.circle(-0.3, -9.0, 0.36)

  // Pastoral golden hay bales nestled along the wide western meadow.
  placeHayBale(m, shade, colliders, -12.2, -13.8, 0.42, 0.56, 1.08)
  placeHayBale(m, shade, colliders, -13.6, -14.7, -0.35, 0.52, 0.98)
  placeHayBale(m, shade, colliders, -19.2, -10.3, 0.88, 0.55, 1.05)

  // Two rustic highland pasture wind-ribbon stakes guiding walkers toward the west windmill.
  const ribbonPivots: T.Group[] = []
  for (const [d, side, tint] of [
    [9.2, -1.35, 0xc85339],
    [18.2, 1.38, 0x3b7b82],
  ] as const) {
    const { x, z } = westRidgeWalk.at(d, side)
    const y = ground(x, z)
    m.at([x, y, z], d, () => {
      m.rod(oak, [0, -0.14, 0], [0, 1.56, 0], 0.052, 0.042, 10)
      m.tube(brass, [0, 1.54, 0], 0.046, 0.046, 0.036, 12)
      m.lump(brass, [0, 1.59, 0], [0.046, 0.052, 0.046], undefined, 1)
    })
    shade.foot([x, y, z], 0.14, 0.14, 0.18, 0.46, 0, true, ground)
    colliders.circle(x, z, 0.28)

    const piv = new T.Group()
    piv.position.set(x, y + 1.48, z)
    const rib = new T.Mesh(
      new T.PlaneGeometry(0.54, 0.12, 6, 1),
      new T.MeshLambertMaterial({ color: tint, side: T.DoubleSide }),
    )
    rib.position.x = 0.28
    piv.add(rib)
    scene.add(piv)
    ribbonPivots.push(piv)
  }

  // Handcrafted Alpine Wind Marimba Frame overlooking the cloud sea and peaks.
  const halfSpan = 1.06
  const topY = 2.04
  const leftFoot = offsetPoint([marimbaX, 0, marimbaZ], marimbaYaw, -halfSpan, 0)
  const rightFoot = offsetPoint([marimbaX, 0, marimbaZ], marimbaYaw, halfSpan, 0)
  const baseLevel = Math.max(ground(leftFoot[0], leftFoot[2]), ground(rightFoot[0], rightFoot[2]))
  const frameTopWorld = baseLevel + topY

  for (const [side, foot] of [
    [-1, leftFoot],
    [1, rightFoot],
  ] as const) {
    const fy = ground(foot[0], foot[2])
    const postTop = offsetPoint([marimbaX, frameTopWorld, marimbaZ], marimbaYaw, side * halfSpan, 0)
    m.rod(oak, [foot[0], fy - 0.18, foot[2]], postTop, 0.072, 0.064, 12)
    m.at([foot[0], fy, foot[2]], marimbaYaw, () => {
      postFoot(m, [0, 0, 0], 0.13)
      // Splayed timber feet stabilizing the frame, each grounded to its exact slope height.
      for (const sz of [-1, 1]) {
        const bp = offsetPoint([foot[0], 0, foot[2]], marimbaYaw, 0, sz * 0.44)
        const dy = ground(bp[0], bp[2]) - fy
        m.rod(bark, [0, dy - 0.04, sz * 0.44], [0, 0.54, 0], 0.044, 0.038, 8)
        m.stone(0x848785, [0, dy + 0.03, sz * 0.44], [0.16, 0.09, 0.16], side + sz)
      }
    })
    shade.foot([foot[0], fy, foot[2]], 0.22, 0.52, 0.24, 0.54, marimbaYaw, false, ground)
    colliders.circle(foot[0], foot[2], 0.36)
  }

  m.at([marimbaX, baseLevel, marimbaZ], marimbaYaw, () => {
    // Curved timber arch beam + cross-tie + brass joints.
    const archPts: Point[] = []
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14) * 2 - 1
      archPts.push([u * (halfSpan + 0.18), topY + 0.22 * (1 - u * u), 0])
    }
    m.curve(oak, archPts, 0.066, 20)
    m.rod(bark, [-halfSpan, topY - 0.08, 0], [halfSpan, topY - 0.08, 0], 0.044, 0.044, 12)
    for (const s of [-1, 1]) {
      m.rod(bark, [s * halfSpan, topY - 0.46, 0], [s * (halfSpan - 0.4), topY - 0.08, 0], 0.038)
      m.box(iron, [s * halfSpan, topY - 0.08, 0], [0.15, 0.08, 0.15])
      m.rod(brass, [s * halfSpan, topY - 0.08, -0.09], [s * halfSpan, topY - 0.08, 0.09], 0.014)
    }
    // Decorative brass spindle at arch apex for the rotating wind vane.
    m.rod(brass, [0, topY + 0.21, 0], [0, topY + 0.46, 0], 0.016, 0.012, 10)
    // Carved playing mallet hooked cleanly on the right post.
    m.rod(brass, [halfSpan - 0.06, 1.18, 0.05], [halfSpan - 0.13, 1.18, 0.11], 0.01)
    m.rod(pine, [halfSpan - 0.11, 0.88, 0.1], [halfSpan - 0.11, 1.24, 0.1], 0.013, 0.011, 8)
    m.lump(0x7c3e2a, [halfSpan - 0.11, 1.26, 0.1], [0.038, 0.034, 0.038], undefined, 2)
  })

  // Dynamic wind-vane paddle atop the arch.
  const vane = new T.Group()
  vane.name = 'marimba-vane'
  vane.position.set(marimbaX, baseLevel + topY + 0.44, marimbaZ)
  const vm = new CraftModel({ woods: new Set([oak, pine]), weaves: new Set([0xf6ebd2]) })
  vm.rod(brass, [-0.26, 0, 0], [0.34, 0, 0], 0.01)
  vm.box(pine, [-0.24, 0, 0], [0.24, 0.15, 0.016])
  vm.lump(brass, [0.35, 0, 0], [0.045, 0.025, 0.025], undefined, 1)
  vm.mount(vane)
  scene.add(vane)

  // Seven graduated suspended cedar/rosewood marimba bars pivoting smoothly under the cross-tie!
  const barGroup = new T.Group()
  barGroup.name = 'wind-marimba-bars'
  barGroup.position.set(marimbaX, baseLevel + topY - 0.1, marimbaZ)
  barGroup.rotation.y = marimbaYaw
  scene.add(barGroup)

  const barColors = [0x7c3e2a, 0x8e4a30, 0x9e5636, 0xab613b, 0xb86d3e, 0xc27744, 0xc78149]
  const barPivots: T.Group[] = []
  const barState = Array.from({ length: 7 }, () => ({ amp: 0, phase: 0 }))

  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.255
    const barLen = 0.84 - i * 0.058
    const hangDrop = 0.36 + (i % 2) * 0.02
    const piv = new T.Group()
    piv.position.set(x, 0, 0)
    const bm = new CraftModel({ woods: new Set(barColors), weaves: new Set([cord]) })
    // Suspension cord + brass eyelet + chamfered tone bar + lower brass bead.
    bm.rod(cord, [0, 0, 0], [0, -hangDrop, 0], 0.007, 0.007, 6)
    bm.tube(brass, [0, -hangDrop + 0.015, 0], 0.016, 0.016, 0.014, 10)
    bm.box(barColors[i], [0, -hangDrop - barLen * 0.5, 0], [0.142, barLen, 0.036])
    bm.rod(brass, [0, -hangDrop - barLen * 0.18, -0.021], [0, -hangDrop - barLen * 0.18, 0.021], 0.011)
    bm.rod(brass, [0, -hangDrop - barLen * 0.82, -0.021], [0, -hangDrop - barLen * 0.82, 0.021], 0.011)
    bm.mount(piv)
    barGroup.add(piv)
    barPivots.push(piv)
  }

  colliders.box(marimbaX, marimbaZ, 1.18, 0.42, marimbaYaw)
  shade.add([marimbaX, marimbaY, marimbaZ], 1.18, 0.48, 0.32, marimbaYaw, false, ground)
  m.mount(scene).name = 'alpine-wind-marimba'
  shade.mount(scene, 'marimba-shadows')

  // Pending staggered bar strikes synced with audio/index.ts marimba notes (0.235s spacing).
  const queue: { delay: number; bar: number }[] = []
  let phrase = 0

  interactions.add({
    point: new T.Vector3(...marimbaPoint),
    range: 3.3,
    radius: 0.96,
    label: () => '轻敲山风木琴',
    use: () => {
      const idx = phrase++ % marimbaLines.length
      const seq = barSequences[idx]
      seq.forEach((bar, step) => {
        queue.push({ delay: step * 0.235, bar })
      })
      return {
        kind: 'toast',
        text: marimbaLines[idx],
        sound: { kind: 'marimba', note: idx },
      }
    },
  })

  return (dt: number, time: number) => {
    for (let i = queue.length - 1; i >= 0; i--) {
      queue[i].delay -= dt
      if (queue[i].delay <= 0) {
        const b = barState[queue[i].bar]
        b.amp = Math.min(0.32, b.amp + 0.22)
        b.phase = time
        queue.splice(i, 1)
      }
    }

    const gust = 0.5 + 0.5 * Math.sin(time * 0.65)
    vane.rotation.y = marimbaYaw + 0.35 + 0.28 * Math.sin(time * 0.72) + 0.14 * Math.cos(time * 1.48)

    ribbonPivots.forEach((piv, i) => {
      piv.rotation.y = 0.45 + 0.22 * Math.sin(time * 2.1 + i * 1.7)
      piv.rotation.z = -0.14 + 0.12 * Math.sin(time * 3.4 + i)
    })

    for (let i = 0; i < barPivots.length; i++) {
      const st = barState[i]
      st.amp *= Math.exp(-1.55 * dt)
      const breeze = (0.025 + 0.025 * gust) * Math.sin(time * (1.3 + i * 0.11) + i * 0.9)
      const strike = st.amp * Math.sin((time - st.phase) * 9.5)
      barPivots[i].rotation.x = breeze + strike
      barPivots[i].rotation.z = 0.018 * Math.cos(time * 1.15 + i * 1.3)
    }
  }
}
