import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { pine, brass, type Point } from '../../core/model'
import { printedSheet } from '../../core/printedSheet'
import { CraftModel } from '../../core/surface'
import { ContactShadows } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { pinwheelWalk } from '../walks'
import { ground } from './terrain'

export const pinwheelPoint: Point = [32.63, ground(32.63, 10.75) + 1.67, 10.75]

// Coordinates on one of the four triangles cut from a square. The horizontal
// axis follows the free diagonal, the vertical one runs to the corner we pin.
const inks = [
  ['#da4933', '#e59925', '#14898b', '#245477'],
  ['#b62d34', '#f08642', '#b62d34', '#f08642'],
  ['#177779', '#53ac9e', '#234a72', '#53ac9e'],
  ['#ce4c47', '#965572', '#ce4c47', '#965572'],
]

function printBlade(c: CanvasRenderingContext2D, ink: string) {
  c.fillStyle = ink
  c.fillRect(0, 0, 256, 256)
  // A narrow gilt border and rows of little plum blossoms on dyed paper.
  const rice = '#fff1c8'
  c.fillStyle = rice
  c.fillRect(0, 133, 256, 123)
  for (let row = 0; row < 9; row++) {
    const y = row * 30 + 14
    c.fillStyle = y > 133 ? ink : rice
    c.globalAlpha = y > 133 ? 0.64 : 0.84
    for (let x = 13 + (row % 2) * 17; x < 256 - y - 12; x += 34) {
      if ((row + Math.floor(x / 34)) % 3 === 0) {
        c.beginPath()
        c.arc(x, y, 1.9, 0, Math.PI * 2)
        c.fill()
        continue
      }
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4 + row
        c.beginPath()
        c.ellipse(x + 4 * Math.cos(a), y + 4 * Math.sin(a), 3.2, 1.9, a, 0, Math.PI * 2)
        c.fill()
      }
    }
  }
  c.globalAlpha = 1
  for (const [inset, width] of [
    [3, 3.2],
    [9, 1.25],
  ]) {
    c.strokeStyle = inset === 3 ? '#ffdb88' : rice
    c.lineWidth = width
    c.beginPath()
    c.moveTo(inset, 256)
    c.lineTo(inset, inset)
    c.lineTo(256 - 2 * inset, inset)
    c.lineTo(0, 256 - inset)
    c.stroke()
  }
}

