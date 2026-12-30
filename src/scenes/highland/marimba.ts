import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { postFoot } from '../../core/details'
import type { InteractionList } from '../../core/interact'
import { bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { printedSheet } from '../../core/printedSheet'
import { flower, leaf } from '../../core/props'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { random } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { westRidgeWalk } from '../walks'
import { ground } from './terrain'

const marimbaX = -10.2,
  marimbaZ = -10.0
const marimbaYaw = 0.22
const marimbaY = ground(marimbaX, marimbaZ)

export const marimbaPoint: Point = [marimbaX, marimbaY + 1.28, marimbaZ]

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
  cord = 0x7d5738,
  cream = 0xf6ebd2,
  coral = 0xc85339,
  indigo = 0x2b5f73

/** Painted swallowtail highland ridge flags matching island/pennants.ts textile craft. */
function paintHighlandFlag(c: CanvasRenderingContext2D, variant: number) {
  const base = variant ? '#b94932' : '#245b72'
  const accent = variant ? '#f6cb68' : '#79b8c4'
  const ivory = '#f7ecd0'
  c.fillStyle = base
  c.fillRect(0, 0, 512, 256)

  // Stylized sunlit alpine snow peak & drifting cloud ribbons.
  c.fillStyle = accent
  c.beginPath()
  c.arc(178, 92, 46, 0, Math.PI * 2)
  c.fill()

  c.fillStyle = ivory
  c.beginPath()
  c.moveTo(46, 256)
  c.lineTo(148, 122)
  c.lineTo(222, 188)
  c.lineTo(298, 108)
  c.lineTo(392, 256)
  c.closePath()
  c.fill()

  c.fillStyle = variant ? '#8c3224' : '#1a4254'
  c.beginPath()
  c.moveTo(148, 122)
  c.lineTo(180, 186)
  c.lineTo(132, 256)
  c.lineTo(46, 256)
  c.closePath()
  c.fill()

  // Cloud scroll band along lower edge.
  c.strokeStyle = ivory
  c.lineWidth = 7
  c.stroke(new Path2D('M0 5 H498 L392 128 L498 251 H0'))
  c.fillStyle = ivory
  c.fillRect(0, 0, 28, 256)
  c.fillStyle = '#d99944'
  c.fillRect(28, 0, 9, 256)
  c.strokeStyle = ivory
  c.lineWidth = 1.8
  c.setLineDash([7, 5])
  c.stroke(new Path2D('M48 16 H472 L374 128 L472 240 H48 Z'))
  c.setLineDash([])
}

function paintPlaque(c: CanvasRenderingContext2D) {
  const w = 384,
    h = 224
  const g = c.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#c89b52')
  g.addColorStop(0.5, '#b6853c')
  g.addColorStop(1, '#996c2d')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)

  c.strokeStyle = '#4e3418'
  c.lineWidth = 5
  c.strokeRect(12, 12, w - 24, h - 24)
  c.strokeStyle = 'rgba(255,238,195,0.55)'
  c.lineWidth = 1.5
  c.strokeRect(20, 20, w - 40, h - 40)

  c.fillStyle = '#2a180a'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '600 48px "Noto Serif SC", "Songti SC", Georgia, serif'
  c.fillText('山风七音', w * 0.5, 82)
  c.font = '600 32px "Noto Serif SC", "Songti SC", Georgia, serif'
  c.fillText('轻敲雪松 · 余音入云', w * 0.5, 148)
}

