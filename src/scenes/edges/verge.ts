import * as T from 'three'
import { Model, bark, brass, iron, oak, type Point } from '../../core/model'
import { flower, leaf } from '../../core/props'
import { haloDots } from '../../core/halo'
import { random, smooth } from '../../core/shapes'
import type { Site, Tick } from './site'
import { outskirts, routes, type Place } from './routes'

const flowers: Record<Place, number[]> = {
  island: [0xffefe1, 0xe6ac48, 0x80a5ba],
  station: [0xb23719, 0xe36238, 0xbe4629],
  courtyard: [0xe88524, 0xefbd39, 0xb7381c],
  highland: [0xfff2c0, 0xda925d, 0x8468b8],
}

function sprig(m: Model, site: Site, x: number, z: number, rng: () => number, scale = 1) {
  const { place, ground } = site
  const winter = place === 'station'
  const root: Point = [x, ground(x, z) - 0.028, z]
  const h = scale * (0.28 + 0.38 * rng())
  const lean = (rng() - 0.5) * 0.22
  const top: Point = [x + lean, root[1] + h, z + 0.05]
  const tone = flowers[place][Math.floor(rng() * 3)]
  const green = winter ? 0x2a5c57 : place === 'courtyard' ? 0x75813a : 0x729547
  m.rod(winter ? bark : green, root, top, 0.011 * scale, 0.005, 4)
  for (let j = 0; j < 6; j++) {
    const d = j / 8
    const a = j * 2.39
    leaf(
      m,
      j % 2 ? green : winter ? 0x52827b : 0x97a852,
      [x + lean * d, root[1] + h * d, z + 0.05 * d],
      a,
      h * (0.55 - 0.38 * d),
      h * (0.08 + 0.3 * rng()),
      0.041 * scale,
    )
  }
  if (winter) {
    for (let j = 0; j < 5; j++)
      m.lump(
        tone,
        [top[0] + 0.045 * Math.sin(j * 3.9), top[1] - 0.014 * j, top[2] + 0.038 * Math.cos(j * 3.9)],
        [0.028, 0.03, 0.028],
        undefined,
        0,
      )
  } else flower(m, top, 0.061 * scale, tone, rng() * 6)
}

// A few hints in the same materials as the object at the end of the path.
function waymarks(m: Model, site: Site) {
  const { path, place, ground } = site
  for (let i = 0, d = 2.6; d < path.length - 4; d += 7.8 + (i % 3) * 0.6, i++) {
    const { x, z, yaw } = path.at(d, i % 2 ? 1.05 : -1.05)
    m.at([x, ground(x, z), z], yaw + 0.14 * Math.cos(i), () => {
      if (place === 'island') {
        // Painted fishing floats strung in pairs on driftwood.
        m.rod(oak, [0, -0.12, 0], [0.066, 0.85, 0], 0.055, 0.044, 8)
        for (const s of [-1, 1]) {
          const v = 0.49 + 0.089 * s,
            u = 0.05 + 0.155 * s
          m.rod(0xdbb673, [0.056, 0.778, 0], [u, v + 0.088, 0], 0.011)
          m.lump(s > 0 ? 0xe66e37 : 0x388385, [u, v, 0], [0.097, 0.14, 0.092], undefined, 2)
          m.tube(0xffefd0, [u, v, 0], 0.099, 0.099, 0.056, 14)
          m.tube(iron, [u, v + 0.14, 0], 0.022, 0.038, 0.026)
        }
        for (let j = 0; j < 3; j++) m.tube(0xdbb673, [0.058, 0.746 + j * 0.027, 0], 0.056, 0.056, 0.024, 10)
      } else if (place === 'courtyard') {
        // A pair of cut bamboo stems with a small vermilion tie.
        for (const s of [-1, 1]) {
          const h = 0.779 + s * 0.125
          m.tube(0x858548, [0.059 * s, h * 0.5 - 0.06, 0], 0.051, 0.057, h + 0.12, 10)
          for (let j = 0; j < 3; j++) m.tube(0x585c32, [0.059 * s, h - 0.27 * j, 0], 0.057, 0.057, 0.024, 10)
          m.tube(0xc4ac60, [0.059 * s, h + 0.015, 0], 0.054, 0.054, 0.007, 10)
          m.tube(0x4f402d, [0.059 * s, h + 0.02, 0], 0.039, 0.039, 0.005, 10)
        }
        m.box(0xbb341a, [0, 0.59, 0], [0.229, 0.069, 0.119])
        for (const s of [-1, 1])
          m.box(0xb23524, [0.039 * s, 0.45, -0.074], [0.043, 0.265, 0.013], [0.083, 0, 0.27 * s])
      } else if (place === 'highland') {
        const h = 1.04 + 0.14 * Math.sin(i * 2)
        m.rod(oak, [0, -0.12, 0], [0, h, 0], 0.037, 0.024, 8)
        m.lump(brass, [0, h, 0], [0.043, 0.044, 0.043], undefined, 1)
        const color = [0x58b6be, 0xf16839, 0x72af66][i % 3]
        const a: Point = [0, h - 0.048, 0],
          b: Point = [0, h - 0.265, 0],
          tip: Point = [0.39, h - 0.197, 0.091]
        m.face(color, a, b, tip)
        m.face(color, tip, b, a)
        for (const y of [a[1], b[1]]) m.tube(0xffda8a, [0, y, 0], 0.035, 0.035, 0.026)
      }
    })
  }
}

