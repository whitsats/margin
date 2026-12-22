import * as T from 'three'
import { random, smooth, type Batch, type XYZ } from '../../core/shapes'

export type Pad = [x: number, z: number, radius: number]
export type BankStone = { x: number; z: number; radius: number; turn: number; squash: number }

const resolution = 24
export const poolWidth = 24,
  poolLength = 18

// Each texel holds the water column, proximity to rock or timber and
// floating plant shade. Sample the same triangles as the player's feet.
export function pondBed(
  ground: (x: number, z: number) => number,
  water: number,
  stones: BankStone[],
  pads: Pad[],
  piers: number[][],
) {
  const width = poolWidth * resolution,
    height = poolLength * resolution
  const data = new Uint8ClampedArray(width * height * 4)
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = (i + 0.5) / resolution - poolWidth / 2
      const z = (j + 0.5) / resolution - poolLength / 2 - 2.5
      const k = 4 * (j * width + i)
      data[k] = 160 * (water - ground(x, z))
      data[k + 3] = 255
    }
  function mark(x: number, z: number, r: number, turn: number, squash: number, channel: number) {
    const cx = (x + poolWidth / 2) * resolution - 0.5,
      cz = (z + 2.5 + poolLength / 2) * resolution - 0.5
    const radius = r * resolution
    const span = Math.ceil(1.6 * radius) + 2
    const c = Math.cos(turn),
      s = Math.sin(turn)
    for (let j = Math.max(0, Math.floor(cz - span)); j <= Math.min(height - 1, cz + span); j++) {
      for (let i = Math.max(0, Math.floor(cx - span)); i <= Math.min(width - 1, cx + span); i++) {
        const u = (i - cx) * c - (j - cz) * s,
          v = (j - cz) * c + (i - cx) * s
        const d = Math.hypot(u, v / squash)
        const k = 4 * (j * width + i) + channel
        data[k] = Math.max(data[k], 255 * smooth(radius * 1.58 + 1, radius * 0.74, d))
      }
    }
  }
  for (const { x, z, radius, turn, squash } of stones) mark(x, z, radius, turn, squash, 1)
  for (const [x, z] of piers) mark(x, z, 0.149, 0, 1, 1)
  for (const [x, z, r] of pads) mark(x, z, r, 0, 0.94, 2)
  const map = new T.DataTexture(new Uint8Array(data.buffer), width, height)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Bake the mineral wash, moss patches and damp waterline into one static shoreline.
