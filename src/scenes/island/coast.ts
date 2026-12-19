import * as T from 'three'
import { Batch, random, type XYZ } from '../../core/shapes'

export function seascape(scene: T.Scene) {
  const rnd = random(501)
  const cliffs = new Batch()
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
    [149, -25, 54, 24],
    [126, 112, 22, 21],
    [14, 152, 68, 29],
    [-68, 105, 15, 13],
  ]
  for (const [x, z, s, h] of stacks) {
    for (let j = 0; j < 7; j++) {
      const size = 1 - j * 0.08,
        a = j * 2.4,
        u = x + Math.cos(a) * j * 0.23 * s,
        v = z + Math.sin(a) * j * 0.25 * s
      const top = h * size * (0.78 + rnd() * 0.28)
      const r = s * size
      cliffs.lump(0x536573, [u, -0.9, v], [r, top, r * 0.8], [0.14, a, 0.17], 1, 0.34)
      cliffs.lump(0x466c5a, [u, top * 0.47, v], [r * 0.72, top * 0.55, r * 0.53], [0.13, a, 0.12], 1, 0.2)
      for (let i = 0; i < 7; i++) {
        const px = u + r * (rnd() - 0.5) * 0.7,
          pz = v + r * (rnd() - 0.5) * 0.57
        cliffs.tube(0x2c5e53, [px, top * 0.88, pz], 0, 0.52 + rnd() * 0.75, top * 0.38 + 1.7, 5)
      }
    }
  }
  cliffs.build(scene, false)

  const boats = [
    [-34, -74, 1.23],
    [-88, -61, 0.66],
    [-78, 19, 0.84],
    [-20, 108, 1],
    [91, -81, 0.7],
  ].map(([x, z, s], i) => {
    const b = new Batch()
    b.lump(0x6e3c2a, [0, 0.19, 0], [3.3, 0.6, 1.28], [0, 0, 0], 1)
    b.box(0xf7e9ba, [0, 0.67, 0], [4.9, 0.14, 1.22])
    b.rod(0x885333, [0, 0.5, 0], [0, 8.6, 0], 0.056)
    b.face(0xfffbdb, [-0.09, 8, 0], [-2.4, 1.24, 0], [-0.09, 1.17, 0.36])
    b.face(0xfff5ce, [0.1, 7.42, 0], [0.1, 1.36, 0.24], [2.73, 1.45, 0])
    b.face(0xe46436, [0, 8.6, 0], [-1.34, 8.31, 0], [0, 8, 0])
    const m = b.build(scene, false, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    m.scale.setScalar(s)
    m.position.set(x, 0, z)
    m.rotation.y = 0.12 + i * 0.37
    return m
  })
  const wingPoints: XYZ[] = [
    [0, 0, 0.14],
    [0.52, 0.32, 0],
    [0.32, 0.15, -0.16],
    [0.32, 0.15, -0.16],
    [0.52, 0.32, 0],
    [1.05, 0.09, -0.18],
    [0, -0.06, -0.31],
    [0, 0, 0.14],
    [0.32, 0.15, -0.16],
  ]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(wingPoints.flat(), 3))
  const wings = new T.MeshBasicMaterial({ color: 0x344c54, side: T.DoubleSide })
  const flock = Array.from({ length: 12 }, (_, i) => {
    const body = new T.Group(),
      left = new T.Mesh(g, wings),
      right = new T.Mesh(g, wings)
    left.scale.x = -1
    body.add(left, right)
    scene.add(body)
    const v = 0.72 + rnd() * 0.4
    body.scale.setScalar(v)
    return { body, left, right, i, phase: rnd() * 6 }
  })
  return (time: number) => {
    boats.forEach((b, i) => {
      b.position.y = 0.11 * Math.sin(time * 1.03 + i * 9)
      b.rotation.z = 0.064 * Math.sin(time * 0.92 + i)
    })
    for (const { body, left, right, i, phase } of flock) {
      const t = phase + time * 0.076
      const high = i < 6
      body.position.set(
        (high ? -30 : -55) + Math.sin(t) * 12,
        (high ? 33 : 13) + Math.sin(phase * 11) * 4 + Math.cos(t * 2),
        (high ? -68 : 8) + Math.cos(t) * 19,
      )
      body.rotation.y = -t + Math.PI * 0.5
      body.rotation.z = 0.17 * Math.sin(t * 3.2)
      left.rotation.z = 0.26 * Math.sin(time * 4 + phase) * Math.max(0, Math.sin(t * 6))
      right.rotation.z = -left.rotation.z
    }
  }
}
