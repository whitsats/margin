import * as T from 'three'
import { Model, brass, type Point } from '../../core/model'
import { Coach, paint } from './coach'

const { wood, ivory, bronze, rubber } = paint

// Seating bays align with the four large windows. Keep the two aisles and
// opposite glazing open to give the view parallax as you walk down the platform.
export function saloon(m: Coach, light: Model, cz: number, car: number) {
  m.profile(
    0x915735,
    [0, 0, cz],
    [
      [0.739, 2.56, 12.439, 0.32],
      [0.806, 2.56, 12.439, 0.32],
      [0.806, 0.01, 12, 0.005],
    ],
    true,
  )
  m.box(0xffdda0, [0, 2.78, cz], [2.67, 0.064, 12.35])
  for (const side of [-1, 1]) {
    m.box(wood, [side * 1.297, 1.272, cz], [0.068, 0.904, 12.03])
    m.box(0xc97a43, [side * 1.225, 1.702, cz], [0.176, 0.075, 7.19])
    m.box(wood, [side * 1.1, 2.556, cz], [0.442, 0.029, 7.08])
    m.rod(brass, [side * 0.89, 2.614, cz - 3.5], [side * 0.89, 2.614, cz + 3.5], 0.012)
    m.rod(wood, [side * 1.21, 2.646, cz - 3.54], [side * 1.21, 2.646, cz + 3.54], 0.018)
    for (let j = 0; j < 4; j++) {
      const z = cz + (j - 1.5) * 1.763
      // A pair of facing seats, with curved upholstery and linen antimacassars.
      for (const end of [-1, 1]) {
        const p: Point = [side * 0.876, 1.566, z + end * 0.576]
        const cloth = car === 1 ? 0x98503b : 0x2d6763
        m.profile(0x653f32, p, [
          [-0.082, 0.87, 0.946, 0.128],
          [-0.047, 0.916, 1, 0.155],
          [0.058, 0.916, 1, 0.155],
          [0.094, 0.868, 0.946, 0.128],
        ])
        for (const dir of [-1, 1]) {
          m.at(p, dir === 1 ? 0 : Math.PI, () => {
            m.profile(
              cloth,
              [0, 0, 0],
              [
                [0.06, 0.878, 0.953, 0.134],
                [0.103, 0.849, 0.94, 0.137],
                [0.115, 0.8, 0.89, 0.14],
                [0.115, 0.018, 0.018, 0.008],
              ],
            )
            m.box(0xffedcf, [0, 0.382, 0.119], [0.61, 0.15, 0.028])
            m.box(0xb07940, [0, 0.328, 0.135], [0.61, 0.009, 0.008])
          })
        }
        m.box(cloth, [side * 0.876, 1.162, z + end * 0.404], [0.844, 0.129, 0.43])
        if ((car + j) % 3 !== 0) {
          // Pinched fabric folds into a tie, then flares at the sill.
          for (let k = -2; k <= 2; k++) {
            const x = side * (1.269 + 0.018 * (k % 2))
            const clothZ = (t: number) => z + end * (0.588 + k * (0.021 + 0.029 * t))
            m.curve(
              k % 2 ? 0xc46a33 : 0xe49753,
              [
                [x, 1.701, clothZ(0.4)],
                [x, 2.028, clothZ(0)],
                [x, 2.607, clothZ(1)],
              ],
              0.032,
              12,
            )
          }
          m.box(brass, [side * 1.276, 2.028, z + end * 0.588], [0.099, 0.034, 0.168])
        }
      }
      m.box(wood, [side * 0.907, 1.701, z], [0.69, 0.05, 0.362])
      if ((car + j + (side > 0 ? 1 : 0)) % 3 === 0) {
        m.tube(0x396869, [side * 1.086, 1.804, z], 0.049, 0.041, 0.152, 14)
        m.tube(ivory, [side * 1.086, 1.879, z], 0.052, 0.052, 0.009, 14)
        m.curve(
          0x396869,
          [
            [side * 1.086, 1.854, z + 0.039],
            [side * 1.086, 1.816, z + 0.093],
            [side * 1.086, 1.76, z + 0.04],
          ],
          0.01,
        )
      } else if ((car + j) % 2 === 0) {
        m.box(0x84322c, [side * 1.091, 1.75, z], [0.198, 0.044, 0.149], [0, 0.12, 0])
        m.box(ivory, [side * 1.098, 1.775, z + 0.021], [0.167, 0.026, 0.131], [0, -0.13, 0])
      }
      if ((j + car + side) % 2 === 0) {
        m.box(0x805135, [side * 1.079, 2.632, z], [0.31, 0.128, 0.57])
        for (const s of [-1, 1]) m.box(0xd29748, [side * 1.079, 2.638, z + s * 0.174], [0.319, 0.136, 0.032])
      }
    }
    for (let j = -2; j <= 2; j++) {
      const z = cz + 1.765 * j
      m.box(wood, [side * 1.031, 2.632, z], [0.486, 0.195, 0.044])
      m.rod(brass, [side * 0.79, 0.795, z], [side * 0.79, 2.744, z], 0.019)
    }
    for (const sign of [-1, 1]) {
      const z = cz + sign * 3.604
      m.box(wood, [side * 0.898, 1.745, z], [0.865, 1.956, 0.082])
      m.box(0xc4864c, [side * 0.898, 2.161, z], [0.711, 0.84, 0.097])
      // Amber reading lamps with a turned foot, stem and warm shade.
      m.tube(bronze, [side * 1.113, 1.748, z - sign * 0.935], 0.064, 0.07, 0.036, 14)
      m.tube(brass, [side * 1.113, 1.895, z - sign * 0.935], 0.014, 0.014, 0.264, 10)
      light.tube(0xffe598, [side * 1.113, 2.088, z - sign * 0.935], 0.066, 0.12, 0.145, 20)
      m.tube(bronze, [side * 1.113, 2.16, z - sign * 0.935], 0.071, 0.069, 0.013, 16)
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = cz + i * 1.772
    m.tube(bronze, [0, 2.69, z], 0.194, 0.183, 0.088, 18)
    light.tube(0xffe49c, [0, 2.614, z], 0.179, 0.108, 0.098, 18)
    m.tube(wood, [0, 2.561, z], 0.104, 0.102, 0.016, 16)
  }
}

export function warmPanels(m: Coach, group: T.Group) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  const warmth = { value: 1 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.warmth = warmth
    shader.fragmentShader =
      'uniform float warmth;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Keep the inside softly lit even when the sun drops behind the roof.
      outgoingLight = outgoingLight*.24 + diffuseColor.rgb*vec3(1.,.66,.34)*(.69+.36*warmth);
      #include <opaque_fragment>
    `,
      )
  }
  const interior = m.build(group, false, mat)
  interior.receiveShadow = false
  interior.name = 'carriage-interior'
  return warmth
}

export function cabDesk(m: Coach, light: Model, z: number, dir: number) {
  m.at([0, 0, z], dir > 0 ? 0 : Math.PI, () => {
    m.box(0x433931, [0, 1.674, -0.241], [2.032, 0.241, 0.45])
    m.box(rubber, [0, 1.839, -0.163], [1.842, 0.125, 0.21], [-0.221, 0, 0])
    for (const x of [-0.69, -0.51, 0.53, 0.661, 0.731]) m.box(0x9b653e, [x, 1.926, -0.153], [0.04, 0.064, 0.048])
    m.box(0x264343, [-0.61, 1.857, -0.875], [0.536, 0.683, 0.15])
    m.box(0x634331, [0, 1.687, -1.018], [2.62, 2.119, 0.057])
    m.box(0x324342, [0, 2.118, -0.981], [0.513, 0.786, 0.024])
    light.box(0xffbc6a, [0.658, 2.525, -0.91], [0.407, 0.032, 0.023])
    for (let k = 0; k < 4; k++) light.box(0x61ae98, [-0.63 + k * 0.063, 1.852, -0.054], [0.033, 0.017, 0.008])
  })
}