export function trail(scene: T.Scene, site: Site) {
  const { path, place, kind, ground } = site
  const m = new Model()
  const rng = random(Math.floor(path.length * 131))
  const snow = place === 'station'
  const glass = new Model(true)
  const bits: number[] = []
  if (kind === 'craft' && !snow) waymarks(m, site)
  for (let d = 0.6, side = 1; d < path.length - 1.55; d += 2.08 + rng() * 1.95, side *= -1) {
    const { x, z, yaw } = path.at(d, side * (0.76 + 0.34 * rng()))
    const y = ground(x, z)
    const stone = place === 'courtyard' ? 0x78806b : snow ? 0xacc2cc : 0xa29578
    for (let i = 0; i < 5; i++) {
      const px = x + rng() - 0.5,
        pz = z + rng() - 0.5
      const r = 0.068 + 0.16 * rng()
      m.lump(stone, [px, ground(px, pz), pz], [r, 0.68 * r, 0.8 * r], [0.1, yaw + i, 0.15], 1)
      sprig(m, site, px + 0.2, pz + 0.1, rng)
    }
    if (side < 0 || (kind === 'craft' && !snow)) continue
    if (snow) {
      m.rod(bark, [x, y, z], [x, y + 0.61, z], 0.065, 0.061, 8)
      for (const h of [0.612, 0.828]) m.tube(iron, [x, y + h, z], 0.136, 0.138, 0.035, 10)
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4
        m.tube(iron, [x + 0.118 * Math.sin(a), y + 0.72, z + 0.118 * Math.cos(a)], 0.009, 0.009, 0.206)
      }
      glass.tube(0xffcf78, [x, y + 0.72, z], 0.112, 0.116, 0.199, 10)
      m.lump(0xeff6ff, [x, y + 0.859, z], [0.16, 0.075, 0.155], undefined, 1)
      bits.push(x, y + 0.72, z)
    } else if (place === 'island') {
      m.rod(0x97674a, [x, y, z], [x + 0.058, y + 0.8, z], 0.048, 0.041)
      m.lump(0xef782e, [x + 0.047, y + 0.66, z], [0.124, 0.154, 0.124], undefined, 2)
      m.tube(0xfff1cc, [x + 0.047, y + 0.66, z], 0.126, 0.126, 0.063, 12)
    } else if (place === 'courtyard') {
      for (const [h, w] of [
        [0.16, 0.285],
        [0.38, 0.194],
        [0.505, 0.119],
      ])
        m.lump(0x707362, [x, y + h, z], [w, 0.58 * w, 0.88 * w], [0, h * 4, 0.11], 1)
    } else {
      for (let j = 0; j < 8; j++) sprig(m, site, x + rng() * 1.6 - 0.8, z + rng() - 0.5, rng, 1.35)
    }
  }
  m.build(scene, false).name = 'trail-' + kind
  if (bits.length) {
    glass.build(scene, false, new T.MeshBasicMaterial({ vertexColors: true }))
    scene.add(haloDots(bits, 1.28, 0xffaa47))
  }
}

