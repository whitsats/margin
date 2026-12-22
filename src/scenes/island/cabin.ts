import { curtains, quilt } from '../../core/linen'
import type { Desk } from '../../core/desk'
import { book, budVase, flowerBox as plantWindow, fountainPen } from '../../core/props'
import { cushion, deskLampBase, pottery } from '../../core/details'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'

export const cabin: Point = [-8, 11.5, 1]
export const letterDesk: Desk = {
  seat: [-7.94, 11.549, -0.02],
  page: [-7.885, 12.355, -0.715],
  cloth: 0x357976,
}
export const hinge: Point = [cabin[0] - 0.72, cabin[1], cabin[2] + 2.4]
const ivory = 0xffe4b5
const plaster = 0xffebc8
const green = 0x3d7570
const terracotta = 0xbf583d

function windowBay(m: Model, width: number, flowerBox = false) {
  const w = 1.22
  m.box(plaster, [0, 0.5, 0], [width, 1.028, 0.16])
  m.box(plaster, [0, 2.46, 0], [width, 0.715, 0.16])
  for (const sign of [-1, 1]) {
    m.box(plaster, [(sign * (width + w)) / 4, 1.56, 0], [(width - w) / 2, 1.12, 0.16])
    m.box(oak, [(sign * w) / 2, 1.56, 0], [0.1, 1.3, 0.23])
    m.box(oak, [0, 1.56 + sign * 0.57, 0.03], [w + 0.28, 0.1, 0.33])
  }
  m.box(pine, [0, 1.56, 0.01], [0.05, 1.14, 0.12])
  m.box(pine, [0, 1.6, 0.01], [1.15, 0.05, 0.12])
  curtains(m, 0xf4deb2)
  if (!flowerBox) return
  m.box(green, [0, 0.81, 0.21], [1.28, 0.22, 0.29])
  m.box(0x508b80, [0, 0.908, 0.21], [1.34, 0.055, 0.34])
  plantWindow(m)
}

function* shell(m: Model) {
  const [x, y, z] = cabin
  m.at(cabin, 0, () => {
    m.box(bark, [0, -0.046, 0.58], [6.66, 0.14, 6.1])
    for (let j = 0; j < 23; j++) {
      m.box([0xba7951, 0xc18059, 0xb4744a][j % 3], [0, 0.034, -2.28 + j * 0.26], [6.6, 0.03, 0.255])
    }
  })
  for (const side of [-1, 1]) {
    yield
    m.at([x, y, z + side * 2.4], side > 0 ? 0 : Math.PI, () => {
      for (const s of [-1, 1]) {
        m.at([s * 1.96, 0, 0], 0, () => windowBay(m, 2.48, side > 0))
        m.box(bark, [s * 1.96, 0.18, 0], [2.48, 0.25, 0.205])
        m.box(bark, [s * 0.77, 1.4, 0], [0.12, 2.8, 0.24])
      }
      m.box(plaster, [0, side > 0 ? 2.5 : 1.4, 0], [1.44, side > 0 ? 0.6 : 2.8, 0.16])
      m.box(bark, [0, 2.23, 0], [1.74, 0.15, 0.25])
      m.box(bark, [0, 2.74, 0], [6.66, 0.21, 0.26])
      for (let i = 0; i < 12; i++) {
        m.box(i % 2 ? 0xe8a360 : 0xd99555, [0, 2.84 + i * 0.15, 0], [6.43 - i * 0.517, 0.15, 0.16])
      }
      m.rod(bark, [0, 3.53, 0.07], [0, 3.53, 0.16], 0.38, 0.38, 16)
      m.rod(brass, [0, 3.53, 0.15], [0, 3.53, 0.18], 0.322, 0.322, 16)
      m.rod(0x32585e, [0, 3.53, 0.17], [0, 3.53, 0.195], 0.28, 0.28, 16)
      m.box(ivory, [0, 3.53, 0.2], [0.045, 0.55, 0.03])
      m.box(ivory, [0, 3.53, 0.2], [0.55, 0.045, 0.03])
    })
    yield
    m.at([x + side * 3.2, y, z], (side * Math.PI) / 2, () => {
      windowBay(m, 4.8, true)
      m.box(bark, [0, 0.18, 0], [4.8, 0.25, 0.205])
      m.box(bark, [0, 2.74, 0], [5.82, 0.21, 0.26])
      for (const s of [-1, 1]) m.box(bark, [s * 2.4, 1.4, 0], [0.22, 2.8, 0.235])
    })
  }
}

