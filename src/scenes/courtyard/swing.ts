import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { cushion } from '../../core/details'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { brass, iron, Model, oak, pine, type Point } from '../../core/model'
import { leaf } from '../../core/props'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { buildSignpost } from '../../core/signpost'
import { random } from '../../core/shapes'
import { westWalk } from '../walks'
import { lanternRoof } from './lantern'
import { ground } from './terrain'
import { cedar, darkWood, GardenModel, stone, stoneLight, straw, vermilion } from './timber'

const swingX = -20.2,
  swingZ = -4.4
const swingYaw = Math.PI * 0.49
const swingBaseY = ground(swingX, swingZ)
const beamY = swingBaseY + 2.74
const ropeLen = 2.16

export const swingPoint: Point = [swingX, beamY - ropeLen + 0.2, swingZ]

const shishiX = -18.2,
  shishiZ = -7.5
const shishiYaw = 0.28
const shishiY = ground(shishiX, shishiZ)
export const shishiPoint: Point = [shishiX, shishiY + 0.68, shishiZ]

const swingLines = [
  '秋千轻荡起来，红叶在风里打了个旋',
  '绳索微晃，池塘和桥影慢慢起伏',
  '松开脚步，让山里的秋风推一把',
]

function addStoneLantern(
  m: GardenModel,
  glow: Model,
  shade: ContactShadows,
  colliders: ColliderSet,
  halos: number[],
  lx: number,
  lz: number,
) {
  const ly = ground(lx, lz)
  m.at([lx, ly, lz], 0, () => {
    m.lathe(
      stone,
      [0, 0, 0],
      [
        [0.44, -0.14],
        [0.42, 0.2],
        [0.34, 0.25],
        [0.24, 0.34],
        [0.165, 0.42],
        [0.15, 0.98],
        [0.25, 1.12],
        [0.39, 1.2],
        [0.42, 1.28],
        [0.36, 1.31],
        [0, 1.31],
      ],
      14,
    )
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      m.box(stone, [Math.cos(a) * 0.22, 1.52, Math.sin(a) * 0.22], [0.072, 0.41, 0.072])
    }
    for (const h of [1.34, 1.668]) m.box(stone, [0, h, 0], [0.425, 0.046, 0.425])
    lanternRoof(m, lx)
    m.lathe(
      stoneLight,
      [0, 2.016, 0],
      [
        [0.135, 0],
        [0.13, 0.042],
        [0.085, 0.06],
        [0.1, 0.105],
        [0.088, 0.15],
        [0.048, 0.19],
        [0, 0.235],
      ],
      14,
    )
  })
  glow.tube(0xffbe62, [lx, ly + 1.51, lz], 0.148, 0.148, 0.33, 20)
  halos.push(lx, ly + 1.52, lz)
  shade.foot([lx, ly, lz], 0.44, 0.44, 0.32, 0.56, 0, true, ground)
  colliders.circle(lx, lz, 0.46)
}