// Untended pockets beyond the last path. Group the geometry spatially so
// turning away culls a whole grove instead of drawing the entire perimeter.
export function* margins(scene: T.Scene, site: Site): Generator<void, Tick> {
  const { place, ground } = site
  const winter = place === 'station',
    tea = place === 'courtyard',
    sea = place === 'island'
  const rng = random(8537)
  const paths = Object.values(routes[place])
  const centers: T.Vector3[] = []
  for (const [cx, cz] of outskirts[place]) {
    if ((sea && ground(cx, cz) < 0.75) || (place === 'highland' && ground(cx, cz) < 18)) continue
    const m = new Model()
    centers.push(new T.Vector3(cx, ground(cx, cz), cz))
    const a0 = rng() * Math.PI * 2
    for (let i = 0; i < 9; i++) {
      const a = a0 + i * 2.4,
        r = 0.8 + Math.sqrt(i) * 1.76
      const x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a),
        y = ground(x, z)
      const s = 0.27 + rng() * 0.53
      if (paths.some((path) => path.near(x, z, s + 1.05))) continue
      m.lump(
        winter ? 0x78818f : tea ? 0x646656 : 0x8c806d,
        [x, y - 0.06, z],
        [s, s * 0.6, 0.83 * s],
        [0.17, a, 0.13],
        1,
      )
      if (tea || winter)
        m.lump(
          tea ? 0x76833c : 0xe7f6ff,
          [x, y + 0.28 * s, z],
          [s * 0.88, 0.33 * s, s * 0.78],
          [0.07, a, 0.11],
          1,
        )
      if (tea) {
        // Light bamboo understory with visible nodes and paired leaves.
        const h = 1.92 + rng() * 2.34
        for (let j = 0; j < 7; j++) {
          const p: Point = [x + 0.066 * j, y + (h * j) / 7, z]
          const q: Point = [x + 0.066 * (j + 1), y + (h * (j + 1)) / 7, z]
          m.rod(0x808044, p, q, 0.048, 0.045)
          m.tube(0x544c24, p, 0.056, 0.056, 0.048)
          if (j > 2)
            for (let k = 0; k < 7; k++)
              leaf(
                m,
                k % 2 ? 0x718337 : 0x829441,
                q,
                k * 2.4 + j,
                0.34 + rng() * 0.37,
                0.29 * rng() - 0.19,
                0.054,
              )
        }
      }
      if (winter) {
        const h = 1.28 + 1.47 * rng()
        m.rod(0x604333, [x, y, z], [x, y + h, z], 0.073, 0.025)
        for (let j = 0; j < 5; j++) {
          const w = (0.36 - j * 0.051) * h
          const py = y + (0.28 + j * 0.16) * h
          m.tube(0x345653, [x, py + 0.12 * h, z], 0.014, w, h * 0.36, 9)
          m.tube(0xe1edf2, [x, py + 0.19 * h, z], 0.01, w * 0.87, h * 0.288, 9)
        }
      }
      for (let j = 0; j < 8; j++) {
        const u = x + Math.cos(a + j * 2.4) * (0.49 + 0.21 * j),
          v = z + Math.sin(a + j * 2.4) * (0.49 + 0.21 * j)
        sprig(m, site, u, v, rng, 1.34)
        if (sea || place === 'highland') {
          const base: Point = [u, ground(u, v) - 0.04, v]
          for (let k = 0; k < 8; k++)
            leaf(m, sea ? 0x52835d : 0xb3a444, base, k * 2.4, 0.33 + rng() * 0.47, 0.15 + rng() * 0.55, 0.057)
        }
      }
    }
    m.build(scene, false).name = 'wild-verge'
    yield
  }

  const dots = haloDots(
    Array(centers.length * 14 * 3).fill(0),
    winter ? 0.16 : 0.19,
    winter ? 0xccf5ff : 0xffdb6d,
  )
  dots.name = 'meadow-lights'
  const coords = dots.geometry.getAttribute('position')
  dots.frustumCulled = false
  scene.add(dots)
  return (_dt, t, night, eye) => {
    let n = 0
    for (const center of centers) {
      const d = eye.distanceToSquared(center)
      if (d > 44 ** 2) continue
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + t * 0.31
        const r = 1.34 + i * 0.28 + 0.49 * Math.sin(t * 0.7 + i)
        const px = center.x + Math.cos(a) * r,
          pz = center.z + Math.sin(a) * r
        const lift = 0.91 + 0.46 * Math.cos(t * 1.27 + 3 * i)
        coords.setXYZ(n++, px, ground(px, pz) + lift, pz)
      }
    }
    dots.visible = n > 0
    dots.geometry.setDrawRange(0, n)
    coords.needsUpdate = n > 0
    dots.material.opacity = 0.23 + 0.76 * smooth(0.14, 0.91, night)
  }
}
