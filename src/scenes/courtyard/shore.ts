import * as T from 'three'
import { random, smooth, type Batch, type XYZ } from '../../core/shapes'

// Bake the mineral wash, moss patches and damp waterline into one static shoreline.
export function createBank(water: number, ground: (x: number, z: number) => number) {
  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const rnd = random(907)
  const granite = [0x737c7b, 0x877f70, 0x75766a, 0x686966, 0x939083]
  const moss = new T.Color(0x819843)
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
    const n = small ? 7 : 14
    const base = new T.Color(granite[Math.floor(rnd() * granite.length)])
    const h = r * (0.27 + rnd() * 0.33)
    const y = ground(x, z) + h * 0.05
    const start = positions.length / 3
    const vertex = (dx: number, dz: number, t: number) => {
      const px = x + dx,
        pz = z + dz
      const py = y + h * t + 0.09 * dx - 0.065 * dz
      const stain = Math.sin(7 * px + 3 * pz) * 0.19 + Math.cos(11 * pz - 4 * px) * 0.15
      const cover = small ? 0 : smooth(0.24, 0.72, t + stain - patch * 0.65)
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
      geo.setIndex(indices)
      geo.computeVertexNormals()
      const mesh = new T.Mesh(geo, material)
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
