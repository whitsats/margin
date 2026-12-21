import * as T from 'three'
import { Model, brass, iron, type Point } from './model'

// The dimensions refer to the running surface, not the centre of a mesh.
export function postFoot(m: Model, [x, y, z]: Point, width: number) {
  m.box(iron, [x, y + 0.019, z], [width + 0.085, 0.04, width + 0.085])
  m.box(iron, [x, y + 0.097, z], [width + 0.026, 0.15, width + 0.026])
  m.box(0x866441, [x, y + 0.167, z], [width + 0.032, 0.015, width + 0.032])
  for (const s of [-1, 1]) {
    m.rod(brass, [x, y + 0.1, z], [x + s * (width * 0.5 + 0.021), y + 0.1, z], 0.016, 0.016, 6)
  }
}

export function postCap(m: Model, [x, y, z]: Point, width: number, snow = false) {
  m.box(iron, [x, y - 0.01, z], [width + 0.053, 0.05, width + 0.053])
  m.box(0xb88851, [x, y + 0.017, z], [width + 0.055, 0.008, width + 0.055])
  if (snow) m.lump(0xe4eff3, [x, y + 0.032, z], [width, 0.041, width], undefined, 1, 0.08)
  else m.lump(iron, [x, y + 0.021, z], [width * 0.59, 0.04, width * 0.59], undefined, 1, 0.08)
}

export function deskLampBase(m: Model, foot: Point) {
  m.lathe(brass, foot, [
    [0.135, 0],
    [0.145, 0.008],
    [0.145, 0.025],
    [0.116, 0.039],
    [0.083, 0.042],
    [0.056, 0.06],
    [0.043, 0.085],
    [0.036, 0.107],
    [0, 0.107],
  ])
  m.at(foot, 0, () => {
    m.tube(iron, [0, 0.016, 0], 0.146, 0.146, 0.006, 24)
    m.tube(iron, [0, 0.12, 0], 0.036, 0.036, 0.024, 16)
    m.tube(brass, [0, 0.392, 0], 0.043, 0.046, 0.082, 18)
    m.rod(brass, [-0.095, 0.449, 0], [-0.095, 0.259, 0], 0.004)
    m.lump(0x744032, [-0.095, 0.248, 0], [0.013, 0.02, 0.013], undefined, 2)
  })
}

export function pottery(m: Model, at: Point, glaze: number, drink: number, mug = false) {
  const r = mug ? 0.067 : 0.057,
    h = mug ? 0.143 : 0.079
  const band = mug ? 0xf5e3bb : 0x527574
  m.at(at, 0, () => {
    m.lathe(
      glaze,
      [0, 0, 0],
      [
        [r * 0.54, 0],
        [r * 0.59, 0.009],
        [r * 0.83, 0.014],
        [r * 0.93, 0.024],
        [r, h - 0.01],
        [r + 0.002, h - 0.003],
        [r, h],
        [r - 0.006, h],
        [r - 0.009, h - 0.027],
      ],
    )
    // Open bands leave the recess and the surface of the drink visible from above.
    m.lathe(
      band,
      [0, h, 0],
      [
        [r + 0.002, -0.009],
        [r + 0.003, -0.006],
        [r + 0.002, -0.003],
      ],
    )
    m.lathe(
      band,
      [0, h, 0],
      [
        [r + 0.001, -0.015],
        [r + 0.001, -0.013],
      ],
    )
    m.tube(drink, [0, h - 0.015, 0], r - 0.006, r - 0.006, 0.002, 28)
    // Two fine arcs on the drink, tapering away at the ends.
    for (const [arc, span, width] of [
      [-1.41, 1.1, 0.0013],
      [1.69, 0.47, 0.0009],
    ]) {
      m.patch(1, 16, (u, t) => {
        const angle = arc + t * span
        const a = r - 0.012 + width * (2 * u - 1) * Math.sin(Math.PI * t)
        return [[a * Math.sin(angle), h - 0.01355, a * Math.cos(angle)], 0xbe8c54]
      })
    }
    if (mug) {
      m.curve(
        glaze,
        [
          [0.058, 0.111, 0],
          [0.101, 0.115, 0],
          [0.114, 0.085, 0],
          [0.1, 0.056, 0],
          [0.059, 0.042, 0],
        ],
        0.009,
      )
    } else {
      m.lathe(
        0x354d50,
        [0, 0, 0],
        [
          [0.044, -0.001],
          [0.058, 0.002],
          [0.077, 0.009],
          [0.083, 0.016],
          [0.084, 0.02],
          [0.079, 0.021],
          [0.071, 0.014],
          [0.045, 0.007],
          [0, 0.004],
        ],
        32,
      )
      m.lathe(
        0xd5ae68,
        [0, 0, 0],
        [
          [0.084, 0.017],
          [0.085, 0.019],
          [0.083, 0.0215],
          [0.079, 0.022],
        ],
        32,
      )
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        m.at([0, 0, 0], a, () => {
          m.rod(band, [0, 0.027, 0.053], [0, 0.041, 0.055], 0.0027, 0.0013)
        })
      }
    }
  })
}

