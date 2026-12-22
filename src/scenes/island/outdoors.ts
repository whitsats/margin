import { offsetPoint, type ContactShadows } from '../../core/shade'
import { Color } from 'three'
import type { CraftModel } from '../../core/surface'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'

export const fireBase: Point = [-12.75, 11.5, 7.15]
export const radioBase: Point = [-10, 11.5, 6.6]
export const scope: Point = [4, 24.523, -34]
export const scopeYaw = 2.72
export const seats: { position: Point; yaw: number }[] = [
  { position: [-14, 11.5, 0], yaw: Math.PI * 0.5 },
  { position: [7.5, 24.523, -33.3], yaw: 2.12 },
]
export const posts: Point[] = [
  [-15.7, 14.84, 4.65],
  [-11.6, 14.74, 10.7],
]

function fireplace(m: CraftModel) {
  m.rod(0x574036, [0, -0.046, 0], [0, 0.018, 0], 0.82, 0.782, 16)
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * i) / 7
    const r = 0.77 + Math.cos(i * 4) * 0.052
    const color = [0xa48a74, 0x796863, 0x988e81, 0x8c7763][i % 4]
    const width = 0.2 + 0.019 * Math.cos(i * 5),
      depth = 0.203 + 0.027 * Math.sin(i * 2)
    const height = 0.179 + 0.047 * Math.sin(i)
    const round = (s: number) => Math.sign(s) * Math.abs(s) ** 0.76
    // A worn, flattened fieldstone with a darkened face towards the fire.
    m.at([Math.sin(a) * r, 0.089, Math.cos(a) * r], a, () => {
      m.patch(
        22,
        13,
        (u, v) => {
          const t = 2 * Math.PI * u,
            b = (v - 0.5) * 3.136
          const sy = round(Math.sin(b))
          const bulge = round(Math.cos(b)) * (1 + 0.059 * Math.sin(i + t * 3 + b) + 0.046 * Math.cos(t * 5 - i))
          const x = round(Math.sin(t)) * bulge,
            z = round(Math.cos(t)) * bulge
          const y = sy + 0.143 * x * Math.sin(2 * i) + 0.088 * z + 0.053 * Math.sin(t * 4 + i) * bulge
          const tone = 0.74 + 0.22 * sy + 0.17 * z + 0.064 * Math.cos(t * 8 + b * 6)
          return [[width * x, height * y, depth * z], new Color(color).multiplyScalar(tone)]
        },
        true,
        color,
      )
    })
  }
  m.tube(0x473431, [0, 0.04, 0], 0.638, 0.655, 0.055, 21)
  for (let i = 0; i < 25; i++) {
    const r = 0.24 + (i % 4) * 0.095,
      a = i * 2.4
    m.lump(
      i % 3 ? 0x332825 : 0x735145,
      [r * Math.sin(a), 0.084, r * Math.cos(a)],
      [0.1, 0.062, 0.068],
      [0.12, a, 0.21],
      1,
    )
  }
}

export function placeBench(
  m: Model,
  shade: ContactShadows,
  position: Point,
  yaw: number,
  floor?: (x: number, z: number) => number,
) {
  shade.add(position, 1.16, 0.515, 0.49, yaw, false, floor)
  m.at(position, yaw, () => buildBench(m, shade, position, yaw, floor))
}

