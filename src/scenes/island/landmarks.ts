import { ContactShadows } from '../../core/shade'
import { courses, limestone } from '../../core/masonry'
import * as T from 'three'
import { Batch, random, type XYZ } from '../../core/shapes'
import { ground, pathX, towerSteps } from './terrain'
import { CraftModel } from '../../core/surface'

export type Obstacle = [x: number, z: number, radius: number]
const wood = 0x835033,
  pine = 0x573a30,
  honey = 0xc0864f,
  iron = 0x323f44
const red = 0xca462b,
  trim = 0x643533,
  cream = 0xfff0c9
const tau = Math.PI * 2

export function* makeLandmarks(scene: T.Scene, blocks: Obstacle[]) {
  const plank = [0xb17849, 0xc49361, 0xa57149, 0xb18058, 0xc4905e, 0xb68551]
  const b = new CraftModel({
    woods: new Set([...plank, wood, pine, honey, 0xac7645]),
    plasters: new Set([red, cream]),
    stones: new Set([...limestone, 0x726961, 0xac8c74, 0xab8c72]),
  })
  const glazing = new Batch(true),
    lamp = new Batch(true),
    rnd = random(24)
  const lights: T.PointLight[] = []
  const litMat = new T.MeshBasicMaterial({ color: 0xffedab, vertexColors: true })
  const lampGlass = new T.MeshPhongMaterial({
    color: 0xffedbd,
    emissive: 0xffb453,
    specular: 0xfffbea,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  })
  const towerX = 10,
    towerZ = -39
  blocks.push([towerX, towerZ, 3.02])

  function lantern(x: number, y: number, z: number) {
    b.lathe(
      iron,
      [x, y, z],
      [
        [0.131, -0.141],
        [0.173, -0.124],
        [0.209, -0.056],
        [0.26, -0.016],
        [0.26, 0.01],
        [0.177, 0.024],
      ],
    )
    b.tube(0xe5aa55, [x, y - 0.027, z], 0.258, 0.245, 0.014, 24)
    glazing.tube(0xffefb8, [x, y + 0.27, z], 0.238, 0.18, 0.54, 6)
    b.tube(0x926244, [x, y + 0.073, z], 0.064, 0.097, 0.119, 16)
    lamp.tube(0xffedaf, [x, y + 0.278, z], 0.078, 0.096, 0.295, 18)
    lamp.lump(0xffefc8, [x, y + 0.419, z], [0.078, 0.069, 0.078], undefined, 2, 0.06)
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin((i * tau) / 6),
        dz = Math.cos((i * tau) / 6)
      const a = (i * tau) / 6
      b.at([x, y, z], a, () => {
        b.rod(0xe5aa55, [0, 0.072, 0.193], [0, 0.074, 0.224], 0.019)
        b.rod(0xe5aa55, [0, 0.455, 0.227], [0, 0.458, 0.269], 0.017)
        b.curve(
          0x8c6845,
          [
            [0, 0.519, 0.249],
            [0, 0.571, 0.334],
            [0, 0.611, 0.246],
            [0, 0.693, 0.153],
            [0, 0.761, 0.071],
          ],
          0.009,
          12,
        )
        b.curve(
          iron,
          [
            [0, 0.142, 0.204],
            [0.031, 0.092, 0.184],
            [0.084, 0.075, 0.156],
            [0.142, 0.092, 0.122],
            [0.177, 0.142, 0.101],
          ],
          0.007,
          12,
        )
      })
      b.rod(iron, [x + dx * 0.19, y, z + dz * 0.19], [x + dx * 0.245, y + 0.55, z + dz * 0.245], 0.021)
    }
    b.lathe(
      iron,
      [x, y, z],
      [
        [0, 0.528],
        [0.344, 0.528],
        [0.374, 0.546],
        [0.366, 0.575],
        [0.262, 0.6],
        [0.181, 0.658],
        [0.099, 0.744],
        [0.055, 0.751],
      ],
      24,
    )
    b.tube(0xe5aa55, [x, y + 0.563, z], 0.375, 0.375, 0.012, 24)
    b.lathe(
      0xe5aa55,
      [x, y, z],
      [
        [0.067, 0.74],
        [0.075, 0.759],
        [0.045, 0.781],
        [0.061, 0.814],
        [0.042, 0.858],
        [0.007, 0.889],
      ],
      18,
    )
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        dx = Math.sin(a),
        dz = Math.cos(a)
      b.rod(
        0x76523a,
        [x + 0.236 * dx, y + 0.465, z + 0.236 * dz],
        [x + 0.236 * Math.sin(a + tau / 6), y + 0.465, z + 0.236 * Math.cos(a + tau / 6)],
        0.012,
      )
    }
  }
  const shade = new ContactShadows()
  function post(x: number, y: number, z: number) {
    b.tube(wood, [x, y + 1.35, z], 0.083, 0.147, 2.8)
    b.tube(iron, [x, y + 0.3, z], 0.159, 0.18, 0.63)
    b.tube(iron, [x, y + 2.65, z], 0.158, 0.125, 0.23)
    b.tube(honey, [x, y + 2.57, z], 0.145, 0.15, 0.052)
    lantern(x, y + 2.78, z)
    blocks.push([x, z, 0.48])
  }
  for (let i = 0; i < 74; i++) {
    const z = 29 + ((i + 0.5) * 31) / 74
    b.box(plank[Math.floor(rnd() * 6)], [-39, 3.09, z], [4.94 + rnd() * 0.11, 0.22, 0.403])
    for (const x of [-41, -37]) b.tube(0x5a4841, [x, 3.204, z], 0.033, 0.035, 0.009, 6)
  }
  for (const x of [-41.23, -36.77]) {
    b.box(pine, [x, 2.8, 44.5], [0.32, 0.44, 31])
    for (let i = 0; i <= 10; i++) {
      yield
      const z = 29 + i * 3.07
      b.tube(wood, [x, 1.64, z], 0.15, 0.24, 5.3)
      shade.foot([x, 3.2, z], 0.213, 0.213, 0.184, 0.56, 0, true)
      b.lathe(
        pine,
        [x, 4.2, z],
        [
          [0.17, 0],
          [0.184, 0.02],
          [0.184, 0.08],
          [0.17, 0.112],
          [0, 0.116],
        ],
        18,
      )
      b.tube(0xb57845, [x, 4.316, z], 0.145, 0.149, 0.01, 18)
      b.lathe(
        iron,
        [x, 3.19, z],
        [
          [0.212, 0],
          [0.213, 0.058],
          [0.189, 0.08],
          [0.186, 0.18],
          [0.174, 0.185],
        ],
        16,
      )
      const wrap = Array.from({ length: 35 }, (_, k): XYZ => {
        const a = k * 0.61
        return [x + 0.168 * Math.cos(a), 3.83 + k * 0.0054, z + 0.168 * Math.sin(a)]
      })
      b.curve(0xdcba84, wrap, 0.028, 48)
      for (const h of [3.655, 4.118]) {
        b.tube(iron, [x, h, z], 0.178, 0.18, 0.046, 20)
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3
          b.rod(
            0xe5aa55,
            [x + 0.17 * Math.sin(a), h, z + 0.17 * Math.cos(a)],
            [x + 0.19 * Math.sin(a), h, z + 0.19 * Math.cos(a)],
            0.012,
          )
        }
      }
      if (i > 0 && !(x < -39 && i === 7)) {
        const cable = Array.from({ length: 7 }, (_, k): XYZ => [
          x,
          3.952 - 0.27 * Math.sin((Math.PI * k) / 6),
          z - (3.07 * k) / 6,
        ])
        b.curve(0xd9ae70, cable, 0.037, 14)
      }
      if ((i + (x < -39 ? 0 : 2)) % 4 === 0) post(x, 3.2, z)
    }
  }
  yield
  for (const x of [-38, -40]) b.box(wood, [x, 3.68, 59.84], [2.15, 0.12, 0.16])
  for (let i = 0; i < 16; i++) {
    const z = -36.5 + ((i + 0.5) * 5) / 16
    b.box(plank[Math.floor(rnd() * 6)], [6.5, 24.416, z], [10, 0.214, 0.298])
  }
  for (let i = 1; i < 6; i++) {
    const x = 1.6 + i * 1.97
    shade.foot([x, 24.523, -31.61], 0.125, 0.125, 0.14, 0.54, 0, true)
    b.tube(wood, [x, 24.62, -31.61], 0.11, 0.14, 1.67)
    b.tube(iron, [x, 25.43, -31.61], 0.136, 0.134, 0.095)
    blocks.push([x, -31.61, 0.4])
    if (i < 5) {
      for (const y of [25.3, 24.93]) b.box(honey, [x + 1, y, -31.61], [2, 0.11, 0.09])
      for (let j = 1; j < 4; j++) blocks.push([x + j * 0.49, -31.61, 0.36])
    }
  }
  for (const x of [1.62, 11.38]) {
    const west = x < 3
    for (const z of [-33.98, -36.37]) {
      shade.foot([x, 24.523, z], 0.124, 0.124, 0.126, 0.54, 0, true)
      b.tube(wood, [x, 24.62, z], 0.115, 0.13, 1.67)
      blocks.push([x, z, 0.39])
    }
    for (const y of [25.3, 24.93]) b.box(wood, [x, y, west ? -35.17 : -34], [0.11, 0.12, west ? 2.4 : 4.9])
    for (let j = west ? 4 : 0; j < 9; j++) blocks.push([x, -31.64 - j * 0.57, 0.39])
  }

  const cx = towerX,
    cz = towerZ,
    cy = 24.5
  shade.foot([cx, cy, cz], 3.095, 3.095, 0.68, 0.54, 0, true, ground)
  const band = (bottom: number, top: number, r1: number, r2: number, c: number, n = 48) => {
    b.tube(c, [cx, cy + (top + bottom) * 0.5, cz], r2, r1, top - bottom, n)
  }
  band(-0.35, 0.28, 3.1, 3.05, 0x726961)
  band(0.28, 0.72, 2.96, 2.82, 0xab8c72)
  b.at([cx, cy, cz], 0, () => {
    courses(b, 1, -0.35, 0.28, 3.1, 3.05, 2)
    courses(b, 1, 0.28, 0.72, 2.96, 2.82, 1)
  })
  band(0.72, 1.04, 2.85, 2.83, trim)
  band(1.04, 4.93, 2.71, 2.36, cream)
  band(4.93, 7.38, 2.36, 2.14, red)
  band(0.14, 0.215, 3.113, 3.114, 0x8d7564)
  band(0.76, 0.835, 2.938, 2.888, 0xb49278)
  band(1.035, 1.124, 2.84, 2.786, 0xfcdfa7)
  band(4.862, 4.933, 2.389, 2.386, 0xd78859)
  band(7.38, 7.451, 2.164, 2.157, 0xd78859)
  band(10.47, 10.58, 1.92, 1.925, 0xeac695)
  band(7.38, 10.8, 2.14, 1.84, cream)
  band(10.79, 11.33, 1.9, 2.58, 0xf7d6a0)
  band(11.33, 11.58, 2.68, 2.68, red)
  band(11.58, 11.72, 2.69, 2.69, trim)
  band(11.72, 12.36, 1.74, 1.74, red, 12)
  band(12.36, 12.5, 1.84, 1.84, iron, 12)
  band(12.5, 14.16, 0.81, 0.81, 0xa2cbc9, 24)
  band(14.16, 14.38, 1.99, 1.99, trim, 12)
  band(14.38, 14.55, 2.02, 1.98, red, 12)
  band(14.55, 15.72, 1.98, 0.44, red, 12)
  band(15.72, 15.92, 0.44, 0.32, trim, 12)
  band(15.91, 17.15, 0.092, 0.056, iron, 8)
  b.lump(0xefaa5a, [cx, cy + 17.14, cz], [0.12, 0.12, 0.12], undefined, 1)
  const glass = new T.MeshPhongMaterial({
    color: 0x80b6ba,
    emissive: 0xffbf51,
    specular: 0xbcdde2,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  const lanternRoom = new T.Mesh(new T.CylinderGeometry(1.555, 1.555, 1.68, 12), glass)
  lanternRoom.position.set(cx, cy + 13.32, cz)
  scene.add(lanternRoom)
  const radial = (a: number, r: number, h: number): XYZ => [cx + Math.sin(a) * r, cy + h, cz + Math.cos(a) * r]
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    b.rod(iron, radial(a, 2.54, 11.72), radial(a, 2.54, 12.65), 0.038)
    for (const h of [12.1, 12.65]) b.rod(iron, radial(a, 2.54, h), radial(a + tau / 24, 2.54, h), 0.04)
    if (i % 2 === 0) {
      b.rod(iron, radial(a, 1.58, 12.48), radial(a, 1.58, 14.2), 0.079)
      const next = a + tau / 12
      for (const h of [12.79, 13.63, 13.94]) b.rod(iron, radial(a, 1.555, h), radial(next, 1.555, h), 0.027)
      b.rod(0xedd7ae, radial(a, 1.48, 12.66), radial(next, 1.48, 13.64), 0.017)
      b.rod(0xa03424, radial(a, 1.96, 14.55), radial(a, 0.43, 15.74), 0.041)
      b.rod(0x8d533d, radial(a, 1.79, 10.29), radial(a, 2.5, 11.43), 0.106)
    }
  }
  yield
  for (const a of [-0.98, 0.48, 2.09, 3.65]) {
    for (const y of [3.28, 8.97]) {
      const r = 2.82 - 0.09 * y
      b.box(0xc39970, radial(a, r, y), [0.71, 1.32, 0.13], [0, a, 0])
      b.box(iron, radial(a, r + 0.072, y), [0.52, 1.13, 0.14], [0, a, 0])
      b.box(cream, radial(a, r + 0.15, y - 0.65), [0.89, 0.14, 0.34], [0, a, 0])
      b.at(radial(a, r + 0.158, y), a, () => {
        b.box(0x416471, [0, 0, 0], [0.475, 1.076, 0.04])
        for (const s of [-1, 1]) {
          b.box(0xf8e3b3, [s * 0.298, 0, 0.026], [0.082, 1.19, 0.125])
          b.box(0xffefc5, [0, s * 0.557, 0.044], [0.66, 0.066, 0.109])
          b.box(0x98c3c3, [s * 0.116, 0.274, 0.028], [0.195, 0.465, 0.019])
          b.box(0x689194, [s * 0.116, -0.225, 0.028], [0.195, 0.42, 0.019])
        }
        b.box(0xf7da9e, [0, 0.05, 0.053], [0.54, 0.045, 0.047])
        b.box(0xf7da9e, [0, 0, 0.05], [0.042, 1.13, 0.04])
        for (let i = -3; i <= 3; i++) {
          const a = i * 0.391
          b.box(
            i % 2 ? 0xe1b788 : 0xffe6b2,
            [0.424 * Math.sin(a), 0.643 + 0.265 * Math.cos(a), -0.127],
            [0.151, 0.166, 0.354],
            [0, 0, -a * 0.72],
          )
        }
        b.box(0x396066, [0, 0.709, -0.036], [0.417, 0.155, 0.083])
        b.box(0xf0c281, [0, 0.657, 0.014], [0.823, 0.118, 0.186])
      })
    }
  }
  for (const { x, z, top, width, depth } of towerSteps) {
    shade.foot([x, 24.523, z], width * 0.5, depth * 0.5, 0.158, 0.53)
    const bottom = cy - 0.04
    b.box(0xac8c74, [x, (bottom + top) / 2, z], [width, top - bottom, depth])
    b.box(0xd7b08d, [x, top - 0.022, z + depth / 2], [width + 0.012, 0.044, 0.028])
  }
  b.box(trim, [cx, cy + 1.92, cz + 2.67], [1.75, 2.55, 0.31])
  b.box(0x3a6b68, [cx, cy + 1.91, cz + 2.86], [1.43, 2.25, 0.102])
  b.box(red, [cx, cy + 3.28, cz + 2.83], [2.2, 0.2, 0.92], [0.16, 0, 0])
  b.at([cx, cy, cz + 2.92], 0, () => {
    for (let i = 0; i < 8; i++)
      b.box(i % 2 ? 0x336766 : 0x3d706f, [(i - 3.5) * 0.174, 1.921, 0], [0.165, 2.157, 0.024])
    for (const s of [-1, 1]) {
      b.box(0xb55339, [s * 0.798, 1.899, -0.046], [0.161, 2.42, 0.208])
      b.box(cream, [s * 0.848, 1.91, 0.042], [0.049, 2.405, 0.062])
      b.box(0x234e52, [0, 1.9 + s * 0.881, 0.035], [1.399, 0.125, 0.044])
      b.rod(trim, [s * 0.815, 2.83, -0.08], [s * 0.815, 3.188, 0.277], 0.052)
      b.box(iron, [-0.571, 1.9 + s * 0.878, 0.062], [0.323, 0.06, 0.036])
    }
    for (const x of [-0.671, 0.671]) {
      for (const y of [1.01, 2.78]) {
        b.tube(iron, [x, y, 0.092], 0.053, 0.053, 0.219, 16)
        b.tube(0xe5aa55, [x, y, 0.092], 0.057, 0.057, 0.04, 16)
      }
    }
    for (let j = 0; j < 5; j++) b.box(0xd99258, [(j - 2) * 0.286, 3.196, 0.316], [0.249, 0.096, 0.098])
    b.rod(0xe5aa55, [0, 2.308, 0], [0, 2.308, 0.074], 0.301, 0.286, 32)
    b.rod(0x254755, [0, 2.308, 0.073], [0, 2.308, 0.086], 0.226, 0.226, 32)
    b.rod(0x7da6a7, [0, 2.308, 0.085], [0, 2.308, 0.089], 0.203, 0.203, 32)
    b.rod(0xbdded6, [-0.128, 2.343, 0.09], [-0.011, 2.462, 0.09], 0.013)
    for (let k = 0; k < 8; k++) {
      const a = (tau * k) / 8,
        x = Math.cos(a) * 0.257,
        y = 2.308 + Math.sin(a) * 0.257
      b.rod(0x825136, [x, y, 0.07], [x, y, 0.083], 0.013)
    }
    b.box(iron, [0.55, 1.739, 0.044], [0.136, 0.27, 0.077])
    b.lump(0xe5aa55, [0.55, 1.768, 0.121], [0.072, 0.071, 0.081], undefined, 2)
  })
  yield
  const flag = new T.PlaneGeometry(2.48, 0.78, 19, 3)
  flag.translate(1.24, 0, 0)
  const flagRest = flag.attributes.position.clone()
  const fabric = new T.Mesh(flag, new T.MeshLambertMaterial({ color: 0xe7542b, side: T.DoubleSide }))
  fabric.position.set(cx, cy + 16.61, cz)
  scene.add(fabric)
  function fence(points: [number, number][]) {
    let prev: XYZ | undefined
    for (const [x, z] of points) {
      const y = ground(x, z),
        h = y + 1 + rnd() * 0.15
      b.box(wood, [x, y + 0.39, z], [0.18, 1.5, 0.19], [0.03, rnd() * 0.22, 0.07 - rnd() * 0.14])
      shade.foot([x, y, z], 0.092, 0.095, 0.192, 0.53, 0, false, ground)
      blocks.push([x, z, 0.39])
      if (prev) {
        const [u, v, w] = prev
        for (const dy of [0.08, 0.49]) b.rod(0xac7645, [u, v - dy, w], [x, h - dy, z], 0.072, 0.074, 5)
        for (let i = 1; i < 5; i++) blocks.push([u + ((x - u) * i) / 5, w + ((z - w) * i) / 5, 0.34])
      }
      prev = [x, h, z]
    }
  }
  fence([
    [-40, 26],
    [-38.6, 24],
    [-37.5, 22],
    [-36.1, 20],
    [-34.3, 18.5],
    [-32, 17.1],
  ])
  fence([
    [-13.2, -12],
    [-11.7, -14],
    [-10.1, -16],
    [-8.5, -18],
    [-6.5, -19.7],
    [-4.6, -21.2],
    [-3.5, -23],
  ])
  fence([
    [-0.65, -27.5],
    [-0.55, -30],
    [-0.65, -32.3],
    [-0.9, -34.6],
    [0, -37],
    [1.25, -39.5],
    [2.95, -42],
    [4.1, -43.5],
    [5.65, -45.6],
  ])
  for (const z of [24, 15, -7, -18, -27]) {
    yield
    const x = pathX(z) + 2.84
    post(x, ground(x, z), z)
  }
  for (const [x, y, z] of [
    [-41.23, 6.25, 29 + 4 * 3.07],
    [-36.77, 6.25, 29 + 6 * 3.07],
    [10, 37.6, -39],
  ]) {
    const l = new T.PointLight(0xffac4b, 0, 11, 1.6)
    l.position.set(x, y, z)
    lights.push(l)
    scene.add(l)
  }
  yield
  shade.mount(scene, 'landmark-shadows')
  b.mount(scene)
  lamp.build(scene, false, litMat)
  glazing.build(scene, false, lampGlass)
  return (time: number, night: number) => {
    glass.emissiveIntensity = 0.14 + night * (1.6 + 0.6 * Math.sin(time * 1.7))
    lampGlass.emissiveIntensity = 0.12 + night * 0.72
    litMat.color.setRGB(1.0, 0.94 - night * 0.17, 0.72 - night * 0.26)
    for (const light of lights) light.intensity = night * 13
    const pos = flag.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      pos.setZ(i, x * 0.125 * Math.sin(x * 3 - time * 3))
      pos.setY(i, flagRest.getY(i) * (1 - x * 0.16) + 0.096 * x * Math.sin(x * 2 - time * 2.5))
    }
    pos.needsUpdate = true
    flag.computeVertexNormals()
  }
}
