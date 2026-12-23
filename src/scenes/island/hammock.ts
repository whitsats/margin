import * as T from 'three'
import { cushion, pottery } from '../../core/details'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { bark, brass, iron, Model, oak, pine, type Point } from '../../core/model'
import { printedSheet } from '../../core/printedSheet'
import { book } from '../../core/props'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { buildSignpost } from '../../core/signpost'
import { steam } from '../../core/steam'
import { CraftModel } from '../../core/surface'
import { hammockWalk } from '../walks'
import type { Obstacle } from './landmarks'
import { ground } from './terrain'

const cx = 2.6,
  cz = 20.6
const hammockYaw = 0.48
const span = 1.62
const cream = 0xf6ebd2,
  teal = 0x2c6d73,
  coral = 0xc6553b,
  straw = 0xe3c283,
  cord = 0xd6b47a

const postA = offsetPoint([cx, 0, cz], hammockYaw, -span, 0)
const postB = offsetPoint([cx, 0, cz], hammockYaw, span, 0)
const groundA = ground(postA[0], postA[2])
const groundB = ground(postB[0], postB[2])
const hookY = Math.max(groundA, groundB) + 1.56
const centerBase: Point = [cx, Math.min(groundA, groundB), cz]

export const hammockPoint: Point = [cx, hookY - 0.56, cz]

const swayLines = [
  '海风拂过吊床，视野轻轻荡开',
  '绳结微响，慢悠悠晃了一小会儿',
  '云影从海面飘过来，不必着急起身',
]

function weaveCanvas(c: CanvasRenderingContext2D) {
  c.fillStyle = '#f4e6c8'
  c.fillRect(0, 0, 512, 512)
  // Coastal hand-loomed stripes running along the hammock length.
  const bands: [number, number, string][] = [
    [22, 24, '#2c6d73'],
    [54, 10, '#c6553b'],
    [104, 34, '#367e84'],
    [146, 8, '#d49a4c'],
    [234, 44, '#295e66'],
    [358, 8, '#d49a4c'],
    [374, 34, '#367e84'],
    [448, 10, '#c6553b'],
    [466, 24, '#2c6d73'],
  ]
  for (const [y, h, color] of bands) {
    c.fillStyle = color
    c.fillRect(0, y, 512, h)
  }
  // Subtle warp and weft threads.
  c.fillStyle = '#fff8e828'
  for (let x = 0; x < 512; x += 6) c.fillRect(x, 0, 2, 512)
  c.fillStyle = '#2d241b16'
  for (let y = 0; y < 512; y += 5) c.fillRect(0, y, 512, 1.5)
}