function buildBench(
  m: Model,
  shade: ContactShadows,
  position: Point,
  yaw: number,
  floor?: (x: number, z: number) => number,
) {
  for (const s of [-1, 1]) {
    m.box(iron, [s * 0.82, 0.364, 0], [0.095, 0.1, 0.622])
    m.box(iron, [s * 0.82, 0.536, 0.31], [0.086, 1.12, 0.086], [0.136, 0, 0])
    m.box(iron, [s * 0.82, 0.195, -0.228], [0.09, 0.427, 0.09], [0.115, 0, 0])
    m.box(oak, [s * 0.854, 0.69, 0], [0.114, 0.067, 0.69])
    m.curve(
      iron,
      [
        [s * 0.854, 0.658, -0.282],
        [s * 0.854, 0.633, -0.232],
        [s * 0.834, 0.494, -0.157],
        [s * 0.82, 0.372, -0.094],
      ],
      0.026,
      10,
    )
    m.curve(
      iron,
      [
        [s * 0.82, 0.237, -0.234],
        [s * 0.82, 0.32, 0.024],
        [s * 0.82, 0.217, 0.263],
      ],
      0.022,
      10,
    )
    for (const z of [-0.251, 0.24]) {
      m.box(iron, [s * 0.82, 0.014, z], [0.158, 0.031, 0.158])
      shade.foot(offsetPoint(position, yaw, s * 0.82, z), 0.079, 0.079, 0.165, 0.67, yaw, false, floor)
    }
    for (const z of [-0.264, 0.253]) m.tube(0xbd8545, [s * 0.854, 0.725, z], 0.016, 0.018, 0.007, 12)
    for (const z of [-0.213, -0.035, 0.143]) m.tube(0x75452b, [s * 0.946, 0.501, z], 0.012, 0.014, 0.006, 10)
  }
  for (let i = 0; i < 3; i++) {
    m.box(i === 1 ? pine : 0xc78049, [0, 0.457, (i - 1) * 0.178 - 0.035], [2.13, 0.088, 0.166])
    m.box(i === 0 ? oak : pine, [0, 0.67 + i * 0.178, 0.236 + i * 0.025], [2.13, 0.158, 0.077], [0.136, 0, 0])
    for (const s of [-1, 1]) {
      m.rod(
        brass,
        [s * 0.82, 0.67 + i * 0.178, 0.206 + i * 0.025],
        [s * 0.82, 0.67 + i * 0.178, 0.188 + i * 0.025],
        0.018,
      )
    }
  }
}

export function placeRadio(m: Model, shade: ContactShadows, position: Point, yaw: number) {
  m.at(position, yaw, () => buildRadio(m))
  shade.foot(position, 0.477, 0.368, 0.28, 0.56, yaw)
  shade.add(offsetPoint(position, yaw, 0, 0, 0.71), 0.387, 0.207, 0.56, yaw)
}