function roof(m: Model) {
  const slope = 0.58
  const angle = Math.atan(slope)
  const length = Math.hypot(3.77, slope * 3.77)
  for (const sign of [-1, 1]) {
    const rot: Point = [0, 0, -sign * angle]
    const middle = 4.76 - 1.885 * slope
    m.box(bark, [1.885 * sign, middle - 0.13, 0], [length, 0.21, 6.08], rot)
    for (let row = 0; row < 9; row++) {
      const x = (3.77 * (row + 0.5)) / 9
      const color = [0xce5f43, 0xda6948, 0xd96345][row % 3]
      m.box(color, [x * sign, 4.76 - x * slope, 0], [length / 9 + 0.021, 0.158, 6.19], rot)
      m.box(
        terracotta,
        [x * sign, 4.76 - x * slope + 0.081, 0],
        [length / 9, 0.027, 6.18],
        [0, 0, -sign * (angle - 0.12)],
      )
    }
    for (const z of [-3.1, 3.1]) {
      m.box(oak, [sign * 1.88, middle - 0.083, z], [length + 0.08, 0.235, 0.13], rot)
      m.box(ivory, [sign * 1.88, middle - 0.04, z], [length + 0.1, 0.052, 0.143], rot)
    }
    m.box(bark, [sign * 2.99, 1.22, 3.42], [0.15, 2.42, 0.15])
    m.box(oak, [sign * 2.99, 0.19, 3.42], [0.24, 0.3, 0.24])
    m.box(bark, [sign * 2.73, 2.12, 3.42], [0.11, 0.78, 0.11], [0, 0, (sign * Math.PI) / 4])
  }
  m.box(bark, [0, 2.39, 3.42], [6.8, 0.14, 0.19])
  m.box(terracotta, [0, 2.56, 3.16], [6.94, 0.15, 1.5], [0.16, 0, 0])
  for (let i = -7; i <= 7; i++) {
    m.box(0xd97550, [i * 0.475, 2.64, 3.16], [0.046, 0.04, 1.51], [0.16, 0, 0])
  }
  m.rod(terracotta, [0, 4.77, -3.24], [0, 4.77, 3.24], 0.154, 0.154, 10)
  m.box(oak, [0, 4.46, 0], [0.18, 0.21, 5.87])
  for (const z of [-1.53, 0, 1.53]) {
    m.box(oak, [0, 2.74, z], [6.39, 0.175, 0.15])
    m.box(oak, [0, 3.56, z], [0.113, 1.56, 0.113])
    for (const sign of [-1, 1]) {
      m.box(oak, [sign * 1.49, 3.58, z], [3.5, 0.15, 0.15], [0, 0, -sign * angle])
    }
  }
  m.box(0x936553, [1.85, 4.16, -1.25], [0.59, 1.83, 0.58])
  for (let i = 0; i < 5; i++) {
    m.box(0xad765d, [1.85, 4.05 + 0.19 * i, -1.25], [0.622, 0.054, 0.6])
  }
  m.box(bark, [1.85, 5.08, -1.25], [0.76, 0.17, 0.75])
  m.box(0x453538, [1.85, 5.176, -1.25], [0.54, 0.03, 0.54])
}

