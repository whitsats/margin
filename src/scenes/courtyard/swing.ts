import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { cushion } from '../../core/details'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { brass, iron, Model, oak, pine, type Point } from '../../core/model'
import { flower, leaf } from '../../core/props'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { random } from '../../core/shapes'
import { westWalk } from '../walks'
import { lanternRoof } from './lantern'
import { ground } from './terrain'
import { cedar, darkWood, GardenModel, stone, stoneLight, straw, vermilion } from './timber'

const swingX = -19.5,
  swingZ = -16.2
const swingYaw = 1.11
const swingBaseY = ground(swingX, swingZ)
const beamY = swingBaseY + 2.76
const ropeLen = 2.16

export const swingPoint: Point = [swingX, beamY - ropeLen + 0.52, swingZ]

const shishiX = -18.2,
  shishiZ = -7.8
const shishiYaw = 0.28
const shishiY = ground(shishiX, shishiZ)
export const shishiPoint: Point = [shishiX, shishiY + 0.68, shishiZ]

const swingLines = [
  '秋千轻荡起来，红叶在风里打了个旋',
  '绳索微晃，池塘和桥影慢慢起伏',
  '松开脚步，让山里的秋风推一把',
]

/** Sculpted 5-lobed folded autumn maple leaf geometry for drifting swing petals. */
function buildMapleLeafGeo() {
  const pos: number[] = []
  const idx: number[] = []
  const center: Point = [0, 0.008, 0]
  pos.push(...center)
  // Alternating lobe tips and sinuses around the palmate star silhouette.
  const pts: [number, number, number][] = [
    [0, 0, -0.04], // base
    [-0.032, 0.006, -0.025],
    [-0.072, 0.015, -0.022], // lower-left lobe
    [-0.042, 0.009, 0.004],
    [-0.082, 0.02, 0.044], // mid-left lobe
    [-0.026, 0.01, 0.038],
    [0, 0.024, 0.095], // main center lobe
    [0.026, 0.01, 0.038],
    [0.082, 0.02, 0.044], // mid-right lobe
    [0.042, 0.009, 0.004],
    [0.072, 0.015, -0.022], // lower-right lobe
    [0.032, 0.006, -0.025],
  ]
  for (const p of pts) pos.push(...p)
  for (let i = 0; i < pts.length; i++) {
    const a = 1 + i
    const b = 1 + ((i + 1) % pts.length)
    idx.push(0, a, b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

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

/** Traditional dark palm-fiber cross-lashing (shuro-nawa) used in Japanese bamboo garden joints. */
function palmLashing(m: GardenModel, center: Point, radius: number, axis: 'x' | 'z' = 'z') {
  const twine = 0x26211d
  for (let i = -2; i <= 2; i++) {
    const off = i * 0.012
    const rot: Point = axis === 'z' ? [0.42, 0, 0.48] : [0.48, 0, 0.42]
    m.tube(twine, [center[0] + (axis === 'x' ? off : 0), center[1] + off * 0.4, center[2] + (axis === 'z' ? off : 0)], radius, radius, 0.014, 14, rot)
    m.tube(twine, [center[0] - (axis === 'x' ? off : 0), center[1] + off * 0.4, center[2] - (axis === 'z' ? off : 0)], radius, radius, 0.014, 14, [-rot[0], 0, -rot[2]])
  }
  // Small tied knot bump & two short hanging palm cord ends.
  m.lump(twine, [center[0], center[1], center[2] + radius], [0.022, 0.022, 0.018], undefined, 1)
  for (const s of [-1, 1]) {
    m.curve(
      twine,
      [
        [center[0], center[1], center[2] + radius],
        [center[0] + s * 0.022, center[1] - 0.055, center[2] + radius + 0.012],
        [center[0] + s * 0.035, center[1] - 0.115, center[2] + radius + 0.008],
      ],
      0.0055,
      8,
    )
  }
}

export function buildSwing(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  westWalk.pave(scene, ground, [0x8c8a74, 0x9c9681, 0x999784, 0xb7ab91], 707)

  const m = new GardenModel()
  const shade = new ContactShadows()
  const glow = new Model(true)
  const halos: number[] = []
  const rnd = random(813)
  const tile = 0x374350,
    tileRib = 0x4a5867

  // Two mossy stone lanterns spaced well along the west trail bends (leaving the swing terrace completely open).
  const bend = westWalk.at(9.6, 1.35)
  addStoneLantern(m, glow, shade, colliders, halos, bend.x, bend.z)
  addStoneLantern(m, glow, shade, colliders, halos, -14.1, -9.8)

  const hollowLight = new T.PointLight(0xffae52, 4.2, 16, 1.45)
  hollowLight.position.set(-14.1, ground(-14.1, -9.8) + 1.65, -9.8)

  // --- 1. EAST-ASIAN GARDEN TIMBER SWING ARBOR WITH TILED CROWN BEAM ---
  const legX = 1.2,
    legSpreadZ = 0.88
  for (const sx of [-1, 1]) {
    const feetY: number[] = []
    for (const sz of [-1, 1]) {
      const foot = offsetPoint([swingX, 0, swingZ], swingYaw, sx * legX, sz * legSpreadZ)
      const footY = ground(foot[0], foot[2])
      feetY.push(footY)
      const top = offsetPoint([swingX, beamY, swingZ], swingYaw, sx * legX, 0)
      // Carved stepped octagonal granite column plinth with moss cushions & iron ankle collar.
      m.at([foot[0], footY, foot[2]], swingYaw, () => {
        m.lathe(
          stone,
          [0, -0.14, 0],
          [
            [0.27, 0],
            [0.255, 0.14],
            [0.225, 0.21],
            [0.195, 0.24],
            [0.16, 0.27],
            [0, 0.27],
          ],
          8,
        )
        m.lathe(
          stoneLight,
          [0, 0.125, 0],
          [
            [0.195, 0],
            [0.185, 0.018],
            [0.155, 0.026],
          ],
          8,
        )
        // Small moss pads & fallen autumn maple leaf clinging to each stone plinth.
        for (let j = 0; j < 3; j++) {
          const a = j * 2.1 + sx + sz
          m.lump(0x647b39, [Math.cos(a) * 0.19, 0.12, Math.sin(a) * 0.19], [0.068, 0.022, 0.056], [0, a, 0], 1)
        }
        leaf(m, sz > 0 ? 0xc84524 : 0xe59c32, [sx * 0.12, 0.145, sz * 0.08], sx + sz, 0.085, 0.015, 0.032)
      })
      // Tapered chamfered cedar leg with forged iron collar at the base.
      m.rod(cedar, [foot[0], footY + 0.08, foot[2]], top, 0.088, 0.072, 16)
      const collarPos = offsetPoint([foot[0], footY + 0.24, foot[2]], swingYaw, 0, -sz * 0.04)
      m.tube(iron, collarPos, 0.094, 0.092, 0.09, 14)
      m.tube(brass, [collarPos[0], collarPos[1] + 0.048, collarPos[2]], 0.092, 0.092, 0.014, 14)
      shade.foot([foot[0], footY, foot[2]], 0.28, 0.28, 0.25, 0.58, 0, true, ground)
      colliders.circle(foot[0], foot[2], 0.36)
    }

    // Double mortised side rails with delicate vertical cedar kumiko lattice spindles between them!
    const lowH = beamY - 1.56,
      highH = beamY - 0.92
    for (const [h, frac] of [
      [lowH, 0.58],
      [highH, 0.35],
    ]) {
      const pA = offsetPoint([swingX, h, swingZ], swingYaw, sx * legX, -legSpreadZ * frac)
      const pB = offsetPoint([swingX, h, swingZ], swingYaw, sx * legX, legSpreadZ * frac)
      m.rod(darkWood, pA, pB, 0.042, 0.042, 10)
      for (const endP of [pA, pB]) m.lump(brass, endP, [0.024, 0.024, 0.024], undefined, 1)
    }
    for (let k = -2; k <= 2; k++) {
      const zOff = k * 0.125
      const bPt = offsetPoint([swingX, lowH, swingZ], swingYaw, sx * legX, zOff)
      const tPt = offsetPoint([swingX, highH, swingZ], swingYaw, sx * legX, zOff)
      m.rod(oak, bPt, tPt, 0.014, 0.014, 8)
    }
  }

  // Double-tiered arbor crown beam with dougong-style stepped brackets & miniature clay-tile rain ridge!
  m.at([swingX, beamY, swingZ], swingYaw, () => {
    // Primary cedar carrying beam + vermilion lacquered end sleeves + brushed brass end-caps.
    m.rod(cedar, [-1.58, 0, 0], [1.58, 0, 0], 0.09, 0.09, 18)
    for (const s of [-1, 1]) {
      m.rod(vermilion, [s * 1.32, 0, 0], [s * 1.54, 0, 0], 0.097, 0.097, 18)
      m.rod(brass, [s * 1.54, 0, 0], [s * 1.61, 0, 0], 0.099, 0.086, 18)
      // Curved diagonal knee braces + stepped dougong timber brackets supporting the upper rain cap.
      m.rod(darkWood, [s * legX, -0.54, 0], [s * (legX - 0.48), 0, 0], 0.048, 0.044, 10)
      m.box(iron, [s * legX, 0, 0], [0.16, 0.21, 0.21])
      m.box(darkWood, [s * legX, 0.145, 0], [0.24, 0.075, 0.24])
      m.box(vermilion, [s * legX, 0.21, 0], [0.32, 0.065, 0.28])
      // Heavy forged iron suspension collar & brass swivel shackle for each swing rope.
      m.box(iron, [s * 0.46, 0, 0], [0.068, 0.22, 0.22])
      m.rod(brass, [s * 0.46, 0.04, -0.12], [s * 0.46, 0.04, 0.12], 0.014)
      m.tube(brass, [s * 0.46, -0.125, 0], 0.042, 0.042, 0.016, 16, [0, 0, Math.PI * 0.5])
    }
    // Center timber purlin & miniature pitched gray clay-tile rain cap sheltering the beam!
    m.box(darkWood, [0, 0.275, 0], [3.38, 0.08, 0.22])
    for (const sz of [-1, 1]) {
      const slope = sz * 0.34
      m.box(darkWood, [0, 0.34, sz * 0.19], [3.46, 0.04, 0.42], [slope, 0, 0])
      m.box(tile, [0, 0.368, sz * 0.2], [3.54, 0.032, 0.44], [slope, 0, 0])
      // Individual raised cylindrical tile ribs running across the miniature tiled eave.
      for (let i = -8; i <= 8; i++) {
        m.rod(tileRib, [i * 0.205, 0.445, sz * 0.02], [i * 0.205, 0.305, sz * 0.41], 0.02, 0.022, 8)
      }
    }
    // Crown ridge beam with upturned brass roof ridge caps.
    m.box(tileRib, [0, 0.455, 0], [3.62, 0.078, 0.095])
    for (const s of [-1, 1]) m.lump(brass, [s * 1.82, 0.478, 0], [0.048, 0.056, 0.055], undefined, 1)
  })

  // --- DYNAMIC SWINGING BRAIDED ROPES + THREE-PLANK CARVED SEAT ---
  const swingPivot = new T.Group()
  swingPivot.name = 'maple-swing'
  swingPivot.position.set(swingX, beamY - 0.115, swingZ)
  swingPivot.rotation.y = swingYaw

  const seatModel = new GardenModel()
  const ropeA = 0xd6b780,
    ropeB = 0xb89660
  for (const s of [-1, 1]) {
    const rx = s * 0.46
    // Authentic 2-strand twisted hemp rope helix!
    for (const phase of [0, Math.PI]) {
      const pts: Point[] = []
      const steps = 42
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const y = -t * (ropeLen - 0.04)
        const twist = t * Math.PI * 16 + phase
        pts.push([rx + Math.cos(twist) * 0.011, y, Math.sin(twist) * 0.011])
      }
      seatModel.curve(phase === 0 ? ropeA : ropeB, pts, 0.0105, 48)
    }
    // Whipped rope knot binding collar & brass ferrule right above the wooden seat.
    for (let k = 0; k < 5; k++) {
      seatModel.tube(k % 2 ? ropeA : ropeB, [rx, -ropeLen + 0.08 + k * 0.028, 0], 0.03, 0.03, 0.024, 14)
    }
    seatModel.tube(brass, [rx, -ropeLen + 0.04, 0], 0.026, 0.028, 0.022, 14)
    // Beneath-seat transverse dark-wood stiffening cleat + brass carriage bolts.
    seatModel.box(darkWood, [rx, -ropeLen - 0.038, 0], [0.085, 0.036, 0.35])
    for (const bz of [-0.115, 0.115]) seatModel.lump(brass, [rx, -ropeLen + 0.032, bz], [0.014, 0.009, 0.014], undefined, 1)
    // Tiny hanging knot tassels underneath the seat board.
    seatModel.lump(ropeB, [rx, -ropeLen - 0.075, 0], [0.026, 0.024, 0.026], undefined, 1)
    seatModel.rod(ropeA, [rx, -ropeLen - 0.085, 0], [rx, -ropeLen - 0.16, 0], 0.016, 0.008, 6)
  }
  // Three individual beveled cedar seat slats with micro-gaps + piped vermilion brocade cushion + bow ties.
  for (let i = -1; i <= 1; i++) {
    seatModel.box(i === 0 ? cedar : oak, [0, -ropeLen, i * 0.122], [1.06, 0.05, 0.108])
  }
  cushion(seatModel, [0, -ropeLen + 0.044, 0], 0, [0.76, 0.062, 0.31], vermilion, straw)
  for (const s of [-1, 1]) {
    for (const tz of [-0.09, 0.09]) {
      seatModel.rod(straw, [s * 0.37, -ropeLen + 0.045, tz], [s * 0.45, -ropeLen + 0.055, 0], 0.007, 0.007, 6)
    }
  }
  seatModel.mount(swingPivot)
  scene.add(swingPivot)

  shade.add([swingX, swingBaseY, swingZ], 1.15, 0.76, 0.35, swingYaw, false, ground)

  // Scattered 3D fallen autumn maple & ginkgo leaves carpeting the swing glade!
  const leafPalette = [0xc94222, 0xe27728, 0xd8a136, 0xa8311b, 0xebba44]
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39 + rnd() * 0.5
    const r = 0.65 + rnd() * 2.95
    const lx = swingX + Math.cos(a) * r
    const lz = swingZ + Math.sin(a) * r
    const ly = ground(lx, lz)
    leaf(m, leafPalette[i % leafPalette.length], [lx, ly + 0.018, lz], rnd() * 6.28, 0.09 + rnd() * 0.05, 0.012, 0.036 + rnd() * 0.016)
  }

  // Sculpted 5-lobed maple leaves that flutter down when the visitor sits or pushes the swing.
  const petalGeo = buildMapleLeafGeo()
  const petalMat = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide })
  const petals = new T.InstancedMesh(petalGeo, petalMat, 18)
  petals.name = 'swing-petals'
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.boundingSphere = new T.Sphere(new T.Vector3(swingX, swingBaseY + 1.8, swingZ), 3.8)
  const petalState = Array.from({ length: 18 }, () => ({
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
  for (let i = 0; i < 18; i++) {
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
      p.age = (i % 6) * -0.16
      p.life = 3.4 + rnd() * 2.2
      p.x = swingX + (rnd() - 0.5) * 3.1
      p.y = beamY + 0.45 + rnd() * 1.4
      p.z = swingZ + (rnd() - 0.5) * 3.1
      p.vx = 0.25 + (rnd() - 0.5) * 0.45
      p.vy = -(0.38 + rnd() * 0.26)
      p.vz = (rnd() - 0.5) * 0.45
      p.spin = (rnd() - 0.5) * 3.2
    }
  }

  // --- 2. MASTERPIECE INTERACTIVE BAMBOO SHISHI-ODOSHI, ROCKERY & LADLE ---
  const shishiGroup = new T.Group()
  shishiGroup.position.set(shishiX, shishiY, shishiZ)
  shishiGroup.rotation.y = shishiYaw
  scene.add(shishiGroup)

  const culm = 0x7a8d3c,
    culmDark = 0x56642a
  const basinWaterY = 0.36
  m.at([shishiX, shishiY, shishiZ], shishiYaw, () => {
    // Sculpted mossy granite water trough.
    const rim = [
      [0.74, -0.24],
      [0.83, 0.24],
      [0.82, 0.39],
      [0.75, 0.445],
      [0.64, 0.445],
      [0.59, 0.38],
      [0.56, 0.16],
    ]
    m.patch(
      44,
      rim.length - 1,
      (u, v) => {
        const [r, y] = rim[Math.round(v * (rim.length - 1))]
        const a = u * Math.PI * 2
        const k = 1 + 0.022 * Math.sin(7 * a) + 0.015 * Math.cos(13 * a)
        return [[Math.sin(a) * r * k, y + 0.012 * Math.sin(4 * a), Math.cos(a) * r * 0.72 * k], v > 0.7 ? 0x5a6550 : stone]
      },
      true,
      stone,
    )
    // Shallow reflective pool + wet river-pebble bed visible inside + two floating maple leaves!
    m.lump(0x3a7a78, [0, basinWaterY - 0.012, 0], [0.64, 0.016, 0.44], undefined, 2, 0.12)
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.08 + 0.42 * Math.sqrt(i / 16)
      m.lump(
        i % 3 === 0 ? 0x4b5352 : 0x626b67,
        [Math.cos(a) * r, basinWaterY - 0.026, Math.sin(a) * r * 0.65],
        [0.055 + (i % 3) * 0.018, 0.025, 0.045],
        [0, a, 0],
        1,
      )
    }
    leaf(m, 0xcf4522, [-0.14, basinWaterY + 0.008, 0.14], 0.9, 0.08, 0.006, 0.032)
    leaf(m, 0xe89c32, [0.06, basinWaterY + 0.008, -0.15], 2.4, 0.072, 0.006, 0.028)

    // Moss pads hugging the granite rim.
    for (let i = 0; i < 18; i++) {
      const a = i * 0.36 + rnd() * 0.25
      m.lump(
        i % 3 === 0 ? 0x507336 : 0x77893a,
        [Math.sin(a) * 0.72, 0.44, Math.cos(a) * 0.51],
        [0.065 + rnd() * 0.06, 0.034, 0.055],
        undefined,
        1,
      )
    }

    // Wet river knocking stone beneath the rear tail of the bamboo rocker.
    m.stone(0x4c524f, [-0.52, 0.28, 0], [0.24, 0.19, 0.21], 0.6)

    // Mossy stone rockery backing the bamboo supply post so the spring feels grounded in the hillside.
    m.stone(stone, [0.96, 0.28, -0.14], [0.46, 0.42, 0.42], 0.4)
    m.stone(stone, [1.14, 0.18, 0.24], [0.36, 0.28, 0.34], 1.7)
    m.stone(stoneLight, [0.78, 0.16, -0.44], [0.32, 0.24, 0.28], 2.5)

    // Bamboo supply post & angled feeder spout bound with traditional black palm-fiber cross-lashings!
    m.rod(culm, [0.82, -0.22, 0], [0.82, 1.34, 0], 0.072, 0.062, 16)
    for (let k = 0; k < 4; k++) m.tube(culmDark, [0.82, 0.24 + k * 0.31, 0], 0.076, 0.076, 0.024, 16)
    m.rod(culm, [0.84, 1.14, 0], [0.34, 1.04, 0], 0.052, 0.044, 16)
    m.rod(0xdec079, [0.34, 1.04, 0], [0.32, 1.036, 0], 0.044, 0.043, 14)
    palmLashing(m, [0.82, 1.13, 0], 0.082, 'z')

    // Twin bamboo uprights with cross-lashed pivot collars.
    for (const s of [-1, 1]) {
      m.rod(culm, [-0.05, -0.14, s * 0.26], [-0.05, 0.74, s * 0.26], 0.044, 0.038, 12)
      m.tube(culmDark, [-0.05, 0.34, s * 0.26], 0.046, 0.046, 0.02, 12)
      palmLashing(m, [-0.05, 0.62, s * 0.26], 0.052, 'x')
    }
    m.rod(darkWood, [-0.05, 0.62, -0.31], [-0.05, 0.62, 0.31], 0.017, 0.017, 10)

    // Traditional bamboo water ladle (hishaku) resting gracefully across the front-right stone lip!
    m.at([0.32, 0.47, 0.34], -0.46, () => {
      m.rod(culm, [-0.36, 0.015, 0], [0.16, 0.015, 0], 0.011, 0.009, 10)
      m.tube(culmDark, [-0.14, 0.015, 0], 0.013, 0.013, 0.016, 10, [0, 0, Math.PI * 0.5])
      m.lathe(
        0x8a9b46,
        [0.19, -0.025, 0],
        [
          [0, 0],
          [0.052, 0.002],
          [0.056, 0.082],
          [0.048, 0.082],
          [0.045, 0.012],
          [0, 0.01],
        ],
        18,
      )
    })

    // Surrounding mossy stones, lush garden ferns & pale autumn chrysanthemums.
    for (const [rx, rz, rs] of [
      [-0.86, 0.34, 0.34],
      [0.92, -0.36, 0.32],
      [0.54, 0.58, 0.25],
    ]) {
      m.stone(stone, [rx, 0.12, rz], [rs, rs * 0.6, rs * 0.82], rx * 2)
      for (let j = 0; j < 12; j++) {
        leaf(m, j % 3 === 0 ? 0x7c903e : 0x4c7436, [rx, 0.1, rz], rnd() * 6, 0.22 + rnd() * 0.28, 0.22 + rnd() * 0.26, 0.044)
      }
      if (rx < 0) {
        flower(m, [rx + 0.12, 0.32, rz + 0.16], 0.048, 0xfff5d8, 0.4)
        flower(m, [rx - 0.08, 0.28, rz + 0.24], 0.042, 0xf2c85c, 1.9)
      }
    }
  })

  // Animated pivoting bamboo rocker tube with beveled open lip & dark palm-twine pivot band.
  const rockerPivot = new T.Group()
  rockerPivot.name = 'shishi-rocker'
  rockerPivot.position.set(-0.05, 0.62, 0)
  const rockerModel = new GardenModel()
  rockerModel.rod(culm, [-0.46, 0, 0], [0.44, 0, 0], 0.068, 0.064, 18)
  rockerModel.rod(0xdcc07a, [0.43, 0, 0], [0.47, -0.004, 0], 0.062, 0.058, 18)
  rockerModel.rod(0x3a4326, [0.46, 0, 0], [0.475, -0.004, 0], 0.048, 0.045, 18)
  for (const x of [-0.34, -0.02, 0.28]) {
    rockerModel.tube(culmDark, [x, 0, 0], 0.072, 0.072, 0.024, 18, [0, 0, Math.PI * 0.5])
  }
  rockerModel.tube(0x26211d, [0, 0, 0], 0.074, 0.074, 0.036, 16, [0, 0, Math.PI * 0.5])
  rockerModel.mount(rockerPivot)
  shishiGroup.add(rockerPivot)

  // Continuous water trickle pouring cleanly into the beveled mouth of the bamboo rocker.
  const streamMesh = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new T.Vector3(0.35, 1.03, 0),
        new T.Vector3(0.37, 0.96, 0),
        new T.Vector3(0.38, 0.78, 0),
        new T.Vector3(0.37, basinWaterY, 0),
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
  shade.foot([shishiX, shishiY, shishiZ], 0.96, 0.72, 0.32, 0.58, shishiYaw, true, ground)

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
    out.set(swingX + lz * sinY, beamY - 0.115 + ly, swingZ + lz * cosY)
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
      range: 5.1,
      radius: 0.96,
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

    // Update sculpted falling 5-lobed maple leaves.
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
