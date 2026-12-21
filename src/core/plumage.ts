import * as T from 'three'
import type { Point } from './model'
import { clamp, mix, smooth } from './shapes'

export type Species = 'eagle' | 'gull'
type Tint = number | T.Color
type Section = [z: number, height: number, width: number, depth: number]
const tau = Math.PI * 2
const blend = (a: Tint, b: Tint, t: number) => new T.Color(a).lerp(new T.Color(b), clamp(t))

// Each patch has shared vertices, including across the seam of closed rings.
// The joint channel identifies wings, tail and head in the flight shader.
class Plumage {
  private points: number[] = []
  private plumageUV: number[] = []
  pattern = 0
  private colors: number[] = []
  private joints: number[] = []
  private indices: number[] = []
  private rgb = new T.Color()
  joint = 0
  private vertex(p: Point, c: Tint, gain: number) {
    this.points.push(...p)
    this.rgb.set(c)
    this.colors.push(this.rgb.r * gain, this.rgb.g * gain, this.rgb.b * gain)
    this.joints.push(this.joint)
  }
  patch(
    rows: number,
    cols: number,
    point: (t: number, u: number, i: number, j: number) => [Point, Tint, number],
    wrap = false,
  ) {
    const start = this.joints.length
    const stride = wrap ? cols : cols + 1
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < stride; j++) {
        this.vertex(...point(i / rows, j / cols, i, j))
        this.plumageUV.push(this.pattern, j / cols, i / rows)
        if (i === rows || j === cols) continue
        const k = start + i * stride + j,
          l = start + i * stride + ((j + 1) % stride)
        this.indices.push(k, k + stride, l, l, k + stride, l + stride)
      }
  }
  // Build a continuous skin from sections, running from the rump to the bill.
  loft(sections: Section[], cols: number, paint: (z: number, up: number, angle: number) => Tint) {
    this.patch(
      sections.length - 1,
      cols,
      (_, u, i) => {
        const [z, y, w, h] = sections[i]
        const angle = u * tau,
          up = Math.cos(angle)
        return [[w * Math.sin(angle), y + h * up, z], paint(z, up, angle), 0.91 + 0.09 * up]
      },
      true,
    )
  }
  oval(c: Tint, [x, y, z]: Point, [rx, ry, rz]: Point, tilt = 0, segments = 8) {
    const co = Math.cos(tilt),
      si = Math.sin(tilt)
    this.patch(
      segments / 2,
      segments,
      (t, u) => {
        const q = Math.PI * (t - 0.5) * 0.998
        const w = Math.cos(q),
          dy = ry * w * Math.cos(u * tau),
          dz = rz * Math.sin(q)
        return [[x + rx * w * Math.sin(u * tau), y + co * dy + si * dz, z - si * dy + co * dz], c, 1]
      },
      true,
    )
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('joint', new T.Float32BufferAttribute(this.joints, 1))
    g.setAttribute('plumageUV', new T.Float32BufferAttribute(this.plumageUV, 3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    // The upward stroke extends beyond the flat rest pose.
    g.boundingSphere!.radius *= 1.12
    return g
  }
}

// Feather coordinates are laid out on the cambered wing instead of separate
// flat cards. Edges overlap, but only the longest primaries separate at the tip.
function feather(
  b: Plumage,
  from: Point,
  to: Point,
  width: number,
  ink: (t: number) => Tint,
  height: (x: number, z: number, t: number) => number,
  slim = false,
) {
  const dx = to[0] - from[0],
    dz = to[2] - from[2],
    d = Math.hypot(dx, dz)
  const profile = slim ? [0.61, 0.95, 1, 0.85, 0.23] : [0.45, 0.87, 1, 0.96, 0.79, 0.48, 0.054]
  const steps = slim ? [0, 0.37, 0.7, 0.91, 1] : [0, 0.31, 0.58, 0.77, 0.896, 0.961, 1]
  b.pattern = 1
  b.patch(steps.length - 1, slim ? 2 : 4, (_v, u, i) => {
    const t = steps[i],
      s = u * 2 - 1
    const lateral = s * width * profile[i] * (from[0] < 0 ? -1 : 1)
    const x = from[0] + t * dx + (dz / d) * lateral
    const z = from[2] + t * dz - (dx / d) * lateral
    const crown = width * (slim ? 0.018 - 0.038 * s * s + 0.023 * s : 0.042 - 0.106 * s * s + 0.054 * s)
    const y = height(x, z, t) + mix(from[1], to[1], t) + crown
    const light = (0.77 + 0.25 * t) * (0.98 - 0.147 * s * s + 0.09 * s + (s === 0 ? 0.073 : 0))
    return [[x, y, z], ink(t), light]
  })
  b.pattern = 0
}

function wings(b: Plumage, sea: boolean) {
  b.joint = 1
  // Span, camber line, leading and trailing edges. A gull carries its wrist
  // forward and sweeps the tips back. An eagle has a deeper, broader hand.
  const sections = sea
    ? [
        [0.035, 0.016, 0.14, -0.128],
        [0.13, 0.049, 0.137, -0.134],
        [0.29, 0.102, 0.15, -0.114],
        [0.474, 0.126, 0.183, -0.058],
        [0.57, 0.106, 0.162, -0.053],
        [0.691, 0.058, 0.093, -0.095],
        [0.824, 0.018, -0.004, -0.168],
        [0.97, 0.005, -0.126, -0.239],
        [1.11, 0.032, -0.219, -0.312],
      ]
    : [
        [0.035, 0.017, 0.165, -0.187],
        [0.132, 0.044, 0.18, -0.213],
        [0.296, 0.066, 0.157, -0.235],
        [0.428, 0.077, 0.128, -0.238],
        [0.54, 0.077, 0.136, -0.227],
        [0.67, 0.063, 0.136, -0.223],
        [0.818, 0.046, 0.132, -0.21],
        [0.962, 0.063, 0.128, -0.233],
        [1.09, 0.116, 0.127, -0.264],
      ]
  const section = (x: number, k: number) => {
    const r = Math.abs(x)
    let j = 1
    while (j < sections.length - 1 && r > sections[j][0]) j++
    const a = sections[j - 1],
      d = sections[j]
    const u = clamp((r - a[0]) / (d[0] - a[0]))
    const prev = sections[Math.max(0, j - 2)],
      next = sections[Math.min(sections.length - 1, j + 1)]
    const m = ((d[k] - prev[k]) * (d[0] - a[0])) / (d[0] - prev[0])
    const n = ((next[k] - a[k]) * (d[0] - a[0])) / (next[0] - a[0])
    return mix(a[k], d[k], u * u * (3 - 2 * u)) + u * (1 - u) * (m * (1 - u) - n * u)
  }
  const wingHeight = (x: number, z: number) => {
    const leading = section(x, 2),
      trailing = section(x, 3)
    const v = clamp((leading - z) / (leading - trailing))
    return section(x, 1) + 0.026 * Math.sin(Math.PI * v) - v * v * 0.029
  }
  const end = sea ? 0.788 : 0.734
  const tipAt = (x: number) => smooth(end - 0.207, end, Math.abs(x))
  const chord = (x: number) => 0.8 - 0.263 * tipAt(x)
  const thickness = (x: number) => {
    const t = clamp((Math.abs(x) - 0.032) / (end - 0.032))
    return (0.031 - 0.017 * t + 0.012 * Math.exp(-t * 11)) * (1 - 0.75 * tipAt(x))
  }
  // Match the height of the small coverts to the elliptical cross-section.
  // The quills start inside it and emerge along the trailing edge.
  const skin = (x: number, z: number) => {
    const lead = section(x, 2)
    const v = clamp((lead - z) / ((lead - section(x, 3)) * chord(x)))
    return thickness(x) * 2 * Math.sqrt(v * (1 - v))
  }
  const back = sea ? 0x849eb3 : 0x6c412c
  const cream = sea ? 0xfffdf4 : 0xd69f5a
  const dark = sea ? 0x17293a : 0x30232a
  for (const side of [-1, 1]) {
    // A rounded leading edge joins the two faces of the wing.
    b.patch(
      22,
      16,
      (t, u) => {
        const x = 0.032 + (end - 0.032) * t
        const a = tau * u,
          v = 0.5 - 0.5 * Math.cos(a)
        const z = mix(section(x, 2), section(x, 3), v * chord(x))
        const y = wingHeight(x, z) + Math.sin(a) * thickness(x)
        const c = blend(Math.sin(a) < 0 ? cream : back, sea ? 0xb6c5cb : 0x9f6336, (1 - v) * 0.43)
        return [[x * side, y, z], c, 1 - 0.39 * v]
      },
      true,
    )
    // Long, overlapping secondaries form a gently scalloped trailing edge.
    const n = sea ? 12 : 14
    for (let j = 0; j < n; j++) {
      const f = j / (n - 1)
      const x = 0.073 + f * (sea ? 0.504 : 0.512)
      const sx = x + 0.012 * Math.sin(f * 2.4)
      const tx = x + 0.004 + 0.045 * f
      const z = section(sx, 2) * 0.56
      const finish = section(tx, 3) - 0.016 * (1 - f) + 0.004 * Math.sin(7 * j)
      feather(
        b,
        [side * sx, 0, z],
        [side * tx, -0.004 * f, finish],
        sea ? 0.033 : 0.035,
        (t) =>
          sea
            ? blend(0x8fa3b2, 0xfffef5, smooth(0.73, 0.92, t))
            : blend(0x845b42, 0x3d2b2b, smooth(0.45, 0.94, t)),
        wingHeight,
      )
    }
    // Each primary has its own reach, sweep and twist.
    const fingers = sea
      ? [
          [0.657, -0.072],
          [0.708, -0.112],
          [0.757, -0.151],
          [0.811, -0.174],
          [0.876, -0.208],
          [0.935, -0.239],
          [0.993, -0.26],
          [1.057, -0.275],
          [1.119, -0.279],
        ]
      : [
          [0.67, -0.23],
          [0.728, -0.231],
          [0.782, -0.227],
          [0.843, -0.228],
          [0.922, -0.239],
          [1.006, -0.211],
          [1.059, -0.143],
          [1.071, -0.07],
          [1.052, 0.009],
          [0.992, 0.083],
          [0.887, 0.129],
        ]
    fingers.forEach(([x, z], j) => {
      const f = j / (fingers.length - 1)
      const sx = 0.483 + f * 0.18
      const startZ = mix(-0.033, section(sx, 2) - 0.026, f)
      const lift = sea ? 0.004 * (f - 0.5) : 0.021 * f + 0.009 * Math.sin(j * 2.54)
      feather(
        b,
        [side * sx, 0, startZ],
        [side * x, lift, z],
        sea ? 0.043 - 0.015 * f : 0.051 - 0.009 * f,
        (t) => {
          if (sea) {
            if (j >= 4 && (t > 0.946 || (j >= 7 && t > 0.75 && t < 0.88))) return 0xfffdf1
            return blend(0x8ca0ac, dark, smooth(0.12, 0.68, t + f * 0.26))
          }
          const bar = 0.5 + 0.5 * Math.cos(38 * t + f * 2)
          return blend(0x8e6445, dark, smooth(0.11, 0.79, t) + bar * 0.124)
        },
        wingHeight,
      )
    })
    // Overlapping coverts on both surfaces soften the transition to the wrist.
    for (const above of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        const count = row ? 14 : 16
        for (let i = 0; i < count; i++) {
          const f = i / (count - 1),
            sx = 0.074 + f * (row ? 0.562 : 0.614)
          const tx = sx + 0.017 + f * f * (sea ? 0.112 : 0.082)
          const reach = (row ? 0.429 : 0.692) * (1 - 0.22 * tipAt(tx))
          const tz = mix(section(tx, 2), section(tx, 3), reach + 0.033 * Math.sin(i * 2.4))
          const root = mix(section(sx, 2), section(sx, 3), row ? 0.102 : 0.246)
          const cover = sea
            ? above === 1
              ? 0x8ca8be
              : 0xf6f8f4
            : above === 1
              ? row
                ? 0x885030
                : 0x6d402c
              : row
                ? 0xad6636
                : 0xdba965
          const edge = sea ? (above === 1 ? 0xc7d2d7 : 0xfffaf3) : above === 1 ? 0xc68a51 : 0x9b592d
          feather(
            b,
            [sx * side, 0, root],
            [side * tx, 0, tz],
            row ? 0.036 : 0.032,
            (t) => blend(cover, edge, 0.086 + 0.42 * t ** 4 + 0.091 * Math.cos(i * 2)),
            (x, z, t) =>
              wingHeight(x, z) + above * (skin(x, z) + mix(-0.004, row ? 0.006 : 0.003, smooth(0.06, 0.58, t))),
            true,
          )
        }
      }
    }
  }
}

