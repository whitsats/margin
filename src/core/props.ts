import { type Model, type Point, bark, brass, iron } from './model'
import { random } from './shapes'

// Small folded leaves, petals, and autumn litter are real geometry. The two
// halves have different inclinations and remain visible from either side.
function fold(m: Model, tint: number, a: Point, b: Point, c: Point) {
  m.face(tint, a, b, c)
  m.face(tint, c, b, a)
}

export function leaf(
  m: Model,
  tint: number,
  root: Point,
  angle: number,
  reach: number,
  rise: number,
  width: number,
) {
  const [x, y, z] = root,
    s = Math.sin(angle),
    c = Math.cos(angle)
  const edge = (side: number, t: number, lift: number): Point => [
    x + c * reach * t - s * side * width,
    y + rise * t + lift,
    z + s * reach * t + c * side * width,
  ]
  const tip = edge(0, 1, 0),
    spine = edge(0, 0.52, width * 0.82)
  for (const k of [-1, 1]) {
    const mid = edge(k, 0.47, width * (0.51 + k * 0.19))
    fold(m, tint, root, spine, mid)
    fold(m, tint, mid, spine, tip)
  }
}

export function flower(m: Model, p: Point, r: number, tint: number, a: number) {
  const [x, y, z] = p
  for (let k = 0; k < 6; k++) {
    const b = a + (k * Math.PI) / 3
    const edge = (s: number, t: number, h: number): Point => [
      x + r * (Math.cos(b) * t - Math.sin(b) * s),
      y + r * (h + 0.32 * t * Math.sin(b + a)),
      z + r * (Math.sin(b) * t + Math.cos(b) * s),
    ]
    const l = edge(-0.27, 0.65, 0.04),
      f = edge(0.31, 0.61, 0.1),
      t = edge(0, 1, 0.26)
    fold(m, tint, p, l, f)
    fold(m, tint, l, t, f)
  }
  m.lump(0xe6a238, p, [r * 0.32, r * 0.26, r * 0.32], undefined, 1)
}

export function flowerBox(m: Model) {
  const rnd = random(612)
  m.box(0x215348, [0, 0.947, 0.229], [1.235, 0.022, 0.251])
  for (const x of [-0.46, 0.46]) {
    m.box(iron, [x, 0.742, 0.234], [0.052, 0.048, 0.326])
    m.curve(
      iron,
      [
        [x, 0.625, 0.069],
        [x, 0.702, 0.219],
        [x, 0.75, 0.36],
        [x, 0.946, 0.377],
      ],
      0.018,
      10,
    )
    m.rod(brass, [x, 0.824, 0.355], [x, 0.824, 0.389], 0.015)
  }
  for (let j = 0; j < 29; j++) {
    const x = (rnd() - 0.5) * 1.19,
      z = 0.175 + rnd() * 0.16
    const h = 0.047 + rnd() * 0.135
    const tip: Point = [x + 0.043 * Math.cos(2 * j), 0.95 + h, z + 0.042]
    m.rod(0x537336, [x, 0.926, z], tip, 0.0045, 0.003, 4)
    for (let i = 0; i < 4; i++)
      leaf(
        m,
        [0x547238, 0x739648, 0x49743b, 0x8eab49][i],
        [x, 0.951 + h * 0.23, z],
        1.65 * i + j,
        0.083 + rnd() * 0.049,
        0.019 + rnd() * 0.055,
        0.034,
      )
    flower(m, tip, 0.025 + rnd() * 0.033, [0xfff5ce, 0xf98668, 0xf9ba47, 0xf6938a][j % 4], j * 2.3)
  }
  for (const x of [-0.56, -0.22, 0.38]) {
    const vine: Point[] = [
      [x, 0.96, 0.29],
      [x + 0.012, 0.98, 0.375],
      [x - 0.04, 0.87, 0.4],
      [x - 0.03, 0.762, 0.39],
      [x + 0.006, 0.68, 0.391],
    ]
    m.curve(0x5c7b38, vine, 0.004, 10)
    vine
      .slice(1)
      .forEach((p, i) => leaf(m, i % 2 ? 0x59843b : 0x99b64d, p, i % 2 ? 0.26 : 2.98, 0.069, -0.05, 0.033))
  }
}

export function budVase(m: Model, at: Point, warm = false) {
  const clay = warm ? 0x5b9389 : 0xf4debb
  m.at(at, 0, () => {
    m.lathe(
      clay,
      [0, 0, 0],
      [
        [0.049, 0],
        [0.055, 0.009],
        [0.059, 0.02],
        [0.084, 0.081],
        [0.086, 0.123],
        [0.071, 0.162],
        [0.043, 0.186],
        [0.029, 0.213],
        [0.028, 0.251],
        [0.036, 0.263],
        [0.032, 0.27],
        [0.024, 0.27],
        [0.021, 0.245],
      ],
      28,
    )
    m.lathe(
      0x324d4d,
      [0, 0, 0],
      [
        [0.077, 0.059],
        [0.081, 0.066],
        [0.082, 0.07],
      ],
      28,
    )
    m.tube(0x59472d, [0, 0.243, 0], 0.024, 0.024, 0.004, 18)
    for (let i = 0; i < 3; i++) {
      const a = 2.31 * i + 0.45
      const tip: Point = [0.146 * Math.cos(a), [0.55, 0.64, 0.481][i], 0.101 * Math.sin(a)]
      const stem: Point[] = [
        [0, 0.22, 0],
        [tip[0] * 0.11, 0.318, tip[2] * 0.21],
        [tip[0] * 0.59, tip[1] - 0.097, tip[2] * 0.72],
        tip,
      ]
      m.curve(warm ? 0x794329 : 0x65713d, stem, 0.0041, 9)
      for (let j = 0; j < 4; j++) {
        const t = 0.36 + j * 0.19
        const root: Point = [tip[0] * t, 0.264 + (tip[1] - 0.264) * t, tip[2] * t]
        leaf(
          m,
          (warm ? [0xc45129, 0xe38a25, 0xa9331e] : [0x64813e, 0x91a144, 0x38563a])[(j + i) % 3],
          root,
          a + j * 2.73,
          0.071,
          0.051,
          0.026,
        )
      }
      if (!warm) flower(m, tip, 0.049, i === 0 ? 0xffae55 : 0xfff8df, a)
      else
        for (let j = 0; j < 5; j++) {
          const b = 2.38 * j
          m.lump(
            j % 2 ? 0xe8753f : 0xb12e1d,
            [tip[0] + 0.018 * Math.cos(b), tip[1] + 0.009 * j, tip[2] + 0.021 * Math.sin(b)],
            [0.013, 0.015, 0.013],
            undefined,
            1,
          )
        }
    }
  })
}