function inside(m: Model, luminous: Model) {
  m.box(0x357976, [0, 0.056, 0.36], [2.9, 0.012, 2.33])
  for (const s of [-1, 1]) {
    m.box(ivory, [0, 0.065, 0.36 + s * 1.02], [2.83, 0.009, 0.032])
    m.box(0xe08654, [0, 0.065, 0.36 + s * 0.925], [2.83, 0.009, 0.084])
    for (let i = -5; i <= 5; i++) {
      m.box(ivory, [i * 0.236, 0.071, 0.36 + s * 0.762], [0.092, 0.008, 0.092], [0, Math.PI / 4, 0])
    }
  }
  m.box(oak, [2.36, 0.322, -1.08], [1.22, 0.235, 2.32])
  m.box(ivory, [2.36, 0.51, -1.08], [1.18, 0.19, 2.28])
  m.at([2.36, 0, -1.08], 0, () => quilt(m))
  cushion(m, [2.36, 0.697, -1.92], -0.035, [0.91, 0.249, 0.46], 0xffefd2, 0xd1ac83)
  m.box(bark, [2.36, 0.472, 0.104], [1.25, 0.049, 0.052])
  m.box(bark, [-2.85, 0.625, 1.49], [0.45, 1.15, 1.24])
  for (let r = 0; r < 3; r++) {
    m.box(oak, [-2.765, 0.45 + r * 0.38, 1.49], [0.47, 0.057, 1.28])
    for (let i = 0; i < 10; i++) {
      const h = 0.23 + Math.sin(4 * i + r) * 0.046
      m.box(
        [green, pine, 0x8a4843, 0xb9ac6b, 0x446681][(i + 2 * r) % 5],
        [-2.615, 0.1 + 0.38 * r + h / 2, 0.956 + i * 0.116],
        [0.203, h, 0.11],
      )
    }
  }
  m.box(oak, [0, 0.786, -1.818], [2.16, 0.095, 0.877])
  for (const x of [-0.96, 0.96])
    for (const z of [-2.15, -1.5]) {
      m.box(bark, [x, 0.404, z], [0.11, 0.735, 0.11])
    }
  m.at([0.115, 0.841, -1.715], -0.146, () => {
    m.box(0xfff5d6, [0, 0, 0], [0.391, 0.012, 0.457])
  })
  fountainPen(m, [0.401, 0.835, -1.716], 0.21)
  book(m, [0.773, 0.835, -1.975], 0, green, 0.407, 0.31, 0.076)
  book(m, [0.774, 0.911, -1.93], 0.14, terracotta, 0.37, 0.28, 0.07)
  pottery(m, [0.729, 0.836, -1.586], 0x325b79, 0x713e23, true)
  budVase(m, [-0.423, 0.835, -2.042])
  deskLampBase(m, [-0.742, 0.834, -1.93])
  m.rod(brass, [-0.742, 0.894, -1.93], [-0.742, 1.427, -1.93], 0.029)
  luminous.rod(0xffd47f, [-0.742, 1.184, -1.93], [-0.742, 1.454, -1.93], 0.251, 0.14, 12)
  m.rod(brass, [-0.742, 1.169, -1.93], [-0.742, 1.189, -1.93], 0.256, 0.256, 12)
  m.rod(brass, [-0.742, 1.446, -1.93], [-0.742, 1.468, -1.93], 0.144, 0.144, 12)
  m.box(oak, [0, 1.793, -2.287], [1.17, 0.81, 0.068])
  m.box(ivory, [0, 1.793, -2.249], [1.09, 0.724, 0.017])
  for (const s of [-1, 1]) {
    m.box(bark, [s * 0.554, 1.793, -2.244], [0.032, 0.774, 0.035])
    m.box(bark, [0, 1.793 + s * 0.375, -2.244], [1.11, 0.028, 0.035])
  }
}

export function* buildCabin(camp: Model, light: Model) {
  yield* shell(camp)
  yield
  camp.at(cabin, 0, () => roof(camp))
  yield
  camp.at(cabin, 0, () => {
    light.at(cabin, 0, () => inside(camp, light))
  })
  const leaf = new Model(true)
  leaf.box(bark, [0.72, 1.105, 0], [1.43, 2.12, 0.104])
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      leaf.box(i % 2 ? 0x48847c : 0x417e76, [0.137 + i * 0.194, 1.11, 0.055 * s], [0.185, 2.01, 0.026])
    }
    for (const y of [0.304, 1.879]) leaf.box(green, [0.72, y, s * 0.077], [1.42, 0.135, 0.055])
    leaf.box(0x345655, [1.198, 1.089, s * 0.087], [0.125, 0.272, 0.032])
    leaf.stone(brass, [1.198, 1.11, s * 0.151], [0.075, 0.075, 0.089])
    leaf.rod(brass, [0.72, 1.477, s * 0.067], [0.72, 1.477, s * 0.109], 0.23, 0.23, 16)
    leaf.rod(iron, [0.72, 1.477, s * 0.106], [0.72, 1.477, s * 0.114], 0.174, 0.174, 16)
  }
  return leaf
}
