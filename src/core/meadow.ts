import * as T from 'three'
import { random } from './shapes'

let shared: T.DataTexture | undefined

// Fold a dozen fine stems into the gaps behind the individually bent blades.
// Their alpha silhouette survives downsampling without adding a mesh per stem.
export function meadowTexture() {
  if (shared) return shared
  const width = 256,
    height = 128
  const data = new Uint8Array(width * height * 4)
  const rng = random(271)
  const draw = (x: number, y: number, value: number, alpha: number) => {
    const i = (y * width + x) * 4
    if (data[i + 3] > alpha) return
    data[i] = data[i + 1] = data[i + 2] = value
    data[i + 3] = alpha
  }
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 17; i++) {
      const root = 28 + rng() * 72
      const lean = (rng() - 0.5) * 28 + (root - 64) * 0.42
      const length = 52 + rng() * 70
      const shade = 174 + rng() * 80
      const size = 1.44 + 1.82 * rng()
      for (let y = 0; y < length; y++) {
        const t = y / length,
          x = root + lean * t ** 1.66
        const radius = size * (1 - 0.96 * t * t)
        for (let k = Math.max(1, Math.floor(x - radius)); k < 127 && k <= x + radius + 1; k++) {
          draw(k + 128 * j, y, shade, 255 * T.MathUtils.clamp(0.7 + radius - Math.abs(k - x), 0, 1))
        }
      }
    }
  }
  // Solid swatch for geometric blades.
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) draw(x, y, 255, 255)
  const map = new T.DataTexture(data, width, height)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  map.userData.shared = true
  shared = map
  return map
}

export function grassClump(near: boolean, width = 1) {
  const rnd = random(8)
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    normals: number[] = [],
    uv: number[] = []
  for (let i = 0; i < 2; i++) {
    const a = i * 1.51,
      c = Math.cos(a),
      s = Math.sin(a)
    const k = positions.length / 3
    for (const h of [0, 1]) {
      for (const side of [-1, 1]) {
        positions.push(side * c * 0.46 + s * 0.08 * h, 0.98 * h - 0.17, side * s * 0.46 + c * 0.08 * h)
        normals.push(0.18 * c, 0.964, 0.18 * s)
        const tint = h ? 1.81 : 0.44
        colors.push(tint, tint, 0.76 * tint)
        uv.push((i + 0.5 + side * 0.447) * 0.5, 0.02 + 0.97 * h)
      }
    }
    indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  if (near)
    for (let i = 0; i < 4; i++) {
      const x = (rnd() - 0.5) * 0.82,
        z = (rnd() - 0.5) * 0.82
      const angle = rnd() * Math.PI * 2,
        c = Math.cos(angle),
        s = Math.sin(angle)
      const height = 0.74 + 0.46 * rnd()
      const bend = (0.06 + 0.32 * rnd()) * height
      const w = width * (0.02 + 0.02 * rnd())
      const light = 0.81 + 0.27 * rnd()
      const k = positions.length / 3
      const edge = (t: number, width: number) => {
        positions.push(x + s * bend * t * t + c * width, height * t - 0.115, z + c * bend * t * t - s * width)
        const l = (0.39 + 1.14 * t) * light
        colors.push(l, l * 0.99, l * 0.87)
        normals.push(s * 0.36, 0.93, c * 0.36)
        uv.push(0.016, 0.032)
      }
      edge(0, -w)
      edge(0, w)
      edge(0.56, -w * 0.65)
      edge(0.56, w * 0.65)
      edge(1, 0)
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  return geometry
}