export function fountainPen(m: Model, p: Point, yaw: number, tint = 0x234849) {
  m.at(p, yaw, () => {
    m.rod(tint, [0, 0.014, -0.128], [0, 0.014, 0.075], 0.014, 0.012, 16)
    m.rod(brass, [0, 0.014, 0.071], [0, 0.014, 0.091], 0.013, 0.01, 14)
    m.rod(iron, [0, 0.014, 0.09], [0, 0.014, 0.118], 0.01, 0.005, 12)
    m.rod(brass, [0, 0.014, 0.118], [0, 0.014, 0.141], 0.005, 0.0015, 8)
    m.rod(tint, [0, 0.014, -0.149], [0, 0.014, -0.046], 0.014, 0.015, 16)
    m.rod(brass, [0, 0.014, -0.05], [0, 0.014, -0.042], 0.016, 0.016, 12)
    m.curve(
      brass,
      [
        [0, 0.027, -0.137],
        [0, 0.033, -0.128],
        [0, 0.032, -0.074],
      ],
      0.0032,
      6,
    )
  })
}

export function book(m: Model, at: Point, yaw: number, tint: number, w = 0.34, d = 0.255, h = 0.068) {
  m.at(at, yaw, () => {
    m.box(0xe8ce9e, [0, h * 0.5, 0], [w - 0.014, h - 0.011, d - 0.019])
    for (const y of [0.005, h - 0.005]) m.box(tint, [0, y, 0], [w, 0.009, d])
    m.box(tint, [-w * 0.479, h * 0.5, 0], [0.021, h, d])
    for (const k of [0.24, 0.38, 0.7]) m.box(0xc7a681, [0, k * h, d * 0.5 - 0.009], [w - 0.03, 0.0014, 0.003])
    m.box(0xb64b34, [0.077, h * 0.52, d * 0.5 - 0.007], [0.024, 0.002, 0.061])
    for (const s of [-1, 1]) {
      m.box(0xc49c5b, [s * 0.417 * w, h + 0.001, 0], [0.003, 0.002, d * 0.804])
      m.box(0xc49c5b, [0, h + 0.001, s * d * 0.4], [w * 0.836, 0.002, 0.003])
    }
    m.box(0xf4e0b3, [0, h + 0.002, -d * 0.11], [w * 0.445, 0.004, d * 0.28])
    for (const z of [-0.037, -0.023]) m.box(0x886a42, [0, h + 0.004, z], [0.096, 0.0015, 0.004])
  })
}

// Use thin planks and recessed fittings on a travel case, without changing
// its footprint when it sits under the sheltered station bench.
export function suitcase(m: Model, at: Point, yaw: number) {
  m.at(at, yaw, () => {
    m.box(0x85472f, [0, 0.183, 0], [0.581, 0.356, 0.331])
    m.box(0xb26d41, [0, 0.28, 0], [0.59, 0.147, 0.338])
    m.box(0x4a2b23, [0, 0.211, 0], [0.59, 0.016, 0.341])
    for (const s of [-1, 1]) {
      const x = s * 0.193
      m.box(bark, [x, 0.184, 0], [0.047, 0.364, 0.352])
      m.box(brass, [x, 0.216, 0.177], [0.067, 0.073, 0.014])
      m.box(0x79503b, [x, 0.221, 0.185], [0.043, 0.046, 0.008])
      m.box(brass, [x, 0.246, 0.192], [0.012, 0.041, 0.01])
      for (const h of [0.03, 0.326]) {
        m.box(0x573323, [s * 0.261, h, 0], [0.078, 0.053, 0.345])
        m.rod(brass, [s * 0.267, h, 0.167], [s * 0.267, h, 0.179], 0.009)
      }
    }
    m.curve(
      0x502d25,
      [
        [-0.104, 0.348, 0],
        [-0.088, 0.412, 0],
        [0.073, 0.412, 0],
        [0.104, 0.348, 0],
      ],
      0.018,
      12,
    )
    m.box(0xe2bd80, [0.063, 0.211, 0.18], [0.104, 0.071, 0.01], [0, 0, 0.13])
    m.box(0xc35739, [0.071, 0.222, 0.187], [0.047, 0.017, 0.005], [0, 0, 0.13])
  })
}

export function bindings(m: Model, [x, y, z]: Point, width: number) {
  for (const s of [-1, 1]) {
    m.box(0x514233, [x, y + s * 0.044, z], [width + 0.014, 0.018, width + 0.014])
    m.box(0xbd9257, [x, y + s * 0.029, z], [width + 0.01, 0.009, width + 0.01])
  }
  m.rod(brass, [x, y, z + width * 0.5], [x, y, z + width * 0.5 + 0.012], 0.014, 0.012, 8)
}