export function createBank(water: number, ground: (x: number, z: number) => number) {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const stones: BankStone[] = []
  const rnd = random(907)
  const granite = [0x737c7b, 0x877f70, 0x75766a, 0x686966, 0x939083]
  const moss = new T.Color(0x727d3d)
  const tint = new T.Color()
  // Shared rings leave broad smooth faces between a worn crown and a sunken foot.
  const profile = [
    [0.67, -1.5],
    [0.98, -0.22],
    [1, 0.2],
    [0.91, 0.61],
    [0.68, 0.89],
    [0.29, 0.98],
  ]
  function stone(x: number, z: number, r: number, turn: number, patch: number) {
    const small = r < 0.26
    const n = small ? 8 : 21
    const base = new T.Color(granite[Math.floor(rnd() * granite.length)])
    const h = r * (0.27 + rnd() * 0.33)
    const y = ground(x, z) + h * 0.05
    const start = positions.length / 3
    if (y - h * 1.5 < water + 0.14 && y + h > water - 0.14)
      stones.push({ x, z, radius: r, turn, squash: 0.58 + 0.26 * patch })
    const vertex = (dx: number, dz: number, t: number) => {
      const px = x + dx,
        pz = z + dz
      const sink = Math.min(0, ground(px, pz) - y)
      const py = y + h * t + 0.09 * dx - 0.065 * dz + sink * smooth(0.56, -0.74, t)
      const stain = Math.sin(7 * px + 3 * pz) * 0.19 + Math.cos(11 * pz - 4 * px) * 0.15
      const cover = small ? 0 : smooth(0.45, 0.87, t + stain - patch * 0.56) * 0.82
      tint
        .copy(base)
        .lerp(moss, cover)
        .multiplyScalar((0.54 + 0.62 * smooth(-0.2, 0.9, t)) * (1 + stain * 0.4))
      tint.multiplyScalar(0.58 + 0.42 * smooth(water - 0.01, water + 0.16, py))
      positions.push(px, py, pz)
      colors.push(tint.r, tint.g, tint.b)
      uv.push((px + 0.52 * py) / 36, (pz - 0.74 * py) / 36)
    }
    for (let row = 0; row < profile.length; row++) {
      const [width, level] = profile[row]
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2
        const k = width * r * (0.94 + 0.09 * Math.sin(3 * a + turn) + 0.07 * Math.cos(5 * a - patch))
        const u = k * Math.sin(a) + 0.11 * r * level
        const v = k * Math.cos(a) * (0.58 + 0.26 * patch)
        vertex(u * Math.cos(turn) + v * Math.sin(turn), v * Math.cos(turn) - u * Math.sin(turn), level)
        if (row === 0) continue
        const p = start + row * n + j,
          q = start + row * n + ((j + 1) % n)
        indices.push(p - n, q - n, p, p, q - n, q)
      }
    }
    const top = positions.length / 3
    vertex(0, 0, 1)
    for (let i = 0; i < n; i++) indices.push(top, top - n + i, top - n + ((i + 1) % n))
  }
  return {
    stones,
    gravel(x: number, z: number, r: number, turn: number) {
      stone(x, z, r, turn, rnd())
    },
    place(x: number, z: number, size: number, turn: number, patch: number) {
      // Leave gaps between outcrops and tuck smaller pebbles into the shallows.
      stone(x, z, size > 0.72 ? size : size * (0.42 + rnd() * 0.5), turn, patch)
      const a = Math.atan2(z + 2.5, x)
      for (let i = 0; i < 3; i++) {
        const span = (rnd() - 0.5) * 0.74,
          depth = size * 0.47 + rnd() * 0.44
        const px = x - depth * Math.cos(a) + span * Math.sin(a)
        const pz = z - depth * Math.sin(a) - span * Math.cos(a)
        if (ground(px, pz) > water - 0.24) stone(px, pz, 0.07 + rnd() * 0.18, rnd() * 6, rnd())
      }
    },
    build(scene: T.Scene, material: T.Material) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      // The bank shares the garden shader. Supply its mineral mask for
      // every vertex, including the tiny stones visible through the water.
      const bands = new Float32Array(positions.length)
      for (let i = 1; i < bands.length; i += 3) bands[i] = 0.91
      geo.setAttribute('soil', new T.BufferAttribute(bands, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      const mesh = new T.Mesh(geo, material)
      mesh.name = 'pond-bank'
      mesh.receiveShadow = true
      scene.add(mesh)
    },
  }
}

// A small fan of arching sedge leaves, with a few russet autumn seed heads.
export function reeds(batch: Batch, x: number, y: number, z: number, height: number, rnd: () => number) {
  const greens = [0x799541, 0x5e813e, 0xb2ab4d, 0x8fa64b]
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4 + rnd() * 0.4
    const dx = Math.cos(a),
      dz = Math.sin(a)
    const bend = rnd()
    const reach = height * (0.14 + bend * 0.58)
    const h = height * (0.84 + rnd() * 0.27 - bend * 0.47)
    const leaf = (t: number, side: number): XYZ => {
      const w = 0.031 * (1 - t ** 2) * side
      return [
        x + dx * reach * (0.18 + t * t) + dz * w,
        y + h * t * (1.8 - t) - 0.07,
        z + dz * reach * (0.18 + t * t) - dx * w,
      ]
    }
    const l = leaf(0.5, -1),
      r = leaf(0.5, 1)
    batch.face(0x496938, leaf(0, -1), leaf(0, 1), l)
    batch.face(0x496938, leaf(0, 1), r, l)
    batch.face(greens[i % greens.length], l, r, leaf(1, 0))
  }
  if (height < 0.68) return
  for (let i = 0; i < 3; i++) {
    const u = (rnd() - 0.5) * 0.4,
      v = (rnd() - 0.5) * 0.4
    const stem = (t: number): XYZ => [x + t * u, y + t * height, z + t * v]
    const h = 0.96 + rnd() * 0.34
    batch.rod(0x889140, stem(-0.07), stem(h + 0.06), 0.012, 0.007, 5)
    batch.rod(0x995428, stem(h - 0.19), stem(h), 0.025, 0.021, 7)
  }
}
