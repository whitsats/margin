import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { brass, Model, oak, type Point } from '../../core/model'
import { random } from '../../core/shapes'
import { ground } from './terrain'
import { cedar, darkWood, stone, vermilion, type GardenModel } from './timber'

const x = -13.15
const z = -32.4
const y = ground(x, z)
const yaw = 1.12
export const windNotesPos: Point = [x, y + 1.5, z]

const notes = [
  '寄给山下的你\n\n今天的风是桂花味的。\n我在山坡上多坐了一会儿，\n替你也闻了闻。',
  '山门前捡到一片银杏，\n夹进了那本没读完的书。\n\n等下次翻开，又是秋天。',
  '昨夜下雨，石阶上积了一汪水。\n一只麻雀低下头，\n喝掉了半朵云。',
  '原本是来等日落的。\n\n数着池里的鱼，\n一抬头，已经是月亮了。',
]

// A single atlas lets all eighteen paper strips keep their instancing.
function paperInk() {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  if (typeof document === 'undefined') return material
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 512
  const c = canvas.getContext('2d')
  if (!c) return material
  c.fillStyle = '#fffdf3'
  c.fillRect(0, 0, 1536, 512)
  const phrases = ['有风来信', '枫叶知秋', '云在山间', '今日晴好', '落花有声', '一盏清茶', '细雨初歇', '月照归途']
  phrases.forEach((phrase, i) => {
    c.save()
    c.translate(192 * i, 0)
    c.strokeStyle = '#b88a59'
    c.lineWidth = 2
    c.strokeRect(17, 25, 158, 467)
    c.textAlign = 'center'
    c.fillStyle = '#363d36'
    c.font = '600 75px STKaiti, KaiTi, SimSun, serif'
    Array.from(phrase).forEach((glyph, j) => c.fillText(glyph, 104 + 3 * Math.cos(i + j), 112 + j * 88))
    c.fillStyle = '#b8392b'
    c.fillRect(36, 402, 55, 56)
    c.fillStyle = '#fff2d5'
    c.font = '600 39px KaiTi, SimSun, serif'
    c.fillText('余', 64, 443)
    c.restore()
  })
  material.map = new T.CanvasTexture(canvas)
  material.map.colorSpace = T.SRGBColorSpace
  material.map.anisotropy = 4
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vMapUv.x=(vMapUv.x+float((gl_InstanceID*3)%8))*.125;
    `,
    )
  }
  return material
}

function paperSlip() {
  const paper = new Model()
  // The origin of each slip sits on the rope, so even the long strips stay tied down.
  paper.rod(vermilion, [0, 0, 0], [0, -0.094, 0], 0.006)
  paper.box(0xfff3d4, [0, -0.25, 0], [0.122, 0.342, 0.008])
  paper.box(oak, [0, -0.082, 0], [0.136, 0.016, 0.022])
  paper.lump(brass, [0, -0.083, 0.009], [0.01, 0.01, 0.007])
  const uv: number[] = []
  for (let j = 0; j < paper.positions.length; j += 3) {
    const x = paper.positions[j],
      y = paper.positions[j + 1],
      z = paper.positions[j + 2]
    // Both faces of the slip carry upright lettering. The knot samples blank paper.
    if (Math.abs(Math.abs(z) - 0.004) < 0.00001 && Math.abs(Math.abs(x) - 0.061) < 0.00001)
      uv.push(0.5 + (Math.sign(z) * x) / 0.123, (y + 0.421) / 0.342)
    else uv.push(0.038, 0.94)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(paper.positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(paper.colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}

export function buildWindNotes(scene: T.Scene, m: GardenModel, glow: Model, colliders: ColliderSet) {
  const rnd = random(329)
  const knot = (row: number, u: number): Point => [u, 2.02 - row * 0.62 - 0.085 * (1 - u * u), 0.025]
  // The rack spans a steep slope. Each foot rests on its own stone footing.
  m.at([x, y, z], yaw, () => {
    for (const side of [-1, 1]) {
      const u = side * 1.05
      const foot = ground(x + u * Math.cos(yaw), z - u * Math.sin(yaw)) - y
      m.tube(stone, [u, foot + 0.04, 0], 0.18, 0.24, 0.42, 10)
      m.box(cedar, [u, (foot + 2.36) * 0.5, 0], [0.135, 2.36 - foot, 0.135])
      m.box(darkWood, [u, foot + 0.27, 0], [0.158, 0.065, 0.158])
      m.rod(darkWood, [u, 1.92, 0], [u * 0.66, 2.25, 0], 0.047)
      m.box(darkWood, [0, 2.45, side * 0.21], [2.88, 0.08, 0.51], [side * 0.52, 0, 0])
      for (let i = -8; i <= 8; i++) {
        m.rod(0x536168, [i * 0.17, 2.625, 0], [i * 0.17, 2.37, side * 0.45], 0.024, 0.031)
      }
    }
    m.box(cedar, [0, 2.245, 0], [2.69, 0.15, 0.22])
    m.rod(0x3d4d55, [-1.48, 2.62, 0], [1.48, 2.62, 0], 0.06)
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 10; i++) m.rod(0xb18e61, knot(row, -1 + i * 0.2), knot(row, -0.8 + i * 0.2), 0.013)
    }
    m.rod(darkWood, [-1.31, 2.26, 0], [-1.31, 1.97, 0], 0.013)
    for (const h of [1.97, 1.51]) m.tube(darkWood, [-1.31, h, 0], 0.126, 0.126, 0.055, 16)
    m.rod(vermilion, [-1.31, 1.5, 0], [-1.31, 1.32, 0], 0.024, 0.044)
  })
  colliders.box(x, z, 1.14, 0.14, yaw)
  const lamp: Point = [x - 1.31 * Math.cos(yaw), y + 1.74, z + 1.31 * Math.sin(yaw)]
  glow.lump(0xffb24c, lamp, [0.18, 0.245, 0.18], undefined, 2, 0.13)

  const slips = Array.from({ length: 18 }, (_, i) => ({
    pos: knot(Math.floor(i / 9), ((i % 9) - 4) * 0.205 + (rnd() - 0.5) * 0.052),
    phase: rnd() * Math.PI * 2,
    length: 0.78 + rnd() * 0.36,
  }))
  const mesh = new T.InstancedMesh(paperSlip(), paperInk(), slips.length)
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  mesh.receiveShadow = true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const tint = [0xfffaf0, 0xffbc92, 0xffe5b4, 0xc8e4dc, 0xf9cfba]
  for (let i = 0; i < slips.length; i++) mesh.setColorAt(i, new T.Color(tint[(i * 3) % tint.length]))
  scene.add(mesh)
  const dummy = new T.Object3D()
  let page = 0
  let flutter = 0
  return {
    lamp,
    read() {
      flutter = 0.56
      return notes[page++ % notes.length]
    },
    update(dt: number, time: number) {
      flutter *= Math.exp(-dt * 0.86)
      for (let i = 0; i < slips.length; i++) {
        const { pos, phase, length } = slips[i]
        const gust = Math.sin(time * 1.34 - pos[0] * 1.8)
        dummy.position.set(...pos)
        dummy.scale.y = length
        dummy.rotation.set(
          (0.19 + flutter) * gust + 0.126 * Math.sin(time * 3.6 + phase),
          0.25 * Math.cos(time * 2.1 + phase),
          0.064 * gust,
        )
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