export function buildSwing(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  westWalk.pave(scene, ground, [0x8c8a74, 0x9c9681, 0x999784, 0xb7ab91], 707)

  const m = new GardenModel()
  const shade = new ContactShadows()
  const glow = new Model(true)
  const halos: number[] = []
  const rnd = random(813)

  // Fork signpost on the south stone approach pointing both east & west.
  buildSignpost(
    scene,
    -2.4,
    9.2,
    ground,
    [
      { label: '枫下秋千', target: [-19.5, -4.4] },
      { label: '竹水车', target: [22.85, -3.65] },
    ],
    { shade, name: 'courtyard-signpost' },
  )
  colliders.circle(-2.4, 9.2, 0.36)

  // Two mossy stone lanterns along the west maple hollow (synced with courtyard lanterns).
  const bend = westWalk.at(9.6, 1.35)
  addStoneLantern(m, glow, shade, colliders, halos, bend.x, bend.z)
  addStoneLantern(m, glow, shade, colliders, halos, -18.8, -1.7)

  const hollowLight = new T.PointLight(0xffae52, 4.2, 13, 1.55)
  hollowLight.position.set(-18.8, ground(-18.8, -1.7) + 1.65, -1.7)

  // 1. Handcrafted cedar A-frame timber swing facing east toward the red maples & koi pond.
  const legX = 1.16,
    legSpreadZ = 0.86
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = offsetPoint([swingX, 0, swingZ], swingYaw, sx * legX, sz * legSpreadZ)
      const footY = ground(foot[0], foot[2])
      const top = offsetPoint([swingX, beamY, swingZ], swingYaw, sx * legX, 0)
      m.rod(cedar, [foot[0], footY - 0.16, foot[2]], top, 0.088, 0.072, 12)
      m.stone(stone, [foot[0], footY + 0.05, foot[2]], [0.24, 0.13, 0.24], sx * 1.1 + sz * 0.7)
      shade.foot([foot[0], footY, foot[2]], 0.24, 0.24, 0.22, 0.56, 0, true, ground)
      colliders.circle(foot[0], foot[2], 0.34)
    }
    const midA = offsetPoint([swingX, beamY - 1.12, swingZ], swingYaw, sx * legX, -legSpreadZ * 0.44)
    const midB = offsetPoint([swingX, beamY - 1.12, swingZ], swingYaw, sx * legX, legSpreadZ * 0.44)
    m.rod(darkWood, midA, midB, 0.048, 0.048, 10)
  }

  m.at([swingX, beamY, swingZ], swingYaw, () => {
    // Horizontal timber ridge beam with vermilion collars and brushed brass end-caps.
    m.rod(cedar, [-1.52, 0, 0], [1.52, 0, 0], 0.088, 0.088, 14)
    for (const s of [-1, 1]) {
      m.rod(vermilion, [s * 1.32, 0, 0], [s * 1.48, 0, 0], 0.095, 0.095, 14)
      m.rod(brass, [s * 1.48, 0, 0], [s * 1.54, 0, 0], 0.096, 0.084, 14)
      m.rod(darkWood, [s * legX, -0.52, 0], [s * (legX - 0.46), 0, 0], 0.046)
      // Forged iron swing brackets & brass suspension rings.
      m.box(iron, [s * 0.44, 0, 0], [0.06, 0.21, 0.21])
      m.tube(brass, [s * 0.44, -0.12, 0], 0.038, 0.038, 0.015, 14, [0, 0, Math.PI * 0.5])
    }
  })

  // Dynamic swinging ropes + carved plank seat pivoted around the top beam.
  const swingPivot = new T.Group()
  swingPivot.name = 'maple-swing'
  swingPivot.position.set(swingX, beamY - 0.11, swingZ)
  swingPivot.rotation.y = swingYaw

  const seatModel = new GardenModel()
  const ropeCol = 0xd2b37c
  for (const s of [-1, 1]) {
    seatModel.rod(ropeCol, [s * 0.44, 0, 0], [s * 0.44, -ropeLen + 0.06, 0], 0.017, 0.017, 8)
    for (let k = 0; k < 4; k++) {
      seatModel.tube(ropeCol, [s * 0.44, -ropeLen + 0.11 + k * 0.032, 0], 0.028, 0.028, 0.026, 10)
    }
    seatModel.rod(brass, [s * 0.44, -ropeLen + 0.02, -0.14], [s * 0.44, -ropeLen + 0.02, 0.14], 0.014)
  }
  // Carved cedar swing board + slim woven seat cushion.
  seatModel.box(cedar, [0, -ropeLen, 0], [1.02, 0.056, 0.36])
  seatModel.box(darkWood, [0, -ropeLen - 0.036, 0], [0.92, 0.024, 0.26])
  cushion(seatModel, [0, -ropeLen + 0.044, 0], 0, [0.72, 0.058, 0.3], vermilion, straw)
  seatModel.mount(swingPivot)
  scene.add(swingPivot)

  shade.add([swingX, swingBaseY, swingZ], 1.1, 0.72, 0.34, swingYaw, false, ground)

  // Falling maple petals released whenever the visitor sits or pushes the swing.
  const petalGeo = new T.PlaneGeometry(0.11, 0.085)
  const petalMat = new T.MeshLambertMaterial({ color: 0xd94b2b, side: T.DoubleSide })
  const petals = new T.InstancedMesh(petalGeo, petalMat, 16)
  petals.name = 'swing-petals'
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.boundingSphere = new T.Sphere(new T.Vector3(swingX, swingBaseY + 1.8, swingZ), 3.6)
  const petalState = Array.from({ length: 16 }, () => ({
    age: 99,
    life: 4.5,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
  }))
  const dummy = new T.Object3D()
  const pCol = new T.Color()
  const petalColors = [0xd94828, 0xe87b2d, 0xc43522, 0xe8a838]
  for (let i = 0; i < 16; i++) {
    petals.setColorAt(i, pCol.set(petalColors[i % petalColors.length]))
    dummy.scale.setScalar(0)
    dummy.updateMatrix()
    petals.setMatrixAt(i, dummy.matrix)
  }
  petals.instanceMatrix.needsUpdate = true
  scene.add(petals)

  function releasePetals() {
    for (let i = 0; i < petalState.length; i++) {
      const p = petalState[i]
      p.age = (i % 5) * -0.18
      p.life = 3.2 + rnd() * 2.2
      p.x = swingX + (rnd() - 0.5) * 3.0
      p.y = beamY + 0.5 + rnd() * 1.4
      p.z = swingZ + (rnd() - 0.5) * 3.0
      p.vx = 0.25 + (rnd() - 0.5) * 0.45
      p.vy = -(0.42 + rnd() * 0.28)
      p.vz = (rnd() - 0.5) * 0.45
      p.spin = (rnd() - 0.5) * 3.5
    }
  }

  // 2. Interactive Bamboo Shishi-odoshi (竹筒鹿威) & Mossy Granite Basin right beside the clearing.
  const shishiGroup = new T.Group()
  shishiGroup.position.set(shishiX, shishiY, shishiZ)
  shishiGroup.rotation.y = shishiYaw
  scene.add(shishiGroup)

  const culm = 0x7a8d3c,
    culmDark = 0x56642a
  const basinWaterY = 0.36
  m.at([shishiX, shishiY, shishiZ], shishiYaw, () => {
    // Hewn mossy granite water trough.
    const rim = [
      [0.74, -0.24],
      [0.82, 0.24],
      [0.81, 0.39],
      [0.74, 0.44],
      [0.64, 0.44],
      [0.59, 0.38],
      [0.56, 0.16],
    ]
    m.patch(
      40,
      rim.length - 1,
      (u, v) => {
        const [r, y] = rim[Math.round(v * (rim.length - 1))]
        const a = u * Math.PI * 2
        const k = 1 + 0.022 * Math.sin(7 * a) + 0.015 * Math.cos(13 * a)
        return [[Math.sin(a) * r * k, y + 0.012 * Math.sin(4 * a), Math.cos(a) * r * 0.72 * k], v > 0.7 ? 0x5c6653 : stone]
      },
      true,
      stone,
    )
    m.lump(0x3a7a78, [0, basinWaterY - 0.012, 0], [0.64, 0.016, 0.44], undefined, 2, 0.12)
    // Wet river knocking stone beneath the rear tail of the bamboo rocker.
    m.stone(0x525753, [-0.52, 0.28, 0], [0.24, 0.19, 0.2], 0.6)
    // Bamboo supply post & angled feeder spout.
    m.rod(culm, [0.82, -0.22, 0], [0.82, 1.32, 0], 0.072, 0.062, 14)
    for (let k = 0; k < 4; k++) m.tube(culmDark, [0.82, 0.24 + k * 0.31, 0], 0.076, 0.076, 0.024, 14)
    m.rod(culm, [0.84, 1.14, 0], [0.34, 1.04, 0], 0.052, 0.044, 14)
    for (let k = 0; k < 3; k++) m.tube(darkWood, [0.82, 1.06 + k * 0.022, 0], 0.078, 0.078, 0.018, 14)
    // Twin forked bamboo uprights holding the rocker axle.
    for (const s of [-1, 1]) {
      m.rod(culm, [-0.05, -0.14, s * 0.26], [-0.05, 0.72, s * 0.26], 0.044, 0.038, 10)
      m.tube(darkWood, [-0.05, 0.56, s * 0.26], 0.048, 0.048, 0.032, 10)
    }
    m.rod(darkWood, [-0.05, 0.62, -0.29], [-0.05, 0.62, 0.29], 0.018, 0.018, 8)
    // Mossy stones & lush autumn ferns tucked around the basin.
    for (const [rx, rz, rs] of [
      [-0.86, 0.34, 0.34],
      [0.92, -0.36, 0.32],
      [0.54, 0.58, 0.25],
    ]) {
      m.stone(stone, [rx, 0.12, rz], [rs, rs * 0.6, rs * 0.82], rx * 2)
      for (let j = 0; j < 11; j++) {
        leaf(m, j % 3 === 0 ? 0x7c903e : 0x4c7436, [rx, 0.1, rz], rnd() * 6, 0.22 + rnd() * 0.28, 0.22 + rnd() * 0.26, 0.044)
      }
    }
  })

  // Animated pivoting bamboo rocker tube.
  const rockerPivot = new T.Group()
  rockerPivot.name = 'shishi-rocker'
  rockerPivot.position.set(-0.05, 0.62, 0)
  const rockerModel = new GardenModel()
  rockerModel.rod(culm, [-0.46, 0, 0], [0.44, 0, 0], 0.068, 0.064, 16)
  rockerModel.rod(0xdcc07a, [0.43, 0, 0], [0.47, -0.004, 0], 0.062, 0.058, 16)
  rockerModel.rod(0x3a4326, [0.46, 0, 0], [0.475, -0.004, 0], 0.048, 0.045, 16)
  for (const x of [-0.34, -0.02, 0.28]) rockerModel.tube(culmDark, [x, 0, 0], 0.072, 0.072, 0.024, 16, [0, 0, Math.PI * 0.5])
  rockerModel.mount(rockerPivot)
  shishiGroup.add(rockerPivot)

  // Continuous water trickle from bamboo spout + splash droplets & expanding ripple rings.
  const streamMesh = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new T.Vector3(0.35, 1.03, 0),
        new T.Vector3(0.31, 0.96, 0),
        new T.Vector3(0.29, 0.78, 0),
        new T.Vector3(0.28, basinWaterY, 0),
      ]),
      14,
      0.017,
      8,
    ),
    new T.MeshPhongMaterial({ color: 0x9cdadd, emissive: 0x244d51, transparent: true, opacity: 0.76 }),
  )
  const splashGeo = new T.SphereGeometry(0.016, 5, 4)
  const splashMat = new T.MeshBasicMaterial({ color: 0xd3efe4, transparent: true, opacity: 0.85 })
  const splashes = new T.InstancedMesh(splashGeo, splashMat, 14)
  splashes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  splashes.boundingSphere = new T.Sphere(new T.Vector3(0.28, 0.5, 0), 0.9)

  const rippleGeo = new T.RingGeometry(0.88, 1, 24)
  const rippleMat = new T.MeshBasicMaterial({ color: 0xc9efe2, transparent: true, opacity: 0.45, depthWrite: false })
  const ripples = new T.InstancedMesh(rippleGeo, rippleMat, 4)
  ripples.instanceMatrix.setUsage(T.DynamicDrawUsage)
  ripples.boundingSphere = new T.Sphere(new T.Vector3(0.22, basinWaterY, 0), 0.8)
  shishiGroup.add(streamMesh, splashes, ripples)

  colliders.box(shishiX, shishiZ, 0.95, 0.72, shishiYaw)
  shade.foot([shishiX, shishiY, shishiZ], 0.92, 0.68, 0.3, 0.56, shishiYaw, true, ground)

  m.mount(scene).name = 'west-maple-swing-grove'
  shade.mount(scene, 'swing-shadows')
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  glow.build(scene, false, glowMat)
  const haloMesh = haloDots(halos, 1.85, 0xffa642)
  scene.add(haloMesh, hollowLight)

  // Swing pendulum state.
  let angle = 0
  let vel = 0
  let occupied = false
  let line = 0
  const eyeRadius = ropeLen - 0.98
  const sinY = Math.sin(swingYaw),
    cosY = Math.cos(swingYaw)
  const sitYaw = swingYaw - Math.PI

  function stepSwing(dt: number, time: number) {
    const breeze = (occupied ? 0.04 : 0.032) * Math.sin(time * 0.95)
    const acc = -3.8 * (angle - breeze) - (occupied ? 0.34 : 0.95) * vel
    vel += acc * dt
    angle = T.MathUtils.clamp(angle + vel * dt, -0.44, 0.44)
    swingPivot.rotation.x = -angle
  }

  function eyeAtSwing(a: number, out: T.Vector3) {
    const ly = -eyeRadius * Math.cos(a)
    const lz = eyeRadius * Math.sin(a)
    out.set(swingX + lz * sinY, beamY - 0.11 + ly, swingZ + lz * cosY)
  }

  const initialEye = new T.Vector3()
  eyeAtSwing(0, initialEye)

  // Shishi-odoshi cycle state (0..1; tips at 0.78..0.96, knocks stone at 0.96!).
  let cycle = 0.25
  let splashBurst = 0
  const shishiPos = new T.Vector3(...shishiPoint)

  interactions.add(
    {
      point: new T.Vector3(...swingPoint),
      range: 3.3,
      radius: 0.92,
      label: () => '坐上枫下秋千',
      use: () => {
        occupied = true
        vel = 0.42
        releasePetals()
        eyeAtSwing(angle, initialEye)
        return {
          kind: 'sit',
          eye: initialEye.clone(),
          yaw: sitYaw,
          pitch: -0.04,
          rest: {
            exitLabel: '离开秋千',
            extra: {
              label: '轻轻荡一下',
              use: () => {
                vel += vel >= 0 ? 0.52 : -0.52
                releasePetals()
                return {
                  kind: 'toast',
                  text: swingLines[line++ % swingLines.length],
                  sound: { kind: 'rustle' },
                }
              },
            },
            advance(dt, clock, eye) {
              stepSwing(dt, clock)
              eyeAtSwing(angle, eye)
              return 0
            },
            leave() {
              occupied = false
            },
          },
        }
      },
    },
    {
      point: shishiPos,
      range: 3.1,
      radius: 0.74,
      label: () => '轻拨竹筒鹿威',
      use: () => {
        cycle = 0.79
        splashBurst = 1
        return {
          kind: 'toast',
          text: '竹筒倾水叩石，林间清响一声',
          sound: { kind: 'clack' },
        }
      },
    },
  )

  return (dt: number, time: number, night: number, lanternsLit: boolean, eye: T.Vector3) => {
    if (!occupied) stepSwing(dt, time)

    // Update falling maple petals.
    for (let i = 0; i < petalState.length; i++) {
      const p = petalState[i]
      p.age += dt
      if (p.age <= 0 || p.age >= p.life) {
        dummy.scale.setScalar(0)
        dummy.updateMatrix()
        petals.setMatrixAt(i, dummy.matrix)
        continue
      }
      const flutter = Math.sin(time * 2.6 + i * 1.9) * 0.35
      p.x += (p.vx + flutter) * dt
      p.y += p.vy * dt
      p.z += (p.vz + Math.cos(time * 2.1 + i) * 0.25) * dt
      const fade = Math.min(1, p.age * 3) * Math.min(1, (p.life - p.age) * 1.6)
      dummy.position.set(p.x, Math.max(ground(p.x, p.z) + 0.03, p.y), p.z)
      dummy.rotation.set(time * p.spin, time * 1.4 + i, Math.sin(time * 3 + i) * 0.8)
      dummy.scale.setScalar(fade)
      dummy.updateMatrix()
      petals.setMatrixAt(i, dummy.matrix)
    }
    petals.instanceMatrix.needsUpdate = true

    // Advance shishi-odoshi natural cycle & detect the gentle bamboo-on-stone knock.
    const prev = cycle
    cycle = (cycle + dt / 8.8) % 1
    let knocked = false
    if (prev < 0.78 && cycle >= 0.78) splashBurst = 1
    if (prev < 0.96 && cycle >= 0.96) knocked = true
    splashBurst = Math.max(0, splashBurst - dt * 1.1)

    let tilt = 0.22
    if (cycle < 0.78) {
      tilt = 0.22 - (cycle / 0.78) * 0.14
    } else if (cycle < 0.9) {
      const u = (cycle - 0.78) / 0.12
      tilt = 0.08 - Math.sin(u * Math.PI * 0.5) * 0.56
    } else if (cycle < 0.96) {
      const u = (cycle - 0.9) / 0.06
      tilt = -0.48 + u * 0.72
    } else {
      const u = (cycle - 0.96) / 0.04
      tilt = 0.22 + Math.sin(u * Math.PI) * 0.05
    }
    rockerPivot.rotation.z = tilt

    // Pouring splash droplets & basin ripples.
    for (let i = 0; i < splashes.count; i++) {
      const t = (time * 1.6 + i * 0.37) % 1
      const active = splashBurst > 0.05 || i < 4
      if (!active) {
        dummy.scale.setScalar(0)
        dummy.updateMatrix()
        splashes.setMatrixAt(i, dummy.matrix)
        continue
      }
      const a = i * 2.3 + time * 1.2
      dummy.position.set(
        0.29 + Math.cos(a) * 0.12 * t,
        basinWaterY + 0.24 * t * (1 - t) * (1 + splashBurst),
        Math.sin(a) * 0.12 * t,
      )
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar((0.55 + 0.65 * splashBurst) * (1 - t))
      dummy.updateMatrix()
      splashes.setMatrixAt(i, dummy.matrix)
    }
    splashes.instanceMatrix.needsUpdate = true

    dummy.rotation.set(-Math.PI / 2, 0, 0)
    for (let i = 0; i < ripples.count; i++) {
      const t = (time * 0.75 + i / ripples.count) % 1
      const r = 0.04 + 0.28 * t
      dummy.position.set(0.28, basinWaterY + 0.008, 0)
      dummy.scale.set(r, r * 0.85, 1)
      dummy.updateMatrix()
      ripples.setMatrixAt(i, dummy.matrix)
    }
    ripples.instanceMatrix.needsUpdate = true

    // Lantern glow matches the courtyard lantern switch.
    haloMesh.visible = lanternsLit
    glowMat.color.setScalar(lanternsLit ? 0.85 + night * 0.45 : 0.22 - night * 0.1)
    if (lanternsLit) {
      const flicker = 1 + 0.05 * Math.sin(time * 6.1)
      haloMesh.material.opacity = (0.26 + night * 0.62) * flicker
      hollowLight.intensity = (1.5 + night * 6.8) * flicker
    } else {
      hollowLight.intensity = 0
    }

    const shishiDist = eye.distanceTo(shishiPos)
    return {
      waterDistance: shishiDist + 3.5,
      clack: knocked && shishiDist < 22,
    }
  }
}