function buildRadio(m: Model) {
  m.box(bark, [0, 0.34, 0], [0.93, 0.641, 0.64])
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      m.box(j % 2 ? pine : 0xc78049, [0, 0.131 + j * 0.151, s * 0.324], [0.756, 0.144, 0.04])
    for (const x of [-0.426, 0.426]) {
      for (const y of [0.1, 0.59]) m.rod(iron, [x, y, s * 0.372], [x, y, s * 0.387], 0.019, 0.016, 8)
    }
  }
  for (let i = 0; i < 5; i++) {
    m.box(i % 2 ? 0xbc7a46 : 0xd58c4f, [0, 0.085 + 0.126 * i, 0], [0.96, 0.119, 0.69])
  }
  for (const s of [-1, 1]) {
    m.box(oak, [s * 0.422, 0.346, 0], [0.107, 0.68, 0.758])
    m.box(bark, [s * 0.243, 0.73, 0], [0.076, 0.12, 0.195])
    m.box(iron, [s * 0.2, 1.226, -0.01], [0.028, 0.198, 0.029])
  }
  m.box(pine, [0, 0.677, 0], [0.987, 0.067, 0.721])
  m.rod(iron, [0.293, 1.161, -0.082], [0.293, 1.245, -0.082], 0.025)
  m.rod(0x869287, [0.293, 1.238, -0.082], [0.377, 1.509, -0.13], 0.009, 0.008)
  m.rod(0xdcc796, [0.377, 1.509, -0.13], [0.462, 1.783, -0.178], 0.0067, 0.0058)
  m.lump(brass, [0.462, 1.783, -0.178], [0.012, 0.015, 0.012], undefined, 1)
  for (const side of [-1, 1]) {
    m.rod(brass, [side * 0.31, 0.993, 0.175], [side * 0.31, 0.993, 0.191], 0.007)
    for (let i = 0; i < 2; i++) m.box(0x946536, [side * 0.198, 1.259 + 0.034 * i, -0.01], [0.034, 0.015, 0.037])
  }
  m.box(0x326761, [0, 0.982, 0], [0.707, 0.409, 0.296])
  m.box(0x53877b, [0, 0.982, 0], [0.691, 0.445, 0.244])
  m.box(0xffdda0, [0, 0.978, 0.156], [0.65, 0.348, 0.04])
  m.box(iron, [-0.136, 0.978, 0.178], [0.323, 0.275, 0.011])
  for (let k = 0; k < 19; k++) m.box(0x987249, [-0.282 + k * 0.016, 0.978, 0.184], [0.005, 0.26, 0.005])
  for (const s of [-1, 1]) {
    m.box(0x915637, [0, 0.982 + s * 0.169, 0.179], [0.639, 0.009, 0.008])
    m.box(brass, [0.181, 1.048 + s * 0.048, 0.184], [0.227, 0.008, 0.016])
    m.box(brass, [s * 0.29, 0.822, 0.005], [0.034, 0.042, 0.311])
    m.rod(brass, [s * 0.198, 1.185, -0.01], [s * 0.198, 1.219, -0.01], 0.024)
  }
  for (let i = 0; i < 8; i++) {
    m.box(pine, [-0.136, 0.861 + i * 0.034, 0.188], [0.317, 0.013, 0.015])
  }
  m.box(iron, [0.181, 1.048, 0.182], [0.218, 0.089, 0.015])
  for (let i = 0; i < 11; i++) {
    m.box(0xffedbf, [0.09 + 0.018 * i, 1.04, 0.192], [0.006, i % 2 ? 0.023 : 0.042, 0.006])
  }
  m.box(0x956336, [0.177, 1.126, 0.176], [0.134, 0.024, 0.008])
  for (let j = 0; j < 5; j++)
    m.box(brass, [0.143 + 0.017 * j, 1.126, 0.181], [0.008, 0.009 + 0.004 * Math.sin(j), 0.003])
  m.box(0xdf6248, [0.162, 1.048, 0.2], [0.01, 0.082, 0.006])
  for (const x of [0.121, 0.238]) {
    m.rod(iron, [x, 0.915, 0.171], [x, 0.915, 0.219], 0.046, 0.044, 12)
    m.rod(brass, [x, 0.915, 0.217], [x, 0.915, 0.231], 0.031, 0.031, 18)
    m.rod(0x684231, [x, 0.924, 0.232], [x + 0.013, 0.941, 0.232], 0.0035)
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.44
      m.box(
        0x693e27,
        [x + 0.054 * Math.sin(a), 0.915 + 0.054 * Math.cos(a), 0.177],
        [0.003, 0.008, 0.004],
        [0, 0, -a],
      )
    }
  }
  m.curve(
    bark,
    [
      [-0.2, 1.313, -0.01],
      [-0.18, 1.352, -0.01],
      [0, 1.362, -0.01],
      [0.18, 1.352, -0.01],
      [0.2, 1.313, -0.01],
    ],
    0.021,
    18,
  )
  for (let k = 0; k < 9; k++)
    m.rod(0x8f5338, [-0.128 + 0.03 * k, 1.36, -0.011], [-0.112 + 0.03 * k, 1.36, -0.011], 0.023)
  m.rod(iron, [0.237, 1.172, -0.071], [0.486, 1.679, -0.137], 0.009, 0.005)
  m.stone(brass, [0.486, 1.679, -0.137], [0.023, 0.023, 0.023])
}

export function placeTelescope(m: Model, shade: ContactShadows, position: Point, yaw: number, elevation = -0.207) {
  m.at(position, yaw, () => buildTelescope(m, elevation))
  shade.add(position, 0.53, 0.53, 0.26, 0, true)
  for (let i = 0; i < 3; i++)
    shade.foot(offsetPoint(position, yaw + (i * Math.PI * 2) / 3, 0, -0.565), 0.048, 0.048, 0.14, 0.66, 0, true)
}