/** Organically sculpted rolled alpine hay bale with compressed straw bands, spiral ends & loose ground tufts. */
function placeHayBale(
  m: CraftModel,
  shade: ContactShadows,
  colliders: ColliderSet,
  x: number,
  z: number,
  yaw: number,
  rnd: () => number,
  radius = 0.56,
  length = 1.08,
  withFork = false,
) {
  const y = ground(x, z)
  const golden = new T.Color(0xdcb75f)
  const warm = new T.Color(0xb88d3d)
  const dark = new T.Color(0x916a2c)
  m.at([x, y, z], yaw, () => {
    const cy = radius * 0.86
    // Sculpted cylindrical straw barrel with indented twine grooves & fibrous ribs (outward normal)!
    m.patch(
      32,
      14,
      (u, v) => {
        const a = -u * Math.PI * 2
        const lx = (v - 0.5) * length
        const pinch =
          0.032 * Math.exp(-(((v - 0.24) / 0.045) ** 2)) + 0.032 * Math.exp(-(((v - 0.76) / 0.045) ** 2))
        const endRound = 1 - 0.07 * Math.pow(Math.abs(v * 2 - 1), 4)
        const fluff = 0.022 * Math.sin(a * 11 + v * 9) + 0.014 * Math.cos(a * 19 - v * 13)
        const r = (radius + fluff - pinch) * endRound
        const py = Math.max(-0.04, cy + Math.sin(a) * r)
        const pz = Math.cos(a) * r
        const tone = golden
          .clone()
          .lerp(warm, 0.35 + 0.35 * Math.sin(a * 17 + v * 12))
          .lerp(dark, 0.25 * (1 - Math.sin(a)) * 0.5)
        return [[lx, py, pz], tone]
      },
      true,
      hayColor,
    )
    // Spiral rolled straw faces on both flat ends (outward normals on ±X).
    for (const s of [-1, 1]) {
      m.patch(
        28,
        8,
        (u, v) => {
          const a = s * u * Math.PI * 2
          const r = radius * 0.93 * v
          const spiral = 0.5 + 0.5 * Math.sin(v * 24 + a * 2 * s)
          const px = s * (length * 0.5 + 0.012 * Math.sin(v * 14 + a * 3))
          const py = Math.max(-0.02, cy + Math.sin(a) * r)
          const pz = Math.cos(a) * r
          return [[px, py, pz], golden.clone().lerp(dark, 0.45 * spiral)]
        },
        true,
        hayShade,
      )
    }
    // Recessed baling twine loops.
    for (const f of [-0.26, 0.26]) {
      m.tube(cord, [f * length, cy, 0], radius - 0.012, radius - 0.012, 0.024, 24, [0, 0, Math.PI * 0.5])
    }
    // Stray wisps of golden straw scattered around the bale's base.
    for (let i = 0; i < 14; i++) {
      const a = i * 0.46 + rnd() * 0.3
      const sx = (rnd() - 0.5) * length * 1.15
      const sz = Math.cos(a) * (radius * 0.8 + rnd() * 0.35)
      leaf(m, i % 2 ? hayColor : hayShade, [sx, 0.02, sz], a + rnd(), 0.16 + rnd() * 0.12, 0.06, 0.018)
    }
    // Optional wooden alpine pitchfork leaning casually against the hay bale!
    if (withFork) {
      m.at([0.18, 0, radius + 0.16], 0.24, () => {
        m.rod(pine, [0, 0.02, 0.26], [0, 1.48, -0.26], 0.02, 0.018, 10)
        m.tube(iron, [0, 0.4, 0.12], 0.024, 0.024, 0.06, 10, [-0.34, 0, 0])
        m.rod(iron, [-0.15, 0.34, 0.14], [0.15, 0.34, 0.14], 0.012)
        for (const tx of [-0.14, 0, 0.14]) {
          m.curve(
            iron,
            [
              [tx, 0.34, 0.14],
              [tx, 0.18, 0.2],
              [tx, 0.02, 0.21],
            ],
            0.008,
            8,
          )
        }
      })
    }
  })
  shade.foot([x, y, z], length * 0.56, radius * 0.96, 0.3, 0.54, yaw, false, ground)
  colliders.circle(x, z, Math.max(radius, length * 0.5) + 0.14)
}