function tail(b: Plumage, sea: boolean) {
  b.joint = 2
  for (let j = -5; j <= 5; j++) {
    const a = j / 5
    feather(
      b,
      [a * 0.042, 0, -0.109],
      [a * (sea ? 0.137 : 0.174), 0.023 - 0.023 * a * a, -(sea ? 0.414 : 0.527) + 0.06 * a * a],
      sea ? 0.023 : 0.032,
      (t) => {
        if (sea) return blend(0xaabac6, 0xfffbec, smooth(0.13, 0.89, t))
        if (t > 0.72 && t < 0.952) return 0x38282a
        if (t > 0.95) return 0xe7c390
        return blend(0x81502b, 0xd79047, t)
      },
      (_x, _z, t) => -0.013 + 0.014 * t,
    )
  }
}

function body(b: Plumage, sea: boolean) {
  // One loft, so a turn of the head stretches the neck without opening a seam.
  b.joint = 3
  const body: Section[] = sea
    ? [
        [-0.312, 0.016, 0.003, 0.003],
        [-0.257, 0.007, 0.039, 0.027],
        [-0.171, 0.001, 0.066, 0.06],
        [-0.071, -0.004, 0.089, 0.085],
        [0.026, -0.005, 0.095, 0.097],
        [0.104, -0.002, 0.092, 0.092],
        [0.158, 0.002, 0.075, 0.078],
        [0.193, 0.013, 0.066, 0.068],
        [0.218, 0.027, 0.066, 0.064],
        [0.243, 0.04, 0.07, 0.07],
        [0.268, 0.046, 0.075, 0.079],
        [0.292, 0.048, 0.077, 0.081],
        [0.319, 0.049, 0.069, 0.072],
        [0.342, 0.049, 0.057, 0.058],
        [0.357, 0.045, 0.042, 0.04],
        [0.366, 0.039, 0.02, 0.024],
        [0.369, 0.035, 0.002, 0.002],
      ]
    : [
        [-0.298, 0.004, 0.004, 0.004],
        [-0.252, 0.002, 0.05, 0.038],
        [-0.19, -0.004, 0.081, 0.067],
        [-0.12, -0.008, 0.102, 0.09],
        [-0.05, -0.013, 0.118, 0.108],
        [0.038, -0.017, 0.127, 0.117],
        [0.113, -0.011, 0.118, 0.118],
        [0.158, -0.003, 0.102, 0.107],
        [0.186, 0.012, 0.094, 0.093],
        [0.213, 0.026, 0.09, 0.085],
        [0.247, 0.038, 0.091, 0.088],
        [0.275, 0.043, 0.093, 0.091],
        [0.306, 0.044, 0.085, 0.081],
        [0.335, 0.042, 0.069, 0.073],
        [0.351, 0.042, 0.052, 0.058],
        [0.359, 0.041, 0.033, 0.042],
        [0.363, 0.034, 0.002, 0.002],
      ]
  b.pattern = sea ? 2 : 3
  b.loft(body, 32, (z, up, a) => {
    const cape = smooth(0.08, 0.69, up + 0.112 * Math.sin(11 * a)) * (1 - smooth(0.084, 0.209, z))
    if (sea) return blend(0xfffdf3, 0x93adbe, cape)
    const chest = blend(0xf6d196, 0x9b532a, smooth(-0.9, 0.28, up) * 0.86 + smooth(0.014, 0.22, z) * 0.25)
    const nape = 0.5 + 0.5 * Math.cos(17 * a + 0.74 * Math.sin(z * 9))
    const hood = blend(0x784323, 0xd18b42, smooth(0.127, 0.26, z) * (0.42 + nape * 0.46))
    const head = blend(0xffdda0, hood, smooth(-0.65, -0.14, up))
    return blend(blend(chest, 0x60351e, cape), head, smooth(0.113, 0.244, z))
  })
  b.pattern = 0
  eyes(b, sea, body)
  b.joint = 0
  // Feet are folded into the belly contour in flight.
  for (const s of [-1, 1]) {
    b.oval(sea ? 0xb1a591 : 0xb37c4a, [s * 0.047, -0.059, -0.139], [0.029, 0.025, 0.09], -0.158)
    b.oval(sea ? 0xcf7d39 : 0xde9230, [s * 0.049, -0.054, -0.226], [0.019, 0.013, 0.05], -0.11)
    for (let k = -1; k <= 1; k++)
      b.oval(sea ? 0xdb8940 : 0x49302b, [s * 0.05 + k * 0.013, -0.057, -0.26], [0.008, 0.006, 0.025], 0.12, 6)
  }
}

