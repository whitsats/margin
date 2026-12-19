import * as T from 'three'
import { Batch, random, type XYZ } from '../../core/shapes'
import { ground, pathX } from './terrain'

export type Obstacle = [x: number, z: number, radius: number]
const wood = 0x835033,
  pine = 0x573a30,
  honey = 0xc0864f,
  iron = 0x323f44
const red = 0xca462b,
  trim = 0x643533,
  cream = 0xfff0c9
const tau = Math.PI * 2

export function makeLandmarks(scene: T.Scene, blocks: Obstacle[]) {
  const b = new Batch(),
    lamp = new Batch(),
    rnd = random(24)
  const plank = [0xb17849, 0xc49361, 0xa57149, 0xb18058, 0xc4905e, 0xb68551]
  const lights: T.PointLight[] = []
  const litMat = new T.MeshBasicMaterial({ color: 0xffedab, vertexColors: true })
  const towerX = 10,
    towerZ = -39
  blocks.push([towerX, towerZ, 3.02])

  function lantern(x: number, y: number, z: number) {
    b.tube(iron, [x, y - 0.05, z], 0.26, 0.17, 0.15, 6)
    lamp.tube(0xffefb8, [x, y + 0.27, z], 0.24, 0.18, 0.54, 6)
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin((i * tau) / 6),
        dz = Math.cos((i * tau) / 6)
      b.rod(iron, [x + dx * 0.19, y, z + dz * 0.19], [x + dx * 0.245, y + 0.55, z + dz * 0.245], 0.021)
    }
    b.tube(iron, [x, y + 0.66, z], 0.05, 0.38, 0.26, 6)
    b.lump(0xc69751, [x, y + 0.81, z], [0.064, 0.095, 0.064])
  }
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
      const z = 29 + i * 3.07
      b.tube(wood, [x, 1.64, z], 0.15, 0.24, 5.3)
      b.tube(pine, [x, 4.25, z], 0.173, 0.173, 0.108)
      for (let k = 0; k < 3; k++) b.tube(0xdab274, [x, 4 - 0.052 * k, z], 0.175, 0.175, 0.044)
      if (i > 0)
        for (let j = 0; j < 6; j++) {
          const p = (k: number): XYZ => [x, 3.97 - 0.29 * Math.sin((Math.PI * k) / 6), z - (3.07 * k) / 6]
          b.rod(0xd9ae70, p(j), p(j + 1), 0.037)
        }
      if ((i + (x < -39 ? 0 : 2)) % 4 === 0) post(x, 3.2, z)
    }
  }
  for (const x of [-38, -40]) b.box(wood, [x, 3.68, 59.84], [2.15, 0.12, 0.16])
  for (let i = 0; i < 16; i++) {
    const z = -36.5 + ((i + 0.5) * 5) / 16
    b.box(plank[Math.floor(rnd() * 6)], [6.5, 24.416, z], [10, 0.214, 0.298])
  }
  for (let i = 1; i < 6; i++) {
    const x = 1.6 + i * 1.97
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
      b.tube(wood, [x, 24.62, z], 0.115, 0.13, 1.67)
      blocks.push([x, z, 0.39])
    }
    for (const y of [25.3, 24.93]) b.box(wood, [x, y, west ? -35.17 : -34], [0.11, 0.12, west ? 2.4 : 4.9])
    for (let j = west ? 4 : 0; j < 9; j++) blocks.push([x, -31.64 - j * 0.57, 0.39])
  }

  const cx = towerX,
    cz = towerZ,
    cy = 24.5
  const band = (bottom: number, top: number, r1: number, r2: number, c: number, n = 16) => {
    b.tube(c, [cx, cy + (top + bottom) * 0.5, cz], r2, r1, top - bottom, n)
  }
  band(-0.35, 0.28, 3.1, 3.05, 0x726961)
  band(0.28, 0.72, 2.96, 2.82, 0xab8c72)
  band(0.72, 1.04, 2.85, 2.83, trim)
  band(1.04, 4.93, 2.71, 2.36, cream)
  band(4.93, 7.38, 2.36, 2.14, red)
  band(7.38, 10.8, 2.14, 1.84, cream)
  band(10.79, 11.33, 1.9, 2.58, 0xf7d6a0)
  band(11.33, 11.58, 2.68, 2.68, red)
  band(11.58, 11.72, 2.69, 2.69, trim)
  band(11.72, 12.36, 1.74, 1.74, red, 12)
  band(12.36, 12.5, 1.84, 1.84, iron, 12)
  band(12.5, 14.16, 1.54, 1.54, 0x5e8f92, 12)
  band(14.16, 14.38, 1.99, 1.99, trim, 12)
  band(14.38, 14.55, 2.02, 1.98, red, 12)
  band(14.55, 15.72, 1.98, 0.44, red, 12)
  band(15.72, 15.92, 0.44, 0.32, trim, 12)
  band(15.91, 17.15, 0.092, 0.056, iron, 8)
  b.lump(0xefaa5a, [cx, cy + 17.14, cz], [0.12, 0.12, 0.12], undefined, 1)
  const glass = new T.MeshLambertMaterial({ color: 0x80b6ba, emissive: 0xffbf51 })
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
      b.rod(0xa03424, radial(a, 1.96, 14.55), radial(a, 0.43, 15.74), 0.041)
      b.rod(0x8d533d, radial(a, 1.79, 10.29), radial(a, 2.5, 11.43), 0.106)
    }
  }
  for (const a of [-0.98, 0.48, 2.09, 3.65]) {
    for (const y of [3.28, 8.97]) {
      const r = 2.82 - 0.09 * y
      b.box(0xc39970, radial(a, r, y), [0.71, 1.32, 0.13], [0, a, 0])
      b.box(iron, radial(a, r + 0.072, y), [0.52, 1.13, 0.14], [0, a, 0])
      b.box(cream, radial(a, r + 0.15, y - 0.65), [0.89, 0.14, 0.34], [0, a, 0])
      b.box(0x9e9e81, radial(a, r + 0.15, y + 0.05), [0.52, 0.07, 0.06], [0, a, 0])
    }
  }
  for (let i = 0; i < 4; i++)
    b.box(0xac8c74, [cx, cy + 0.1 + i * 0.17, cz + 4.08 - i * 0.34], [2.28 - i * 0.12, 0.22 + i * 0.34, 0.45])
  b.box(trim, [cx, cy + 1.92, cz + 2.67], [1.75, 2.55, 0.31])
  b.box(0x3a6b68, [cx, cy + 1.91, cz + 2.86], [1.43, 2.25, 0.102])
  b.box(red, [cx, cy + 3.28, cz + 2.83], [2.2, 0.2, 0.92], [0.16, 0, 0])
  b.lump(0xffbf58, [cx + 0.56, cy + 1.92, cz + 2.96], [0.09, 0.09, 0.09])
  const flag = new T.PlaneGeometry(2.48, 0.78, 9, 1)
  flag.translate(1.24, 0, 0)
  const fabric = new T.Mesh(flag, new T.MeshLambertMaterial({ color: 0xe7542b, side: T.DoubleSide }))
  fabric.position.set(cx, cy + 16.61, cz)
  scene.add(fabric)
  function fence(points: [number, number][]) {
    let prev: XYZ | undefined
    for (const [x, z] of points) {
      const y = ground(x, z),
        h = y + 1 + rnd() * 0.15
      b.box(wood, [x, y + 0.39, z], [0.18, 1.5, 0.19], [0.03, rnd() * 0.22, 0.07 - rnd() * 0.14])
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
    [-2.2, -27.5],
    [-2.1, -30],
    [-1.4, -32.3],
    [-0.9, -34.6],
    [0, -37],
    [0.3, -39.5],
    [0.8, -42],
    [1.6, -44],
    [2.8, -46],
  ])
  for (const z of [24, 15, -7, -18, -27]) {
    const x = pathX(z) + 2.84
    post(x, ground(x, z), z)
  }
  for (const [x, y, z] of [
    [-41, 5.82, 41],
    [-37, 5.82, 53],
    [10, 37.6, -39],
  ]) {
    const l = new T.PointLight(0xffac4b, 0, 11, 1.6)
    l.position.set(x, y, z)
    lights.push(l)
    scene.add(l)
  }
  b.build(scene)
  lamp.build(scene, false, litMat)
  return (time: number, night: number) => {
    glass.emissiveIntensity = 0.14 + night * (1.6 + 0.6 * Math.sin(time * 1.7))
    litMat.color.setRGB(1.0, 0.82 - night * 0.24, 0.49 - night * 0.29)
    for (const light of lights) light.intensity = night * 13
    const pos = flag.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      pos.setZ(i, x * 0.125 * Math.sin(x * 3 - time * 3))
      pos.setY(i, (i < 10 ? 0.39 : -0.39) * (1 - x * 0.16) + 0.096 * x * Math.sin(x * 2 - time * 2.5))
    }
    pos.needsUpdate = true
  }
}
