import * as T from 'three'
import { brass, oak, type Point } from '../../core/model'
import { printedSheet } from '../../core/printedSheet'
import type { ContactShadows } from '../../core/shade'
import type { CraftModel } from '../../core/surface'
import { easelWalk } from '../walks'
import type { Obstacle } from './landmarks'
import { ground } from './terrain'

const stops = [
  [2.5, -1.12],
  [13.6, 1.18],
  [23.8, -1.26],
  [34, 1.24],
]
const cols = 32,
  rows = 14,
  height = 0.62,
  length = 1.18
const ivory = '#fff1c9'

// Two screen prints share the same swallowtail pattern and the colours of the studio.
function pennantInk(c: CanvasRenderingContext2D, variant: number) {
  const blue = '#125363',
    vermilion = '#c34429'
  c.fillStyle = variant ? vermilion : blue
  c.fillRect(0, 0, 512, 256)
  c.fillStyle = variant ? '#ffc965' : '#ff8047'
  c.beginPath()
  c.arc(203, 116, 70, 0, 2 * Math.PI)
  c.fill()
  for (const [x, y, s] of [
    [206, 95, 1],
    [335, 67, 0.44],
    [294, 121, 0.3],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.fillStyle = ivory
    c.fill(new Path2D('M-104 -25 Q-50 -35 1 5 Q47 -33 100 -21 Q44 -13 8 25 L-5 25 Q-42 -11 -104 -25'))
    c.restore()
  }
  for (const [i, tint] of [ivory, '#53ada8', blue].entries()) {
    c.fillStyle = tint
    c.beginPath()
    c.moveTo(0, 256)
    for (let x = 0; x <= 512; x += 2) {
      c.lineTo(x, 166 + 23 * i + 13 * Math.sin(x * 0.029 + 1.4 * i) + 4 * Math.sin(x * 0.057))
    }
    c.lineTo(512, 256)
    c.fill()
  }
  c.fillStyle = ivory
  c.fillRect(0, 0, 34, 256)
  c.fillRect(45, 0, 5, 256)
  c.fillStyle = '#e39141'
  c.fillRect(34, 0, 9, 256)
  c.strokeStyle = ivory
  c.lineWidth = 7
  c.stroke(new Path2D('M0 4 H498 L386 128 L498 252 H0'))
  c.lineWidth = 1.6
  c.setLineDash([6, 4])
  c.stroke(new Path2D('M54 13 H478 L374 128 L478 243 H54 Z'))
  c.setLineDash([])
  c.fillStyle = '#fae6b411'
  for (let x = 0; x < 512; x += 4) c.fillRect(x, 0, 1, 256)
  for (let y = 0; y < 256; y += 4) c.fillRect(0, y, 512, 1)
}

function mast(m: CraftModel, top: number) {
  const cord = 0xdba763,
    enamel = 0x1b5558
  m.rod(oak, [0, -0.18, 0], [0, top + 0.08, 0], 0.04, 0.024, 12)
  m.tube(enamel, [0, 0.16, 0], 0.043, 0.046, 0.48)
  m.tube(brass, [0, 0.399, 0], 0.044, 0.044, 0.018)
  m.lathe(
    enamel,
    [0, top, 0],
    [
      [0.03, 0.025],
      [0.037, 0.03],
      [0.033, 0.092],
      [0.04, 0.099],
      [0.03, 0.125],
    ],
  )
  m.lathe(
    brass,
    [0, top, 0],
    [
      [0.036, 0.11],
      [0.049, 0.129],
      [0.051, 0.16],
      [0.041, 0.18],
      [0.012, 0.194],
      [0, 0.195],
    ],
  )
  for (const y of [top - 0.025, top - height + 0.025]) {
    for (let i = -2; i <= 2; i++) m.tube(cord, [0, y + i * 0.012, 0], 0.036, 0.037, 0.011, 12)
    m.curve(
      cord,
      [
        [0, y, -0.032],
        [0.065, y, -0.014],
        [0.089, y, 0],
        [0.065, y, 0.014],
        [0, y, 0.032],
      ],
      0.007,
      10,
    )
  }
  m.curve(
    cord,
    [
      [0, top - height, 0.03],
      [-0.026, top - height - 0.08, 0.034],
      [0.014, top - height - 0.23, 0.04],
    ],
    0.006,
    8,
  )
}

export function buildPennants(scene: T.Scene, m: CraftModel, shade: ContactShadows, blocks: Obstacle[]) {
  const map = printedSheet(512, 512, (c) => {
    pennantInk(c, 0)
    c.translate(0, 256)
    pennantInk(c, 1)
  })
  const indices: number[] = [],
    uv: number[] = []
  const flags = stops.map(([d, lateral], i) => {
    const { x, z } = easelWalk.at(d, lateral)
    const base: Point = [x, ground(x, z), z]
    const yaw = -1.42 + Math.sin(i * 3.7) * 0.22
    const top = 2.05 + 0.09 * Math.sin(i * 2)
    m.at(base, yaw, () => mast(m, top))
    blocks.push([x, z, 0.31])
    shade.add(base, 0.2, 0.21, 0.52, 0, true, ground)
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      for (let k = 0; k <= cols; k++) {
        const u = (k / cols) * (1 - 0.24 * (1 - Math.abs(2 * v - 1)))
        const a = uv.length / 2,
          b = a + cols + 1
        uv.push(u, 1 - ((i % 2) + 0.005 + 0.99 * v) * 0.5)
        if (j < rows && k < cols) indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
    return { x, y: base[1] + top, z, cos: Math.cos(yaw), sin: Math.sin(yaw), phase: d * 0.48 }
  })
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array((uv.length / 2) * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setIndex(indices)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('position', pos)
  const fabric = new T.Mesh(geo, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  fabric.name = 'coastal-pennants'
  fabric.castShadow = fabric.receiveShadow = true
  scene.add(fabric)

  // The luff stays on its lashings. Move the folds towards the two free tips.
  const center = new T.Vector3(flags[1].x, flags[1].y, flags[1].z)
  function flutter(t: number, eye?: T.Vector3) {
    if (eye && eye.distanceToSquared(center) > 62 * 62) return
    let n = 0
    for (const f of flags) {
      const wind = 0.5 + 0.5 * Math.sin(t * 0.87 + f.phase)
      for (let j = 0; j <= rows; j++) {
        const v = j / rows
        for (let k = 0; k <= cols; k++) {
          const u = uv[n * 2]
          const wave = 7.9 * u - 3.25 * t + f.phase + v * 0.9
          const cross = u * (0.095 * Math.sin(wave) + 0.023 * Math.sin(2.4 * wave - v * 2.1) + 0.12 * (wind - 0.5))
          const reach = 0.071 + length * u * (0.94 - 0.036 * u + wind * 0.028)
          const drop = height * v + u * (0.17 - 0.12 * wind + 0.042 * Math.cos(wave + v))
          pos.setXYZ(n++, f.x + f.cos * reach + f.sin * cross, f.y - drop, f.z - f.sin * reach + f.cos * cross)
        }
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  flutter(0)
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius += 0.4
  return flutter
}