// Lay the eye rings onto the changing curvature of the skull. The outer
// ring rolls into the surface, so the far eye can't float off in profile.
function eyes(b: Plumage, sea: boolean, profile: Section[]) {
  const surface = (y: number, z: number) => {
    let i = 1
    while (i < profile.length - 1 && z > profile[i][0]) i++
    const a = profile[i - 1],
      c = profile[i]
    const f = clamp((z - a[0]) / (c[0] - a[0]))
    const h = (y - mix(a[1], c[1], f)) / mix(a[3], c[3], f)
    return mix(a[2], c[2], f) * Math.sqrt(Math.max(0, 1 - h * h))
  }
  for (const side of [-1, 1]) {
    const y = sea ? 0.058 : 0.057,
      z = sea ? 0.309 : 0.308
    const iris = sea ? 0x773a1f : 0xf7a42b
    const rings = [
      // radius, relief and tint
      [0.001, 0.007, 0x1b1615],
      [0.464, 0.0063, 0x241c1c],
      [0.516, 0.0058, iris],
      [0.703, 0.0043, iris],
      [0.77, 0.0032, 0x341c18],
      [0.918, 0.0026, sea ? 0x65321f : 0x361a16],
      [1, 0.0006, sea ? 0xeb984c : 0x6b321d],
      [1.12, -0.002, sea ? 0xf7c270 : 0x834120],
    ]
    b.patch(
      rings.length - 1,
      18,
      (_, u, i) => {
        const [r, depth, color] = rings[i]
        const yy = y + 0.016 * r * Math.sin(u * tau)
        const zz = z + 0.019 * r * Math.cos(u * tau) + 0.003 * (1 - r)
        return [[side * (surface(yy, zz) + depth), yy, zz], color, 1]
      },
      true,
    )
    b.oval(
      0xfffbdf,
      [side * (surface(y + 0.004, z + 0.007) + 0.0066), y + 0.004, z + 0.007],
      [0.002, 0.0031, 0.0033],
    )
    if (!sea) {
      b.patch(14, 5, (t, u) => {
        const zz = 0.257 + t * 0.077
        const yy = 0.072 - 0.264 * (zz - 0.307) + (u - 0.5) * 0.019 * Math.sin(Math.PI * t)
        const r = 0.007 * Math.sin(Math.PI * t) * Math.sin(Math.PI * u) - 0.0008
        return [[side * (surface(yy, zz) + r), yy, zz], blend(0x592e19, 0xd2833d, smooth(0.26, 0.64, u)), 1]
      })
    }
  }
}