// A soft, slightly domed cushion with a piped seam and compressed centre.
export function cushion(m: Model, at: Point, yaw: number, size: Point, cloth: number, seam: number) {
  const [w, h, d] = size
  const rim = (a: number, scale = 1): Point => {
    const u = Math.cos(a),
      v = Math.sin(a)
    const soft = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.38)
    return [w * 0.5 * soft(u) * scale, h * 0.065 * Math.sin(a * 4), d * 0.5 * soft(v) * scale]
  }
  m.at(at, yaw, () => {
    // Warp a sphere with continuous normals instead of leaving square pillow corners.
    const g = new T.SphereGeometry(1, 32, 14)
    const p = g.getAttribute('position')
    const v = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const a = Math.atan2(v.z, v.x)
      const [x, lift, z] = rim(a, Math.pow(Math.hypot(v.x, v.z), 0.46))
      const dip = Math.exp(-28 * ((x / w) ** 2 + (z / d) ** 2)) * 0.14
      p.setXYZ(i, x, h * (0.5 - dip) * Math.sign(v.y) * Math.abs(v.y) ** 0.66 + lift * (1 - v.y ** 2), z)
    }
    g.computeVertexNormals()
    m.fabric(g, cloth)
    g.dispose()
    m.curve(
      seam,
      Array.from({ length: 32 }, (_, i) => rim((i * Math.PI) / 16)),
      0.006,
      64,
      true,
    )
  })
}

// Both doors swing about their local Z=0 edge. Keep all relief inside the
// existing hinge clearance, and put matching hardware on both faces.
export function panelDoor(m: Model, timber: number, paint: number, glass: number) {
  m.box(timber, [0, 1.08, 0.69], [0.1, 2.12, 1.38])
  m.box(paint, [0, 1.08, 0.69], [0.12, 1.94, 1.22])
  m.box(glass, [0, 1.5, 0.69], [0.13, 0.7, 0.83])
  for (const s of [-1, 1]) {
    for (const z of [0.267, 0.69, 1.113]) m.box(timber, [s * 0.068, 1.5, z], [0.019, 0.742, 0.038])
    for (const y of [1.14, 1.5, 1.86]) m.box(timber, [s * 0.068, y, 0.69], [0.019, 0.04, 0.883])
    for (const z of [0.464, 0.916]) {
      m.box(0x254948, [s * 0.063, 0.589, z], [0.012, 0.664, 0.396])
      m.box(paint, [s * 0.071, 0.59, z], [0.012, 0.601, 0.353])
    }
    m.box(iron, [s * 0.069, 1.005, 1.186], [0.02, 0.24, 0.095])
    m.rod(brass, [s * 0.075, 1.042, 1.186], [s * 0.106, 1.042, 1.186], 0.047, 0.029, 16)
    m.lump(brass, [s * 0.119, 1.042, 1.186], [0.043, 0.051, 0.051], undefined, 2, 0.06)
    m.rod(brass, [s * 0.076, 0.951, 1.186], [s * 0.086, 0.951, 1.186], 0.015, 0.015, 12)
    for (const y of [0.36, 1.78]) {
      m.box(iron, [s * 0.065, y, 0.076], [0.018, 0.071, 0.149])
      m.rod(brass, [s * 0.07, y, 0.117], [s * 0.079, y, 0.117], 0.013)
    }
  }
}