function buildTelescope(m: Model, elevation: number) {
  for (let i = 0; i < 3; i++) {
    m.at([0, 0, 0], (i * Math.PI * 2) / 3, () => {
      m.rod(oak, [0, 0.008, -0.565], [0, 1.12, -0.051], 0.035, 0.08)
      m.rod(brass, [0, 0.007, -0.565], [0, 0.136, -0.506], 0.048, 0.052)
      m.rod(brass, [0, 0.726, -0.233], [0, 0.805, -0.196], 0.075, 0.078)
      m.rod(iron, [0, 0.495, -0.329], [0, 0.385, 0], 0.018)
    })
  }
  m.rod(iron, [0, 1.038, 0], [0, 1.23, 0], 0.152, 0.147, 12)
  m.rod(brass, [0, 1.174, 0], [0, 1.402, 0], 0.095)
  m.rod(brass, [-0.187, 1.432, 0], [0.187, 1.432, 0], 0.089, 0.089, 12)
  const barrel = (from: number, to: number, radius: number, color: number) =>
    m.rod(color, [0, 1.444 + from * elevation, -from], [0, 1.444 + to * elevation, -to], radius, radius, 28)
  barrel(-0.353, 0.566, 0.123, 0xd59a4d)
  barrel(-0.389, -0.285, 0.13, iron)
  barrel(-0.522, -0.38, 0.081, brass)
  barrel(-0.614, -0.506, 0.069, iron)
  barrel(-0.623, -0.601, 0.049, brass)
  barrel(-0.626, -0.594, 0.041, 0x337d8a)
  barrel(0.293, 0.514, 0.134, brass)
  barrel(0.446, 0.603, 0.157, iron)
  barrel(0.571, 0.623, 0.164, brass)
  barrel(0.614, 0.629, 0.136, 0x235261)
  for (const z of [-0.254, 0.194, 0.238, 0.273]) barrel(z, z + 0.013, 0.13, 0xf2c17b)
  for (const z of [-0.586, -0.556, -0.53]) barrel(z, z + 0.009, 0.073, 0x536166)
  for (const s of [-1, 1]) {
    m.rod(iron, [s * 0.175, 1.432, 0], [s * 0.214, 1.432, 0], 0.101, 0.101, 20)
    m.rod(brass, [s * 0.213, 1.432, 0], [s * 0.232, 1.432, 0], 0.062, 0.062, 16)
    m.rod(iron, [s * 0.23, 1.432, 0], [s * 0.242, 1.432, 0], 0.034, 0.033, 8)
  }
  m.lump(0x91d4cb, [-0.014, 1.455 - 0.629 * elevation, 0.63], [0.013, 0.008, 0.005], undefined, 2)
  m.lump(0x79baca, [0.046, 1.489 + 0.632 * elevation, -0.63], [0.034, 0.019, 0.012], [0, 0, 0.44], 2)
}

function stringLights(m: Model, bulbs: Model) {
  const lights: number[] = []
  for (const [x, y, z] of posts) {
    m.rod(oak, [x, 11.46, z], [x, y + 0.11, z], 0.084, 0.065)
    m.rod(iron, [x, y - 0.051, z], [x, y + 0.028, z], 0.078)
    m.rod(brass, [x, y + 0.087, z], [x, y + 0.136, z], 0.071)
  }
  function span(start: Point, end: Point, count: number, sag: number) {
    let last = start
    for (let j = 1; j <= count; j++) {
      const t = j / count
      const x = start[0] * (1 - t) + end[0] * t
      const y = start[1] * (1 - t) + end[1] * t - 4 * sag * t * (1 - t)
      const z = start[2] * (1 - t) + end[2] * t
      m.rod(iron, last, [x, y, z], 0.01, 0.01, 5)
      last = [x, y, z]
      if (j === count) break
      m.rod(iron, [x, y, z], [x, y - 0.095, z], 0.018, 0.037, 5)
      bulbs.stone(j % 3 ? 0xffde93 : 0xffaf62, [x, y - 0.144, z], [0.067, 0.094, 0.067], j)
      lights.push(x, y - 0.144, z)
    }
  }
  span([-11, 14.03, 4.42], posts[0], 8, 0.31)
  span(posts[0], posts[1], 12, 0.491)
  span(posts[1], [-5.01, 14.03, 4.42], 14, 0.348)
  return lights
}

export function* buildOutdoors(m: CraftModel, bulbs: Model, shade: ContactShadows) {
  m.at(fireBase, 0, () => fireplace(m))
  shade.foot(fireBase, 0.805, 0.805, 0.46, 0.6, 0, true)
  for (const [x, , z] of posts) shade.foot([x, 11.5, z], 0.084, 0.084, 0.18, 0.54, 0, true)
  yield
  placeRadio(m, shade, radioBase, -0.81)
  yield
  placeTelescope(m, shade, scope, scopeYaw)
  for (const { position, yaw } of seats) {
    yield
    placeBench(m, shade, position, yaw)
  }
  yield
  return stringLights(m, bulbs)
}
