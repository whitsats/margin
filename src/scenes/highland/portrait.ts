import * as T from 'three'
import { Model, type Point, brass } from '../../core/model'
import { mix, smooth } from '../../core/shapes'

export const ivory = 0xffecd1
export const ochre = 0xf6b440
const tau = 2 * Math.PI
const unit = new T.SphereGeometry(1, 16, 12)
const stitch = new T.SphereGeometry(1, 10, 7)
type Band = [height: number, radius: number, depth?: number, shift?: number]

// The small curved parts of a passenger share a material and one draw per joint.
export class Tailor extends Model {
  constructor() {
    super(true)
  }

  oval(color: number, p: Point, size: Point, rotation: Point = [0, 0, 0]) {
    this.put(Math.max(...size) < 0.026 ? stitch : unit, color, p, size, rotation, 0.058)
  }

  // Soft fabric needs more radial segments than the fine piping on the coat.
  override curve(color: number, path: Point[], radius: number, steps = 16, closed = false) {
    if (radius < 0.03) return super.curve(color, path, radius, steps, closed)
    const spine = new T.CatmullRomCurve3(
      path.map((p) => new T.Vector3(...p)),
      closed,
    )
    const tube = new T.TubeGeometry(spine, steps, radius, 16, closed)
    this.put(tube, color, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0)
    tube.dispose()
  }