function paperRotor(count: number) {
  const positions: number[] = [],
    colours: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const map = printedSheet(1024, 1024, (c) => {
    inks.forEach((row, j) =>
      row.forEach((ink, i) => {
        c.save()
        c.translate(256 * i, 256 * j)
        printBlade(c, ink)
        c.restore()
      }),
    )
  })
  // Bend a strip through a half turn, keeping the two straight sections tangent
  // to the roll. The tips meet the spindle, leaving real openings at the sides.
  const rows = 40,
    cols = 8,
    radius = 0.4 / Math.PI
  for (let blade = 0; blade < 4; blade++) {
    const a = (blade * Math.PI) / 2,
      cos = Math.cos(a),
      sin = Math.sin(a)
    for (let j = 0; j <= rows; j++) {
      const s = j / rows
      const bend = Math.PI * T.MathUtils.clamp((s - 0.3) / 0.4, 0, 1)
      const span = Math.min(s, 0.3, 1 - s) + radius * Math.sin(bend)
      const rise = radius * (1 - Math.cos(bend)) - 0.101 * Math.max(0, (s - 0.7) / 0.3) ** 2
      for (let k = 0; k <= cols; k++) {
        const h = ((1 - s) * k) / cols
        const light = 0.56 + 0.44 * smooth(0, 0.51, h + s) + 0.08 * Math.sin(bend)
        const p = positions.length / 3,
          q = p + cols + 1
        positions.push(h * cos + span * sin, h * sin - span * cos, rise + 0.049 * h * h)
        colours.push(light, light, light)
        uv.push((blade + 0.005 + 0.99 * h) / 4, 1 - (0.005 + 0.99 * s) / 4)
        if (j < rows && k < cols) {
          indices.push(p, q, p + 1)
          if (j < rows - 1) indices.push(p + 1, q, q + 1)
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  const rowsByWheel = Float32Array.from({ length: count }, (_, i) => (i % inks.length) / inks.length)
  geometry.setAttribute('paperRow', new T.InstancedBufferAttribute(rowsByWheel, 1))
  const material = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide })
  // Each instance selects a different row without another draw call.
  if (map)
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float paperRow;\n' +
        shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.y -= paperRow;')
    }
  const rotors = new T.InstancedMesh(geometry, material, count)
  rotors.name = 'paper-pinwheels'
  rotors.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rotors.castShadow = false
  rotors.receiveShadow = true
  return rotors
}

function spindle(m: CraftModel, r: number) {
  const cap = 0xab632d
  m.rod(brass, [0, 0, -0.15], [0, 0, r * 0.18], 0.017)
  m.rod(cap, [0, 0, -0.045], [0, 0, -0.004], 0.09 * r, 0.073 * r, 16)
  m.rod(cap, [0, 0, r * 0.146], [0, 0, r * 0.19], 0.098 * r, 0.099 * r, 24)
  m.rod(0xffcc65, [0, 0, r * 0.19], [0, 0, r * 0.207], 0.093 * r, 0.085 * r, 24)
  m.rod(0x963d24, [0, 0, r * 0.207], [0, 0, r * 0.213], 0.069 * r, 0.062 * r, 20)
  m.lump(brass, [0, 0, r * 0.213], [0.046 * r, 0.046 * r, 0.043 * r], undefined, 2, 0.04)
}

export function buildPinwheels(scene: T.Scene, colliders: ColliderSet, actions: InteractionList) {
  const m = new CraftModel({ woods: new Set([pine]) }),
    shade = new ContactShadows(),
    rnd = random(1025)
  const wheels: { point: T.Vector3; yaw: number; r: number; phase: number; delay: number; speed: number }[] = []
  let gust = Infinity
  function plant([x, y, z]: Point, r: number, yaw: number) {
    const point = new T.Vector3(x, y, z)
    const px = x - 0.145 * Math.sin(yaw),
      pz = z - 0.145 * Math.cos(yaw)
    if (colliders.hits(px, pz)) return
    const base: Point = [px, ground(px, pz), pz]
    const w = 0.012 + 0.028 * r
    m.rod(pine, base, [px, y + 0.057, pz], w * 1.18, w, 12)
    m.at([x, y, z], yaw, () => spindle(m, r))
    m.tube(0x175a5b, [px, y - 0.083, pz], w * 1.08, w * 1.11, 0.265)
    m.tube(brass, [px, y + 0.05, pz], w * 1.17, w * 1.17, 0.018)
    for (let j = 0; j < 5; j++) {
      m.tube(j === 1 ? 0xda4933 : 0xeeb76b, [px, y - 0.168 - 0.012 * j, pz], w * 1.24, w * 1.26, 0.011, 12)
    }
    for (let h = base[1] + 0.33; h < y - 0.29; h += 0.45) {
      m.tube(0xbe783a, [px, h, pz], w * 1.21, w * 1.26, 0.018, 12)
    }
    shade.add(base, 0.19, 0.19, 0.42, 0, true, ground)
    colliders.circle(px, pz, Math.max(0.27 + w, r))
    wheels.push({ point, yaw, r, phase: rnd() * 6.28, delay: 0, speed: 0.3 })
    actions.add({
      point,
      range: r > 0.5 ? 3.24 : 2.1,
      radius: r * 0.76,
      label: () => '吹动纸风车',
      use: () => {
        gust = 0
        for (const wheel of wheels) wheel.delay = point.distanceTo(wheel.point) / 7
        return { kind: 'toast', stamp: 'pinwheel', text: '风从一朵花跑到另一朵花', sound: { kind: 'rustle' } }
      },
    })
  }
  plant(pinwheelPoint, 0.663, -Math.PI / 2)
  for (const [d, offset] of [
    [3.2, 1.36],
    [6.9, -1.42],
    [11, 1.47],
    [16.4, -1.35],
    [20, 1.49],
    [25, -1.3],
    [28.2, 1.37],
    [31, -1.64],
  ]) {
    const { x, z, yaw } = pinwheelWalk.at(d, offset)
    plant([x, ground(x, z) + 1.05 + rnd() * 0.35, z], 0.305 + rnd() * 0.095, yaw + Math.PI + (rnd() - 0.5) * 0.74)
  }
  for (const [x, z] of [
    [31.5, 8.9],
    [32.5, 7.8],
    [33.8, 9.3],
    [34.9, 7.2],
    [35.4, 10.2],
    [34.3, 11.8],
    [33.1, 12.6],
    [35.3, 13.78],
    [32.3, 14],
    [31.3, 12.9],
    [29.6, 13.97],
    [37.3, 10.6],
    [37.1, 8.5],
    [36.6, 12.45],
  ]) {
    plant([x, ground(x, z) + 1 + rnd() * 0.57, z], 0.26 + rnd() * 0.167, -Math.PI / 2 + (rnd() - 0.5) * 1.28)
  }
  const rotors = paperRotor(wheels.length),
    pose = new T.Object3D()
  scene.add(rotors)
  m.mount(scene)
  shade.mount(scene, 'pinwheel-shadows')
  function update(dt: number, clock: number) {
    gust += dt
    wheels.forEach((wheel, i) => {
      const age = gust - wheel.delay
      const local = smooth(0, 0.46, age) * (1 - smooth(0.55, 4.1, age))
      const breeze = 0.42 + 0.24 * Math.sin(clock * 1.4 + wheel.point.x * 0.72 + wheel.point.z * 0.23)
      const target = (breeze + 4.9 * local) * (1 - wheel.r * 0.53)
      wheel.speed = T.MathUtils.damp(wheel.speed, target, target > wheel.speed ? 5 : 1.9, dt)
      wheel.phase += dt * wheel.speed
      pose.position.copy(wheel.point)
      pose.rotation.set(0, wheel.yaw, -wheel.phase, 'YXZ')
      pose.scale.setScalar(wheel.r)
      pose.updateMatrix()
      rotors.setMatrixAt(i, pose.matrix)
    })
    rotors.instanceMatrix.needsUpdate = true
  }
  update(0, 0)
  rotors.computeBoundingSphere()
  return update
}
