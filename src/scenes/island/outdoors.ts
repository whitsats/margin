import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'

export const fireBase: Point = [-12.75, 11.5, 7.15]
export const radioBase: Point = [-10, 11.5, 6.6]
export const scope: Point = [4, 24.5, -34]
export const scopeYaw = 2.72
export const seats: { position: Point; yaw: number }[] = [
  { position: [-14, 11.5, 0], yaw: Math.PI * 0.5 },
  { position: [7.5, 24.5, -33.3], yaw: 2.53 },
]
export const posts: Point[] = [
  [-15.7, 14.84, 4.65],
  [-11.6, 14.74, 10.7],
]

function fireplace(m: Model) {
  m.rod(0x574036, [0, -0.046, 0], [0, 0.018, 0], 0.82, 0.782, 16)
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * i) / 7
    const r = 0.77 + Math.cos(i * 4) * 0.02
    m.stone(
      [0xa48a74, 0x796863, 0x988e81, 0x8c7763][i % 4],
      [Math.sin(a) * r, 0.095, Math.cos(a) * r],
      [0.23, 0.2 + 0.035 * Math.sin(i), 0.196],
      a * 3,
    )
  }
  for (let i = 0; i < 3; i++) {
    m.at([0, 0.126 + i * 0.087, 0], (i * Math.PI) / 3, () => {
      m.rod(bark, [-0.58, 0, 0], [0.58, 0, 0], 0.108, 0.105)
      for (const s of [-1, 1]) {
        m.rod(pine, [0.577 * s, 0, 0], [0.594 * s, 0, 0], 0.092)
        m.rod(oak, [0.592 * s, 0, 0], [0.598 * s, 0, 0], 0.065)
      }
    })
  }
}

export function buildBench(m: Model) {
  for (const s of [-1, 1]) {
    m.box(iron, [s * 0.82, 0.364, 0], [0.095, 0.1, 0.622])
    m.box(iron, [s * 0.82, 0.536, 0.31], [0.086, 1.12, 0.086], [0.136, 0, 0])
    m.box(iron, [s * 0.82, 0.195, -0.228], [0.09, 0.427, 0.09], [0.115, 0, 0])
    m.box(oak, [s * 0.854, 0.69, 0], [0.114, 0.067, 0.69])
    m.box(iron, [s * 0.854, 0.558, -0.223], [0.047, 0.261, 0.051])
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

export function buildRadio(m: Model) {
  m.box(bark, [0, 0.34, 0], [0.93, 0.641, 0.64])
  for (let i = 0; i < 5; i++) {
    m.box(i % 2 ? 0xbc7a46 : 0xd58c4f, [0, 0.085 + 0.126 * i, 0], [0.96, 0.119, 0.69])
  }
  for (const s of [-1, 1]) {
    m.box(oak, [s * 0.422, 0.346, 0], [0.107, 0.68, 0.758])
    m.box(bark, [s * 0.243, 0.73, 0], [0.076, 0.12, 0.195])
    m.box(iron, [s * 0.2, 1.226, -0.01], [0.028, 0.198, 0.029])
  }
  m.box(pine, [0, 0.677, 0], [0.987, 0.067, 0.721])
  m.box(0x326761, [0, 0.982, 0], [0.707, 0.409, 0.296])
  m.box(0x53877b, [0, 0.982, 0], [0.691, 0.445, 0.244])
  m.box(0xffdda0, [0, 0.978, 0.156], [0.65, 0.348, 0.04])
  m.box(iron, [-0.136, 0.978, 0.178], [0.323, 0.275, 0.011])
  for (let i = 0; i < 8; i++) {
    m.box(pine, [-0.136, 0.861 + i * 0.034, 0.188], [0.317, 0.013, 0.015])
  }
  m.box(iron, [0.181, 1.048, 0.182], [0.218, 0.089, 0.015])
  for (let i = 0; i < 11; i++) {
    m.box(0xffedbf, [0.09 + 0.018 * i, 1.04, 0.192], [0.006, i % 2 ? 0.023 : 0.042, 0.006])
  }
  m.box(0xdf6248, [0.162, 1.048, 0.2], [0.01, 0.082, 0.006])
  for (const x of [0.121, 0.238]) {
    m.rod(iron, [x, 0.915, 0.171], [x, 0.915, 0.219], 0.046, 0.044, 12)
    m.rod(brass, [x, 0.915, 0.217], [x, 0.915, 0.231], 0.031)
  }
  m.rod(bark, [-0.215, 1.328, -0.01], [0.215, 1.328, -0.01], 0.024)
  m.rod(iron, [0.237, 1.172, -0.071], [0.486, 1.679, -0.137], 0.009, 0.005)
  m.stone(brass, [0.486, 1.679, -0.137], [0.023, 0.023, 0.023])
}

export function buildTelescope(m: Model) {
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
    m.rod(color, [0, 1.444 - from * 0.207, -from], [0, 1.444 - to * 0.207, -to], radius, radius, 16)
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

export function buildOutdoors(m: Model, bulbs: Model) {
  m.at(fireBase, 0, () => fireplace(m))
  m.at(radioBase, -0.81, () => buildRadio(m))
  m.at(scope, scopeYaw, () => buildTelescope(m))
  for (const { position, yaw } of seats) m.at(position, yaw, () => buildBench(m))
  return stringLights(m, bulbs)
}