function buildClothMesh() {
  const cols = 30,
    rows = 16
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const halfLen = 1.06,
    halfWid = 0.45
  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    const zNorm = v * 2 - 1 // -1..1 across hammock width
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const xNorm = u * 2 - 1 // -1..1 along length
      const x = xNorm * halfLen
      const sag = 1 - xNorm * xNorm
      const cup = 1 - zNorm * zNorm
      // Natural catenary drape along X, gently cupped cradle across Z.
      const y = -0.35 - 0.34 * sag - 0.08 * sag * cup + 0.04 * zNorm * zNorm * (1 - 0.4 * sag)
      const z = zNorm * halfWid * (0.94 + 0.12 * sag)
      pos.push(x, y, z)
      uv.push(u, v)
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i
        const b = a + cols + 1
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const map = printedSheet(512, 512, weaveCanvas)
  const mat = new T.MeshLambertMaterial({ map, color: 0xffffff, side: T.DoubleSide })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'hammock-canvas'
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function buildPost(m: CraftModel, shade: ContactShadows, side: -1 | 1, localGroundY: number) {
  const x = side * span
  const footY = localGroundY - hookY
  // Sturdy vertical weathered oak post buried cleanly into slope + angled rear tension strut.
  m.rod(oak, [x, footY - 0.24, 0], [x, 0.16, 0], 0.082, 0.074, 14)
  m.tube(iron, [x, 0.16, 0], 0.078, 0.078, 0.032, 14)
  m.lump(brass, [x, 0.19, 0], [0.048, 0.032, 0.048], undefined, 1)
  const strutW = offsetPoint([cx, 0, cz], hammockYaw, x + side * 0.52, 0)
  const strutY = ground(strutW[0], strutW[2]) - hookY
  m.rod(bark, [x + side * 0.52, strutY - 0.18, 0], [x, -0.52, 0], 0.052, 0.048, 10)
  // Stone anchor collar at foot.
  m.stone(0x887f74, [x, footY + 0.05, 0], [0.26, 0.13, 0.24], side * 0.8)
  // Flush horizontal hemp lashing wraps & brass suspension ring at the hook point.
  for (let k = -2; k <= 2; k++) m.tube(cord, [x, -0.02 + k * 0.026, 0], 0.088, 0.088, 0.022, 16)
  m.rod(iron, [x, 0, 0], [x - side * 0.1, -0.01, 0], 0.016)
  m.tube(brass, [x - side * 0.11, -0.02, 0], 0.042, 0.042, 0.014, 16, [0, 0, Math.PI * 0.5])
  const wp = offsetPoint([cx, 0, cz], hammockYaw, x, 0)
  shade.foot([wp[0], ground(wp[0], wp[2]), wp[2]], 0.26, 0.24, 0.28, 0.54, 0, true, ground)
}

export function buildHammock(scene: T.Scene, blocks: Obstacle[], interactions: InteractionList) {
  hammockWalk.pave(scene, ground, [0xbb9e80, 0xccb59b, 0xab9d89, 0xd2bfa0], 241)

  const m = new CraftModel({
    woods: new Set([oak, pine, bark, 0x9c724b, 0x7b5539]),
    stones: new Set([0x887f74, 0x766c63]),
    weaves: new Set([cream, teal, coral, straw, cord]),
    glaze: new Set([0x4d8a86]),
  })
  const shade = new ContactShadows()
  const glow = new Model(true)
  const halos: number[] = []

  // Fork signpost at the south edge of the camp clearing guiding both branches.
  buildSignpost(
    scene,
    -5.4,
    8.2,
    ground,
    [
      { label: '写生坡', target: [16, 0] },
      { label: '南湾吊床', target: [4, 14] },
    ],
    { shade, name: 'island-signpost' },
  )
  blocks.push([-5.4, 8.2, 0.36])

  // Three low coastal rope-bollard path lanterns warming the southeast walk at dusk.
  for (const [d, side] of [
    [5.8, -1.08],
    [13.4, 1.12],
    [20.2, -1.06],
  ]) {
    const { x, z } = hammockWalk.at(d, side)
    const y = ground(x, z)
    m.at([x, y, z], d, () => {
      m.tube(oak, [0, 0.34, 0], 0.088, 0.105, 0.88, 12)
      for (let k = 0; k < 3; k++) m.tube(cord, [0, 0.42 + k * 0.032, 0], 0.102, 0.102, 0.025, 14)
      m.tube(iron, [0, 0.8, 0], 0.11, 0.095, 0.05, 12)
      m.tube(iron, [0, 1.07, 0], 0.04, 0.135, 0.09, 12)
      m.lump(brass, [0, 1.13, 0], [0.028, 0.032, 0.028], undefined, 1)
      for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        m.rod(iron, [Math.cos(a) * 0.078, 0.81, Math.sin(a) * 0.078], [Math.cos(a) * 0.078, 1.04, Math.sin(a) * 0.078], 0.009)
      }
    })
    glow.tube(0xffc975, [x, y + 0.93, z], 0.068, 0.062, 0.21, 14)
    halos.push(x, y + 0.94, z)
    shade.foot([x, y, z], 0.18, 0.18, 0.22, 0.48, 0, true, ground)
    blocks.push([x, z, 0.32])
  }

  // Hammock timber frame grounded accurately on both ends of the slope.
  m.at([cx, hookY, cz], hammockYaw, () => {
    buildPost(m, shade, -1, groundA)
    buildPost(m, shade, 1, groundB)
  })
  blocks.push([postA[0], postA[2], 0.56], [postB[0], postB[2], 0.56])

  // Driftwood side table beside the hammock with warm ceramic tea mug, book, straw hat & lantern.
  const tbl = offsetPoint([cx, 0, cz], hammockYaw, 0.78, -1.18)
  const tblY = ground(tbl[0], tbl[2])
  const mugSteamPoint: Point = [tbl[0] - 0.14, tblY + 0.66, tbl[2] + 0.04]
  m.at([tbl[0], tblY, tbl[2]], hammockYaw - 0.22, () => {
    // Weathered tree-stump / driftwood round side table.
    m.tube(bark, [0, 0.22, 0], 0.27, 0.31, 0.54, 16)
    m.tube(pine, [0, 0.495, 0], 0.33, 0.32, 0.045, 20)
    m.tube(oak, [0, 0.495, 0], 0.342, 0.342, 0.032, 20)
    // Open sketchbook/novel, sea-glazed mug, straw sunhat with coral ribbon, and brass table lantern.
    book(m, [0.06, 0.52, -0.05], 0.35, teal, 0.28, 0.21, 0.046)
    pottery(m, [-0.15, 0.52, 0.05], 0x4d8a86, 0x7c482a, true)
    m.lathe(
      straw,
      [0.09, 0.52, 0.18],
      [
        [0.24, 0.008],
        [0.2, 0.018],
        [0.125, 0.028],
        [0.118, 0.112],
        [0.096, 0.136],
        [0.03, 0.132],
        [0, 0.128],
      ],
      24,
    )
    m.tube(coral, [0.09, 0.565, 0.18], 0.123, 0.126, 0.028, 24)
    // Small brass lantern on the corner of the stump.
    m.tube(brass, [-0.12, 0.538, -0.15], 0.068, 0.078, 0.036, 16)
    m.tube(iron, [-0.12, 0.74, -0.15], 0.032, 0.088, 0.058, 14)
    for (const a of [0, Math.PI * 0.67, Math.PI * 1.33]) {
      m.rod(brass, [-0.12 + Math.cos(a) * 0.058, 0.55, -0.15 + Math.sin(a) * 0.058], [-0.12 + Math.cos(a) * 0.058, 0.72, -0.15 + Math.sin(a) * 0.058], 0.007)
    }
  })
  const lampWorld = offsetPoint([tbl[0], tblY + 0.64, tbl[2]], hammockYaw - 0.22, -0.12, -0.15)
  glow.tube(0xffd282, lampWorld, 0.046, 0.044, 0.15, 14)
  halos.push(...lampWorld)
  shade.foot([tbl[0], tblY, tbl[2]], 0.36, 0.36, 0.26, 0.56, 0, true, ground)
  blocks.push([tbl[0], tbl[2], 0.48])

  const frameMesh = m.mount(scene)
  frameMesh.name = 'coastal-hammock-frame'
  shade.add(centerBase, 1.55, 0.58, 0.32, hammockYaw, false, ground)
  shade.mount(scene, 'hammock-shadows')

  const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  glow.build(scene, false, glowMat)
  const haloMesh = haloDots(halos, 1.9, 0xffb156)
  const lampLight = new T.PointLight(0xffb460, 1.2, 7.5, 1.6)
  lampLight.position.set(lampWorld[0], lampWorld[1] + 0.12, lampWorld[2])
  scene.add(haloMesh, lampLight)

  // Dynamic swinging hammock cradle pivoted directly along the line between the two brass hooks.
  const cradle = new T.Group()
  cradle.name = 'coastal-hammock'
  cradle.position.set(cx, hookY, cz)
  cradle.rotation.y = hammockYaw
  cradle.add(buildClothMesh())

  const rig = new CraftModel({ woods: new Set([oak, pine]), weaves: new Set([cream, teal, coral, cord]) })
  for (const s of [-1, 1]) {
    // Carved oak spreader bar + fanning clew ropes up to the hanging ring.
    rig.rod(oak, [s * 1.06, -0.35, -0.44], [s * 1.06, -0.35, 0.44], 0.025, 0.025, 10)
    for (const endZ of [-0.44, 0.44]) rig.lump(brass, [s * 1.06, -0.35, endZ], [0.03, 0.03, 0.03], undefined, 1)
    for (let k = -2; k <= 2; k++) {
      rig.rod(cord, [s * 1.51, -0.02, 0], [s * 1.06, -0.35, k * 0.2], 0.0085, 0.0085, 6)
    }
    // Delicate hanging cream fringe tassels along both long borders.
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.18
      const xNorm = x / 1.06
      const sag = 1 - xNorm * xNorm
      const y = -0.34 - 0.34 * sag
      const z = s * 0.45 * (0.94 + 0.12 * sag)
      rig.rod(cream, [x, y, z], [x, y - 0.11, z + s * 0.02], 0.009, 0.006, 5)
    }
  }
  // Striped coastal pillow tucked at the head (+X) end.
  cushion(rig, [0.58, -0.53, 0], 0.06, [0.46, 0.15, 0.36], coral, cream)
  rig.mount(cradle)
  scene.add(cradle)

  const mugSteam = steam(scene, [mugSteamPoint], 0.24)

  // Smooth damped pendulum state shared between the 3D hammock mesh and the resting eye!
  let angle = 0
  let vel = 0
  let occupied = false
  let swayLine = 0

  const swingRadius = 0.62
  const headX = 0.52
  const cosY = Math.cos(hammockYaw),
    sinY = Math.sin(hammockYaw)

  function stepPendulum(dt: number, time: number) {
    const breeze = (occupied ? 0.045 : 0.035) * Math.sin(time * 0.85) + 0.018 * Math.cos(time * 1.43)
    const target = breeze
    const acc = -3.4 * (angle - target) - (occupied ? 0.42 : 0.9) * vel
    vel += acc * dt
    angle = T.MathUtils.clamp(angle + vel * dt, -0.28, 0.28)
    cradle.rotation.x = angle
  }

  function eyeAtAngle(a: number, out: T.Vector3) {
    // Local point on the swinging hammock bed (raised comfortably above the pillow to look out over the bay).
    const ly = -swingRadius * Math.cos(a) + 0.36
    const lz = -swingRadius * Math.sin(a)
    out.set(cx + headX * cosY + lz * sinY, hookY + ly, cz - headX * sinY + lz * cosY)
  }

  // Face west-southwest across the turquoise cove, moored sailboats & sunset horizon.
  const restYaw = Math.atan2(cosY, -sinY)
  const initialEye = new T.Vector3()
  eyeAtAngle(0, initialEye)

  interactions.add({
    point: new T.Vector3(...hammockPoint),
    range: 3.3,
    radius: 0.92,
    label: () => '躺进树荫吊床',
    use: () => {
      occupied = true
      vel = 0.24
      eyeAtAngle(angle, initialEye)
      return {
        kind: 'sit',
        eye: initialEye.clone(),
        yaw: restYaw,
        pitch: 0.11,
        rest: {
          exitLabel: '从吊床起身',
          posture: 'reclining',
          extra: {
            label: '轻轻晃一下',
            use: () => {
              vel += vel >= 0 ? 0.32 : -0.32
              return {
                kind: 'toast',
                text: swayLines[swayLine++ % swayLines.length],
                sound: { kind: 'rustle' },
              }
            },
          },
          advance(dt, clock, eye) {
            stepPendulum(dt, clock)
            eyeAtAngle(angle, eye)
            return 0
          },
          leave() {
            occupied = false
          },
        },
      }
    },
  })

  return (dt: number, time: number, night: number) => {
    if (!occupied) stepPendulum(dt, time)
    mugSteam(time)
    haloMesh.material.opacity = 0.14 + 0.62 * night
    lampLight.intensity = 0.35 + 2.6 * night
    glowMat.color.setScalar(0.65 + 0.65 * night)
  }
}
