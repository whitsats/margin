import { seaLevel } from './surf'
import { flights } from '../../core/birds'
import * as T from 'three'
import { type XYZ } from '../../core/shapes'
import { Model, brass, iron } from '../../core/model'
import { offshore } from './islets'

export function* seascape(scene: T.Scene, leaves: T.Material, stone: T.MeshLambertMaterial) {
  const stacks = [
    [-103, -119, 21, 24],
    [-84, -133, 13, 11],
    [-65, -125, 6, 6],
    [-121, -103, 22, 13],
    [-154, -84, 18, 18],
    [-27, -154, 10, 8],
    [80, -163, 26, 21],
    [-145, 26, 25, 19],
    [-102, 54, 9, 10],
    [-126, 94, 25, 12],
    [154, -25, 45, 24],
    [126, 112, 22, 21],
    [14, 158, 52, 29],
    [-68, 105, 15, 13],
    [48, 119, 10, 12],
    [61, 125, 5, 5],
    [121, -3, 8, 10],
  ]
  yield* offshore(scene, stacks, leaves, stone)

  yield
  const boats = [
    [-34, -74, 1.23],
    [-88, -61, 0.66],
    [-78, 19, 0.84],
    [-35, 76, 1],
    [91, -81, 0.7],
  ].map(([x, z, s], i) => {
    const b = new Model(true)
    // Sheer line and caulked strakes follow the same tapered hull.
    const sidePoint = (u: number, v: number, side: number): XYZ => {
      const width = (1 - 0.88 * Math.pow(Math.abs(u), 2.4)) * (1 - 0.36 * Math.pow(1 - v, 2))
      return [u * (2.89 + 0.43 * v), -0.38 + v * (1.12 + 0.15 * u * u), side * width]
    }
    for (let j = 0; j < 24; j++) {
      const u = j / 12 - 1,
        v = (j + 1) / 12 - 1
      for (const side of [-1, 1]) {
        for (let h = 0; h < 7; h++) {
          const c = [0x832f26, 0xb8442e, 0x203944, 0x315861, 0x42757b, 0xffe3ad, 0x69392a][h]
          const a = sidePoint(u, h / 7, side),
            e = sidePoint(v, h / 7, side),
            f = sidePoint(v, (h + 1) / 7, side),
            d = sidePoint(u, (h + 1) / 7, side)
          b.face(c, a, e, d)
          b.face(c, e, f, d)
        }
        const deck = sidePoint(u, 1, side)
        b.rod(0xd2a675, deck, sidePoint(v, 1, side), 0.029)
        if (j % 4 === 0) b.rod(iron, deck, [deck[0], deck[1] + 0.29, deck[2]], 0.014)
      }
      const a = sidePoint(u, 1, -1),
        d = sidePoint(u, 1, 1),
        e = sidePoint(v, 1, -1),
        f = sidePoint(v, 1, 1)
      b.face(0xd69a60, a, e, d)
      b.face(0xd69a60, d, e, f)
    }
    b.box(0xffefd2, [-0.46, 0.951, 0], [1.27, 0.49, 1.015])
    b.box(0x983e2f, [-0.46, 1.193, 0], [1.41, 0.073, 1.13])
    for (const s of [-1, 1]) {
      b.rod(0x81482d, sidePoint(s, 0, 0), sidePoint(s, 1, 0), 0.126)
      const rail = Array.from({ length: 7 }, (_, k): XYZ => {
        const [a, h, d] = sidePoint(k / 3 - 1, 1, s)
        return [a, h + 0.29, d]
      })
      b.curve(0xeebf85, rail, 0.017, 24)
      for (let k = 0; k < 3; k++) b.box(0x305264, [-0.849 + k * 0.4, 0.96, s * 0.521], [0.29, 0.167, 0.037])
    }
    b.rod(iron, [-1.94, 0.76, 0.13], [-1.94, 1.02, 0.13], 0.024)
    b.tube(brass, [-1.94, 1.043, 0.13], 0.11, 0.134, 0.073)
    b.lump(0xe2753e, [-1.623, 0.868, 0.743], [0.181, 0.182, 0.179], undefined, 2)
    b.rod(0x885333, [0, 0.5, 0], [0, 8.6, 0], 0.048)
    b.rod(0x704034, [0, 1.23, 0], [-2.48, 1.23, 0], 0.04)
    b.rod(0x705448, [0, 7.98, 0], [2.9, 0.64, 0], 0.019)
    // Panels share a curved belly. A narrow warm seam catches the light.
    for (const side of [-1, 1]) {
      const lift = side < 0 ? 8.04 : 7.61
      const corner = (t: number): XYZ => [
        side * (0.08 + t * (side < 0 ? 2.34 : 2.57)),
        1.27 + 0.12 * t,
        0.07 + 0.48 * Math.sin(t * Math.PI),
      ]
      for (let j = 0; j < 9; j++) {
        b.face(
          j === 7 ? (side < 0 ? 0xcc623b : 0x468892) : side < 0 ? 0xfffbde : 0xffefc1,
          [side * 0.07, lift, 0],
          corner(j / 9),
          corner((j + 1) / 9),
        )
      }
    }
    b.face(0xd65c39, [0, 8.58, 0], [-1.31, 8.26, 0.11], [0, 8.1, 0])
    const m = b.build(scene, false, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    m.name = 'anchored-sailboat'
    m.scale.setScalar(s)
    m.position.set(x, 0, z)
    m.rotation.y = i === 0 ? 0.916 : 0.12 + i * 0.37
    return m
  })
  yield
  const gulls = flights(scene, true)
  const boatTarget = new T.Vector3()
  function update(time: number) {
    boats.forEach((b) => {
      const { x, z } = b.position
      const dx = Math.cos(b.rotation.y) * 1.6,
        dz = -Math.sin(b.rotation.y) * 1.6
      const fore = seaLevel(x + dx, z + dz, time),
        aft = seaLevel(x - dx, z - dz, time)
      b.position.y = seaLevel(x, z, time) * 0.6 + 0.2 * (fore + aft)
      b.rotation.z = (fore - aft) / 3.2
    })
    boatTarget.copy(boats[0].position)
    boatTarget.y += 5.27
    gulls.update(time)
  }
  update(0)
  // The moorings and headings are fixed. Store the inverse horizontal
  // transform once while the hull pitches and heaves with the swell.
  const moorings = boats.map(
    ({ position, rotation, scale }) =>
      new T.Vector4(position.x, position.z, Math.cos(rotation.y) / scale.x, -Math.sin(rotation.y) / scale.x),
  )
  return { update, boatTarget, moorings, gull: gulls.lead }
}