function head(b: Plumage, sea: boolean) {
  b.joint = 3
  // Distinct upper and lower mandibles. The hooked upper bill turns down
  // past the lower bill, with a dark tip and a warm cere at its base.
  const bill: Section[] = sea
    ? [
        [0.329, 0.042, 0.032, 0.024],
        [0.357, 0.045, 0.029, 0.02],
        [0.42, 0.041, 0.019, 0.013],
        [0.454, 0.039, 0.016, 0.015],
        [0.472, 0.034, 0.01, 0.012],
        [0.481, 0.024, 0.001, 0.003],
      ]
    : [
        [0.318, 0.042, 0.043, 0.032],
        [0.348, 0.052, 0.042, 0.031],
        [0.373, 0.053, 0.034, 0.031],
        [0.396, 0.05, 0.026, 0.025],
        [0.414, 0.041, 0.02, 0.022],
        [0.425, 0.026, 0.013, 0.019],
        [0.429, 0.009, 0.007, 0.015],
        [0.427, -0.006, 0.001, 0.002],
      ]
  b.loft(bill, 14, (z, up) => blend(up < -0.6 ? 0xab591d : 0xffb425, 0x403238, sea ? 0 : smooth(0.367, 0.42, z)))
  b.loft(
    sea
      ? [
          [0.334, 0.025, 0.022, 0.016],
          [0.368, 0.022, 0.022, 0.009],
          [0.451, 0.019, 0.016, 0.011],
          [0.473, 0.023, 0.001, 0.002],
        ]
      : [
          [0.315, 0.016, 0.031, 0.023],
          [0.358, 0.014, 0.035, 0.018],
          [0.395, 0.017, 0.021, 0.013],
          [0.411, 0.02, 0.002, 0.003],
        ],
    12,
    (z) => (sea && z > 0.44 ? 0xd75227 : 0xe99725),
  )
  for (const s of [-1, 1]) {
    b.oval(0x743c22, [s * (sea ? 0.025 : 0.037), 0.054, sea ? 0.38 : 0.362], [0.004, 0.004, 0.009], 0.082)
  }
}

export function plumage(species: Species) {
  const b = new Plumage()
  const sea = species === 'gull'
  body(b, sea)
  head(b, sea)
  tail(b, sea)
  wings(b, sea)
  return b.geometry()
}