  // Rounded hems, cuffs and tapered sleeves with an elliptical cross section.
  fit(c: number, bands: Band[], rib = 0) {
    const sides = rib ? 96 : 32
    const coords: number[] = [],
      triangles: number[] = []
    bands.forEach(([y, r, depth = r, z = 0], j) => {
      for (let i = 0; i < sides; i++) {
        const a = (i * tau) / sides
        const dr = rib * Math.cos(32 * a)
        coords.push((r + dr) * Math.sin(a), y, z + (depth + dr) * Math.cos(a))
        if (!j) continue
        const l = j * sides + i,
          h = j * sides + ((i + 1) % sides)
        triangles.push(l - sides, h - sides, l, l, h - sides, h)
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setIndex(triangles)
    g.computeVertexNormals()
    this.put(g, c, [0, 0, 0], [1, 1, 1], [0, 0, 0], 0)
    g.dispose()
  }
}

const flesh = 0xffc199
const ink = 0x402025

// Face and hair share the same head profile and pivot. Each hairline is
// one continuous loop from fringe to nape and turns *into* the skin at its edge.
function headShape(y: number) {
  const h = T.MathUtils.clamp(y / 0.179, -1, 1)
  const base = Math.sqrt(Math.max(0, 1 - h * h))
  return { width: base * (0.157 + 0.011 * smooth(-0.95, -0.3, h)), depth: 0.15 * base, offset: -0.009 * h }
}

function skinAndHair(face: T.Group, knit: boolean, other: boolean) {
  const dark = new T.Color(knit ? 0x401f1d : 0x322222)
  const light = new T.Color(knit ? 0x8e4729 : 0x704734)
  const blush = new T.Color(0xf58064)
  const body = new T.Color(flesh)
  const color = new T.Color()
  for (const hair of [false, true]) {
    const sides = hair ? 144 : 80
    const xyz: number[] = [],
      rgb: number[] = [],
      indices: number[] = []
    const steps = hair ? 18 : 28
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      for (let i = 0; i < sides; i++) {
        const u = (tau * i) / sides
        const a = Math.atan2(Math.sin(u), Math.cos(u))
        let y: number, w: number, d: number, offset: number
        if (hair) {
          const back = smooth(1.15, 2.04, Math.abs(a))
          const temple = smooth(0.8, 1.08, Math.abs(a))
          const wave = knit ? 0.21 : -0.42
          const scallop = 0.01 * Math.cos(11 * a + wave) + 0.004 * Math.cos(19 * a + 2.2)
          const sweep = 0.012 * Math.sin(a * 3.6 + wave)
          const fringe = (knit ? 0.063 : 0.066) + scallop + sweep - 0.64 * Math.max(0, scallop + sweep)
          const ear = 1 - smooth(0.043, 0.29, Math.abs(Math.abs(a) - 1.54))
          const end =
            mix(
              mix(fringe, -0.074 + 0.009 * Math.cos(16 * a), temple),
              (knit ? -0.122 : -0.105) + 0.009 * Math.sin(12 * a) + 0.007 * Math.cos(19 * a),
              back,
            ) +
            ear * 0.056
          y = mix(end, 0.172, Math.max(0, (j - 1) / (steps - 1)))
          const shape = headShape(y)
          const ridge = 0.004 * Math.sin(13 * a + 3 * t) + 0.002 * Math.sin(34 * a - 6 * t)
          const curl = 0.008 * Math.sin(Math.PI * t)
          // Roll the bottom edge inward at the nape too. No visible gap
          // between the head and the outer silhouette, even from below.
          const fullness = smooth(0, 3, j)
          const coat = j === 0 ? -0.018 : j === 1 ? 0.003 : 0.017 + ridge + curl
          w = shape.width + coat
          d = shape.depth + coat + 0.009 * back * fullness
          offset = shape.offset - 0.006 * back * fullness
          color
            .copy(dark)
            .lerp(
              light,
              (0.27 + 0.2 * Math.cos(12 * a + 3.77 * t) + 0.09 * Math.sin(35 * a - 5 * t)) * (1 - 0.48 * t),
            )
        } else {
          y = 0.17899 * Math.sin((t - 0.5) * Math.PI)
          const shape = headShape(y)
          w = shape.width
          d = shape.depth
          offset = shape.offset
          const cheek = Math.exp(-(((Math.abs(a) - 0.651) / 0.228) ** 2 + ((y + 0.047) / 0.027) ** 2))
          color
            .copy(body)
            .lerp(blush, 0.85 * cheek)
            .multiplyScalar(0.93 + 0.062 * Math.cos(a))
        }
        xyz.push(w * Math.sin(a), y, offset + d * Math.cos(a))
        rgb.push(color.r, color.g, color.b)
        if (!j) continue
        const k = j * sides + i,
          l = j * sides + ((i + 1) % sides)
        indices.push(k - sides, l - sides, k, k, l - sides, l)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const surface = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))
    surface.name = hair ? 'balloon-hair' : 'balloon-skin'
    face.add(surface)
  }
  function onSkin(x: number, y: number): Point {
    const h = headShape(y)
    return [x, y, h.offset + h.depth * Math.sqrt(1 - (x / h.width) ** 2) + 0.001]
  }
  const detail = new Tailor()
  const eyes = new Tailor()
  const expression = (color: number, path: Point[], r: number) => {
    detail.curve(color, path, r, 12)
    for (const p of [path[0], path[path.length - 1]]) detail.oval(color, p, [r, r, r])
  }
  for (const s of [-1, 1]) {
    detail.oval(flesh, [s * 0.168, -0.042, -0.005], [0.032, 0.04, 0.028])
    detail.oval(0xe89371, [s * 0.19, -0.042, 0.006], [0.011, 0.021, 0.012])
    if (knit) {
      eyes.oval(ink, [s * 0.068, 0, 0.138], [0.0128, 0.019, 0.008], [0, s * 0.39, 0])
      eyes.oval(0xfff9da, [s * 0.067 - 0.003, 0.006, 0.146], [0.0036, 0.004, 0.0027])
      expression(0x683828, [onSkin(s * 0.047, 0.022), onSkin(s * 0.063, 0.029), onSkin(s * 0.082, 0.027)], 0.004)
    }
  }
  detail.oval(0xf6aa7c, [0, -0.038, 0.15], [0.012, 0.012, 0.011])
  expression(
    0x923828,
    [
      onSkin(-0.029, -0.065),
      onSkin(-0.017, -0.071),
      onSkin(0.002, -0.074),
      onSkin(0.018, -0.07),
      onSkin(0.029, -0.062),
    ],
    0.0045,
  )
  if (knit) {
    // A soft folded toque, the ribbing formed directly in the turned profile.
    const yarn = other ? 0x407b82 : 0xc94d32
    detail.fit(
      yarn,
      [
        [0.102, 0.195],
        [0.136, 0.19],
        [0.18, 0.175, 0.176, -0.008],
        [0.226, 0.147, 0.143, -0.021],
        [0.261, 0.109, 0.108, -0.035],
        [0.283, 0.065, 0.063, -0.047],
        [0.291, 0.002, 0.002, -0.055],
      ],
      0.0016,
    )
    detail.fit(
      ivory,
      [
        [0.086, 0.118],
        [0.085, 0.19],
        [0.091, 0.203],
        [0.11, 0.206],
        [0.15, 0.202],
        [0.161, 0.191],
        [0.162, 0.177],
      ],
      0.0029,
    )
    detail.fit(
      yarn,
      [
        [0.126, 0.208],
        [0.134, 0.208],
      ],
      0.0029,
    )
    detail.oval(ivory, [0, 0.309, -0.053], [0.055, 0.056, 0.055])
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        h = (i - 7) * 0.0054
      const r = Math.sqrt(0.043 ** 2 - h * h)
      detail.oval(ivory, [r * Math.cos(a), 0.309 + h, -0.053 + r * Math.sin(a)], [0.015, 0.014, 0.015])
    }
  } else {
    const felt = other ? 0x996445 : 0xb68147
    detail.fit(felt, [
      [0.09, 0.118],
      [0.09, 0.224],
      [0.101, 0.231],
      [0.113, 0.215],
      [0.131, 0.191],
      [0.219, 0.168],
      [0.244, 0.156],
      [0.252, 0.117],
      [0.242, 0.072],
      [0.242, 0],
    ])
    detail.fit(0x693724, [
      [0.125, 0.193],
      [0.166, 0.191],
      [0.17, 0.182],
    ])
    detail.fit(0xe4ae62, [
      [0.103, 0.232],
      [0.109, 0.228],
    ])
    detail.at([0, 0.145, 0], 0.621, () => {
      detail.box(brass, [0, 0, 0.194], [0.041, 0.028, 0.006])
      detail.box(0x854a2d, [0, 0, 0.198], [0.032, 0.019, 0.004])
    })
  }
  detail.build(face, false)
  if (knit) {
    const lashes = eyes.build(face, false)
    lashes.name = 'balloon-eyes'
    return (time: number) => {
      const blink = smooth(0.985, 1, Math.cos(time * 1.58 + 1.4))
      lashes.scale.y = 1 - 0.906 * blink
    }
  }
}

// The fitted sleeves and the gloves both use these local wrist centres.
export const grip = [new T.Vector3(-0.152, -0.067, 0.184), new T.Vector3(0.152, -0.067, 0.184)]
function binoculars(face: T.Group) {
  const frame = new Tailor()
  const metal = 0x24373b,
    trim = 0xc99244
  frame.rod(metal, [-0.071, 0, 0.224], [0.071, 0, 0.224], 0.019, 0.019, 14)
  frame.rod(trim, [0, 0, 0.191], [0, 0, 0.247], 0.016, 0.016, 16)
  for (const s of [-1, 1]) {
    const x = 0.074 * s
    frame.rod(ink, [x, 0, 0.126], [x, 0, 0.169], 0.039, 0.039, 20)
    frame.rod(metal, [x, 0, 0.154], [x, 0, 0.263], 0.036, 0.058, 24)
    frame.rod(0x46564e, [x, 0, 0.222], [x, 0, 0.263], 0.057, 0.058, 24)
    frame.rod(trim, [x, 0, 0.262], [x, 0, 0.274], 0.061, 0.061, 24)
    frame.rod(metal, [x, 0, 0.273], [x, 0, 0.282], 0.057, 0.057, 24)
    frame.rod(0x174255, [x, 0, 0.282], [x, 0, 0.285], 0.047, 0.047, 24)
    frame.oval(0x78b6ba, [x - 0.014, 0.012, 0.287], [0.02, 0.011, 0.004], [0, 0, 0.58])
    frame.oval(0xeefbdb, [x - 0.022, 0.019, 0.29], [0.006, 0.006, 0.003])
    // Leather gloves wrap around the barrels, leaving the front glass clear.
    frame.oval(0x77422a, [s * 0.144, -0.025, 0.194], [0.046, 0.059, 0.052], [0.2, 0, s * 0.3])
    frame.oval(0x985331, [s * 0.097, -0.05, 0.191], [0.026, 0.017, 0.042], [0, s * -0.34, 0])
    for (let i = 0; i < 4; i++) {
      const z = 0.157 + 0.022 * i
      frame.curve(
        i % 2 ? 0x955a37 : 0x8d5232,
        [
          [s * 0.163, -0.023, z],
          [s * 0.143, 0.012, z],
          [s * 0.122, 0.028, z],
          [s * 0.105, 0.031, z],
          [s * 0.089, 0.022, z],
        ],
        0.0115,
        9,
      )
    }
  }
  for (const wrist of grip) frame.oval(0x673420, wrist.toArray(), [0.048, 0.047, 0.048])
  frame.build(face, false)
}

export function portrait(root: T.Group, knit: boolean, other: boolean) {
  const face = new T.Group()
  face.position.set(0, knit ? 0.543 : 0.603, 0.054)
  face.name = 'balloon-face'
  root.add(face)
  const blink = skinAndHair(face, knit, other)
  if (!knit) binoculars(face)
  return { face, blink }
}
