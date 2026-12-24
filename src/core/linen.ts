import * as T from 'three'
import { type Model, type Point, oak, brass, bark } from './model'

// Subdivide only the parts of a textile that actually curve. The result is
// baked once into the same batch as the rest of the furniture.
export function cloth(
  m: Model,
  tint: number,
  cols: number,
  rows: number,
  position: (u: number, v: number) => Point,
  reverse = false,
) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...position((i % (cols + 1)) / cols, Math.floor(i / (cols + 1)) / rows))
  g.computeVertexNormals()
  m.fabric(g, tint)
  if (reverse) {
    // Separate back-facing sheet slightly along vertex normal to prevent coplanar depth fighting.
    const n = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) - n.getX(i) * 0.0038, p.getY(i) - n.getY(i) * 0.0038, p.getZ(i) - n.getZ(i) * 0.0038)
    }
    const index = g.getIndex()!
    for (let j = 0; j < index.count; j += 3) {
      const k = index.getX(j)
      index.setX(j, index.getX(j + 1))
      index.setX(j + 1, k)
    }
    g.computeVertexNormals()
    m.fabric(g, tint)
  }
  g.dispose()
}

export function curtains(m: Model, shade: number) {
  m.rod(bark, [-0.91, 2.274, -0.172], [0.91, 2.274, -0.172], 0.022, 0.022, 12)
  for (const side of [-1, 1]) {
    m.lump(brass, [0.919 * side, 2.274, -0.172], [0.042, 0.043, 0.043], undefined, 2)
    m.rod(0x594332, [0.75 * side, 2.274, -0.081], [0.75 * side, 2.274, -0.172], 0.022)
    const point = (u: number, v: number): Point => {
      const pinch = Math.exp(-((v - 0.674) ** 2) * 28)
      const pleat = Math.sin(u * 22 + 0.48 * Math.sin(v * 6) + 0.29 * side)
      const width = 0.342 - 0.23 * pinch + 0.036 * v
      const x = 0.574 + 0.119 * pinch + width * (u - 0.5)
      return [
        side * x,
        2.25 - 1.36 * v + 0.016 * pleat * v + 0.023 * v * Math.sin(4 * u),
        -0.205 + (0.041 - 0.026 * pinch) * pleat - 0.04 * Math.sin(2 * Math.PI * v),
      ]
    }
    cloth(m, shade, 26, 16, point, true)
    for (let j = 0; j < 5; j++) {
      const [x, y, z] = point(0.03 + 0.23 * j, 0)
      m.curve(
        brass,
        [
          [x, y, z],
          [x, 2.279, -0.202],
          [x, 2.303, -0.166],
          [x, 2.264, -0.142],
          [x, y, z],
        ],
        0.006,
        9,
      )
    }
    for (const v of [0.943, 0.978]) {
      cloth(
        m,
        0x76988a,
        26,
        1,
        (u, s) => {
          const [x, y, z] = point(u, v + 0.008 * s)
          return [x, y, z - 0.008]
        },
        true,
      )
    }
    m.at([side * 0.69, 1.332, -0.173], 0, () => {
      m.box(0x618c81, [0, 0, -0.008], [0.153, 0.055, 0.095], [0, 0, 0.095 * side])
      m.rod(brass, [side * 0.045, 0.004, -0.048], [side * 0.045, 0.004, -0.067], 0.014)
      m.curve(
        0xd9a85d,
        [
          [0.032, 0, -0.06],
          [0.033, -0.064, -0.086],
          [-0.015, -0.12, -0.095],
        ],
        0.006,
        9,
      )
      m.tube(0xcd8f40, [-0.015, -0.136, -0.094], 0.009, 0.023, 0.048, 12)
    })
  }
}

export function quilt(m: Model) {
  for (const x of [-0.552, 0.552]) {
    for (const z of [-1.055, 1.055]) m.box(bark, [x, 0.195, z], [0.112, 0.31, 0.121])
    m.box(oak, [x, 0.79, -1.105], [0.071, 0.522, 0.058])
  }
  m.box(oak, [0, 1.058, -1.105], [1.18, 0.054, 0.069])
  for (let i = -4; i <= 4; i++) m.box(oak, [i * 0.112, 0.755, -1.105], [0.059, 0.573, 0.043])
  const sheet = (u: number, v: number): Point => {
    const x = u * 2 - 1,
      t = Math.abs(x),
      end = Math.max(0, v - 0.9) * 10
    const flap = T.MathUtils.smoothstep(t, 0.79, 1)
    const loose = Math.sin(35 * v + 6 * x) + 0.55 * Math.sin(v * 17 - x * 8)
    const puff = 0.026 * Math.cos(x * 1.6) + 0.022 * Math.cos(v * 6) + 0.009 * loose
    const stitch = 0.006 * Math.cos(17 * x) * Math.sin(26 * v)
    const drop = 0.296 * flap + 0.247 * end ** 1.6 - 0.223 * end * flap
    return [
      0.651 * (x + 0.217 * Math.sin(Math.PI * x)) + flap * loose * 0.014,
      0.709 + puff - drop + stitch,
      -0.541 + v * 1.795 + 0.011 * Math.sin(8 * x) - 0.081 * end ** 2,
    ]
  }
  cloth(m, 0x588f99, 36, 49, sheet, true)
  for (const u of [0, 1]) {
    m.curve(
      0xeee0b2,
      Array.from({ length: 24 }, (_, j) => sheet(u, j / 23)),
      0.006,
      52,
    )
  }
  m.curve(
    0xe0cb99,
    Array.from({ length: 25 }, (_, j) => sheet(j / 24, 1)),
    0.006,
    38,
  )
  const ribbon = (from: number, to: number, color: number, h: number) => {
    cloth(
      m,
      color,
      36,
      Math.max(1, Math.ceil((to - from) * 68)),
      (u, s) => {
        const v = from + (to - from) * s
        const [x, y, z] = sheet(u, v)
        return [x + Math.sign(x) * h * Math.pow(Math.abs(2 * u - 1), 4), y + h, z]
      },
      true,
    )
  }
  ribbon(0, 0.092, 0xf6e3be, 0.012)
  for (const v of [0.023, 0.033, 0.073, 0.084]) ribbon(v, v + 0.006, 0x386369, 0.016)
  ribbon(0.62, 0.81, 0x285b62, 0.017)
  for (const v of [0.642, 0.666, 0.763, 0.787]) ribbon(v, v + 0.008, 0xf1c188, 0.023)
  for (let k = 0; k < 9; k++) {
    const u = 0.125 + k * 0.09375
    cloth(m, 0xe3d9af, 5, 2, (a, b) => {
      const [x, y, z] = sheet(u + (a - 0.5) * 0.052, 0.718 + (b - 0.5) * 0.041 * (1 - Math.abs(a - 0.5) * 1.85))
      return [x, y + 0.025, z]
    })
  }
}