function buildWavePennants(scene: T.Scene, m: CraftModel, shade: ContactShadows, colliders: ColliderSet) {
  const map = printedSheet(512, 512, (c) => {
    paintHighlandFlag(c, 0)
    c.translate(0, 256)
    paintHighlandFlag(c, 1)
  })
  const cols = 28,
    rows = 12,
    height = 0.54,
    length = 1.06
  const indices: number[] = [],
    uv: number[] = []
  const stops: [number, number][] = [
    [3.8, -1.65],
    [7.2, 1.65],
  ]
  const flags = stops.map(([d, side], i) => {
    const { x, z } = westRidgeWalk.at(d, side)
    const y = ground(x, z)
    const base: Point = [x, y, z]
    const top = 1.98 + i * 0.08
    const yaw = 0.35 + i * 0.24
    m.at(base, yaw, () => {
      m.rod(oak, [0, -0.16, 0], [0, top + 0.06, 0], 0.044, 0.028, 14)
      m.tube(indigo, [0, 0.18, 0], 0.048, 0.052, 0.44, 16)
      m.tube(brass, [0, 0.4, 0], 0.049, 0.049, 0.018, 16)
      m.lathe(
        brass,
        [0, top + 0.04, 0],
        [
          [0.032, 0],
          [0.048, 0.028],
          [0.05, 0.064],
          [0.038, 0.09],
          [0, 0.108],
        ],
        18,
      )
      for (const h of [top - 0.03, top - height + 0.03]) {
        for (let k = -1; k <= 1; k++) m.tube(cream, [0, h + k * 0.013, 0], 0.038, 0.038, 0.011, 12)
      }
    })
    shade.foot(base, 0.16, 0.16, 0.2, 0.48, 0, true, ground)
    colliders.circle(x, z, 0.3)

    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      for (let k = 0; k <= cols; k++) {
        const u = (k / cols) * (1 - 0.21 * (1 - Math.abs(2 * v - 1)))
        const a = uv.length / 2,
          b = a + cols + 1
        uv.push(u, 1 - ((i % 2) + 0.005 + 0.99 * v) * 0.5)
        if (j < rows && k < cols) indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
    return { x, y: y + top, z, cos: Math.cos(yaw), sin: Math.sin(yaw), phase: d * 0.42 }
  })

  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((uv.length / 2) * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setIndex(indices)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('position', pos)
  const fabric = new T.Mesh(geo, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  fabric.name = 'highland-wave-flags'
  fabric.castShadow = fabric.receiveShadow = true
  scene.add(fabric)

  const center = new T.Vector3(flags[0].x, flags[0].y, flags[0].z)
  function update(t: number, eye?: T.Vector3) {
    if (eye && eye.distanceToSquared(center) > 58 * 58) return
    let n = 0
    for (const f of flags) {
      const wind = 0.5 + 0.5 * Math.sin(t * 0.92 + f.phase)
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        for (let k = 0; k <= cols; k++) {
          const u = uv[n * 2]
          const wave = 7.6 * u - 3.6 * t + f.phase + v * 0.85
          const cross = u * (0.105 * Math.sin(wave) + 0.025 * Math.sin(2.3 * wave - v * 2.0) + 0.11 * (wind - 0.5))
          const reach = 0.065 + length * u * (0.94 - 0.032 * u + wind * 0.03)
          const drop = height * v + u * (0.14 - 0.09 * wind + 0.038 * Math.cos(wave + v))
          pos.setXYZ(n++, f.x + f.cos * reach + f.sin * cross, f.y - drop, f.z - f.sin * reach + f.cos * cross)
        }
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  update(0)
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius += 0.45
  return update
}

export function buildMarimba(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  westRidgeWalk.pave(scene, ground, [0xc9beab, 0xbab19f, 0xd4c9b6, 0xaba496], 947)

  const m = new CraftModel({
    woods: new Set([oak, pine, bark, 0x7c3e2a, 0x9e5636, 0xb86d3e, 0xc78149, 0x5c3424]),
    stones: new Set([0x848785, 0x6f7476, 0x9b9d98]),
    weaves: new Set([hayColor, hayShade, cord, cream, coral, indigo]),
  })
  const shade = new ContactShadows()
  const rnd = random(953)

  // Pastoral golden rolled hay bales tucked out in the wide west pasture well clear of the marimba.
  placeHayBale(m, shade, colliders, -15.6, -4.8, 0.42, rnd, 0.56, 1.08, true)
  placeHayBale(m, shade, colliders, -17.0, -5.7, -0.35, rnd, 0.52, 0.98, false)

  // Dynamic fluttering swallowtail alpine ridge pennants guiding the west meadow walk.
  const flutterFlags = buildWavePennants(scene, m, shade, colliders)

  // --- MASTERPIECE DOUBLE-ARCHED ALPINE WIND MARIMBA INSTRUMENT FRAME ---
  const halfSpan = 1.12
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
    m.rod(oak, [foot[0], fy - 0.18, foot[2]], postTop, 0.076, 0.068, 16)
    m.at([foot[0], fy, foot[2]], marimbaYaw, () => {
      // Stepped cut-stone pedestal + forged iron shoe.
      m.lathe(
        0x848785,
        [0, -0.14, 0],
        [
          [0.24, 0],
          [0.22, 0.14],
          [0.185, 0.2],
          [0.15, 0.23],
          [0, 0.23],
        ],
        10,
      )
      postFoot(m, [0, 0.08, 0], 0.14)
      // Splayed timber stabilizer struts grounded accurately to exact local slope height.
      for (const sz of [-1, 1]) {
        const bp = offsetPoint([foot[0], 0, foot[2]], marimbaYaw, 0, sz * 0.44)
        const dy = ground(bp[0], bp[2]) - fy
        m.rod(bark, [0, dy - 0.04, sz * 0.44], [0, 0.56, 0], 0.044, 0.038, 10)
        m.box(iron, [0, 0.56, sz * 0.04], [0.11, 0.08, 0.08])
        m.stone(0x848785, [0, dy + 0.03, sz * 0.44], [0.17, 0.095, 0.17], side + sz)
      }
      // Small alpine grass blades & wild daisies tucked around each stone pedestal.
      for (let i = 0; i < 8; i++) {
        const a = i * 0.78 + side
        const r = 0.25 + rnd() * 0.18
        leaf(m, i % 2 ? 0x5c894b : 0x89a855, [Math.cos(a) * r, 0.01, Math.sin(a) * r], a, 0.14, 0.13, 0.026)
        if (i % 3 === 0) flower(m, [Math.cos(a) * (r + 0.07), 0.16, Math.sin(a) * (r + 0.07)], 0.036, i % 2 ? 0xfff8e2 : 0xb7ceef, a)
      }
    })
    shade.foot([foot[0], fy, foot[2]], 0.24, 0.52, 0.26, 0.56, marimbaYaw, false, ground)
    colliders.circle(foot[0], foot[2], 0.38)
  }

  m.at([marimbaX, baseLevel, marimbaZ], marimbaYaw, () => {
    // Double-layered arched timber crown with vertical decorative lattice balusters & bronze ridge cap!
    const upperArch: Point[] = []
    const lowerArch: Point[] = []
    const ridgeCap: Point[] = []
    for (let i = 0; i <= 18; i++) {
      const u = (i / 18) * 2 - 1
      const rise = 0.25 * (1 - u * u)
      upperArch.push([u * (halfSpan + 0.22), topY + 0.08 + rise, 0])
      lowerArch.push([u * halfSpan, topY - 0.06 + rise * 0.65, 0])
      ridgeCap.push([u * (halfSpan + 0.22), topY + 0.145 + rise, 0])
    }
    m.curve(oak, upperArch, 0.066, 26)
    m.curve(bark, lowerArch, 0.038, 22)
    m.curve(brass, ridgeCap, 0.014, 24)
    for (let i = -4; i <= 4; i++) {
      const u = i * 0.2
      const bx = u * halfSpan
      const rise = 0.25 * (1 - u * u)
      m.rod(pine, [bx, topY - 0.06 + rise * 0.65, 0], [bx, topY + 0.08 + rise, 0], 0.018, 0.018, 8)
    }

    // Main horizontal suspension crossbar with forged iron shoulder plates, brass rivets & curved knee braces.
    m.rod(0x5c3424, [-halfSpan, topY - 0.14, 0], [halfSpan, topY - 0.14, 0], 0.044, 0.044, 14)
    for (const s of [-1, 1]) {
      m.curve(
        bark,
        [
          [s * halfSpan, topY - 0.5, 0],
          [s * (halfSpan - 0.14), topY - 0.28, 0],
          [s * (halfSpan - 0.42), topY - 0.14, 0],
        ],
        0.038,
        10,
      )
      m.box(iron, [s * halfSpan, topY - 0.1, 0], [0.17, 0.15, 0.16])
      for (const dy of [-0.04, 0.04]) {
        m.rod(brass, [s * halfSpan, topY - 0.1 + dy, -0.09], [s * halfSpan, topY - 0.1 + dy, 0.09], 0.011)
      }
      // Subtle low stabilizing tie rail between both posts near knee height (keeping open sky behind bars).
      m.tube(brass, [s * halfSpan, 0.44, 0], 0.082, 0.082, 0.032, 16)
    }
    m.rod(bark, [-halfSpan, 0.44, -0.02], [halfSpan, 0.44, -0.02], 0.022, 0.022, 10)

    // Brass compass-cross wind-vane spindle pedestal atop the crown arch!
    const apexY = topY + 0.34
    m.lathe(
      brass,
      [0, apexY - 0.02, 0],
      [
        [0.055, 0],
        [0.042, 0.03],
        [0.024, 0.075],
        [0.032, 0.1],
        [0.018, 0.13],
      ],
      18,
    )
    m.rod(brass, [0, apexY + 0.1, 0], [0, apexY + 0.28, 0], 0.014, 0.011, 12)
    // Fixed 4-point brass compass arms below the rotating swift vane.
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2
      m.rod(iron, [0, apexY + 0.14, 0], [Math.cos(a) * 0.19, apexY + 0.14, Math.sin(a) * 0.19], 0.007)
      m.lump(brass, [Math.cos(a) * 0.2, apexY + 0.14, Math.sin(a) * 0.2], [0.018, 0.018, 0.018], undefined, 1)
    }

    // Carved wooden mallet quiver on the right upright holding TWO felt-headed mallets!
    m.at([halfSpan - 0.075, 0.92, 0.095], 0, () => {
      m.lathe(
        bark,
        [0, 0, 0],
        [
          [0, 0],
          [0.052, 0.006],
          [0.064, 0.16],
          [0.056, 0.168],
          [0.046, 0.168],
          [0.044, 0.02],
        ],
        20,
      )
      m.tube(brass, [0, 0.038, 0], 0.058, 0.058, 0.014, 18)
      m.tube(brass, [0, 0.142, 0], 0.065, 0.065, 0.014, 18)
      for (const [dx, dz, tiltX, tiltZ, headCol] of [
        [-0.018, 0.01, 0.06, 0.11, cream],
        [0.02, -0.01, -0.05, -0.1, coral],
      ] as const) {
        m.at([dx, 0.04, dz], 0, () => {
          m.rod(pine, [0, 0, 0], [tiltZ * 0.4, 0.34, tiltX * 0.4], 0.01, 0.009, 10)
          m.lump(headCol, [tiltZ * 0.42, 0.36, tiltX * 0.42], [0.032, 0.034, 0.032], undefined, 2)
          m.tube(brass, [tiltZ * 0.38, 0.325, tiltX * 0.38], 0.012, 0.012, 0.016, 10)
        })
      }
    })

    // Small beveled oak plaque backing on the left upright for the engraved bronze inscription!
    m.box(bark, [-halfSpan + 0.05, 1.06, 0.062], [0.24, 0.15, 0.024])
    m.box(brass, [-halfSpan + 0.05, 1.06, 0.072], [0.215, 0.128, 0.008])
  })

  // Engraved bronze poetic inscription plaque mounted on the left upright.
  const plaqueMap = printedSheet(384, 224, paintPlaque)
  const plaqueMesh = new T.Mesh(
    new T.PlaneGeometry(0.205, 0.12),
    new T.MeshLambertMaterial({ map: plaqueMap, color: 0xffffff }),
  )
  plaqueMesh.name = 'marimba-plaque'
  const plaquePos = offsetPoint([marimbaX, baseLevel + 1.06, marimbaZ], marimbaYaw, -halfSpan + 0.05, 0.078)
  plaqueMesh.position.set(...plaquePos)
  plaqueMesh.rotation.y = marimbaYaw
  scene.add(plaqueMesh)

  // Dynamic sculpted soaring mountain-swift weathervane atop the arch!
  const vane = new T.Group()
  vane.name = 'marimba-vane'
  vane.position.set(marimbaX, baseLevel + topY + 0.59, marimbaZ)
  const vm = new CraftModel({ woods: new Set([oak, pine, 0x9e5636]), weaves: new Set([cream]) })
  // Brass pointer arrow + turned counterweight sphere.
  vm.rod(brass, [-0.3, 0, 0], [0.35, 0, 0], 0.01, 0.009, 12)
  vm.rod(brass, [0.34, 0, 0], [0.43, 0, 0], 0.028, 0.002, 14)
  vm.lump(brass, [0, 0, 0], [0.028, 0.028, 0.028], undefined, 2)
  // Carved cedar swift-tail fin with forked swallowtail cutout & swept wings!
  vm.box(pine, [-0.22, 0.02, 0], [0.22, 0.11, 0.014], [0, 0, 0.14])
  vm.box(0x9e5636, [-0.26, -0.035, 0], [0.2, 0.08, 0.014], [0, 0, -0.18])
  for (const s of [-1, 1]) {
    vm.box(oak, [0.02, 0.055, s * 0.08], [0.16, 0.014, 0.18], [s * 0.32, s * 0.28, 0.1])
  }
  vm.mount(vane)
  scene.add(vane)

  // --- SEVEN CONCERT-CRAFTED LAMINATED CEDAR/ROSEWOOD TONE BARS ---
  const barGroup = new T.Group()
  barGroup.name = 'wind-marimba-bars'
  barGroup.position.set(marimbaX, baseLevel + topY - 0.15, marimbaZ)
  barGroup.rotation.y = marimbaYaw
  scene.add(barGroup)

  const barColors = [0x6e3524, 0x80402a, 0x934d31, 0xa35a37, 0xb1663c, 0xbe7342, 0xc78149]
  const barPivots: T.Group[] = []
  const barState = Array.from({ length: 7 }, () => ({ amp: 0, phase: 0 }))

  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.262
    const barLen = 0.84 - i * 0.058
    const hangDrop = 0.34 + (i % 2) * 0.022
    const piv = new T.Group()
    piv.position.set(x, 0, 0)
    const bm = new CraftModel({ woods: new Set([...barColors, pine, bark]), weaves: new Set([cord, cream]) })
    // Twin braided suspension cords + top crossbar brass hook + ceramic/wood damper bead.
    bm.tube(brass, [0, 0.008, 0], 0.018, 0.018, 0.026, 12)
    bm.rod(cord, [-0.025, 0, 0], [-0.025, -hangDrop, 0], 0.0055, 0.0055, 6)
    bm.rod(cord, [0.025, 0, 0], [0.025, -hangDrop, 0], 0.0055, 0.0055, 6)
    bm.lump(pine, [0, -hangDrop * 0.45, 0], [0.022, 0.018, 0.022], undefined, 1)
    bm.tube(brass, [0, -hangDrop + 0.012, 0], 0.028, 0.028, 0.016, 12)

    // Laminated two-tone chamfered tone bar with warm maple center inlay & brass end caps!
    const barMidY = -hangDrop - barLen * 0.5
    bm.box(barColors[i], [0, barMidY, 0], [0.146, barLen, 0.036])
    bm.box(pine, [0, barMidY, 0], [0.028, barLen - 0.03, 0.039])
    for (const endSign of [-1, 1]) {
      bm.box(brass, [0, barMidY + endSign * (barLen * 0.5 + 0.004), 0], [0.15, 0.014, 0.04])
    }
    // Acoustic node brass rings on front and back + suspended lower brass chime bob!
    for (const frac of [0.2, 0.8]) {
      const ny = -hangDrop - barLen * frac
      bm.rod(brass, [0, ny, -0.023], [0, ny, 0.023], 0.015, 0.015, 12)
      bm.rod(bark, [0, ny, -0.025], [0, ny, 0.025], 0.007, 0.007, 10)
    }
    const bottomY = -hangDrop - barLen
    bm.rod(cord, [0, bottomY, 0], [0, bottomY - 0.1, 0], 0.0045, 0.0045, 6)
    bm.lathe(
      brass,
      [0, bottomY - 0.145, 0],
      [
        [0, 0],
        [0.024, 0.012],
        [0.026, 0.03],
        [0.016, 0.046],
        [0, 0.052],
      ],
      14,
    )
    bm.mount(piv)
    barGroup.add(piv)
    barPivots.push(piv)
  }

  colliders.box(marimbaX, marimbaZ, 1.24, 0.44, marimbaYaw)
  shade.add([marimbaX, marimbaY, marimbaZ], 1.24, 0.5, 0.34, marimbaYaw, false, ground)
  m.mount(scene).name = 'alpine-wind-marimba'
  shade.mount(scene, 'marimba-shadows')

  // Pending staggered bar strikes synced with audio/index.ts marimba notes (0.235s spacing).
  const queue: { delay: number; bar: number }[] = []
  let phrase = 0

  interactions.add({
    point: new T.Vector3(...marimbaPoint),
    range: 4.3,
    radius: 1.05,
    label: () => '轻敲山风木琴',
    use: () => {
      const idx = phrase++ % marimbaLines.length
      const seq = barSequences[idx]
      seq.forEach((bar, step) => {
        queue.push({ delay: step * 0.235, bar })
      })
      return {
        kind: 'toast',
        stamp: 'marimba',
        text: marimbaLines[idx],
        sound: { kind: 'marimba', note: idx },
      }
    },
  })

  return (dt: number, time: number, eye?: T.Vector3) => {
    flutterFlags(time, eye)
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
