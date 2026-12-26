import * as T from 'three'
import { haloDots } from '../../core/halo'
import { bark, brass, iron, oak, type Point } from '../../core/model'
import { flower, leaf } from '../../core/props'
import { random } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { buildMapleLeafGeo } from '../courtyard/maple'
import type { Site } from './site'

export function clearing(site: Site) {
  const { frame, place } = site
  const rng = random(3375)
  const m = new CraftModel({ woods: new Set([bark, oak]), weaves: new Set([0x396369, 0xc58d4c]) })
  const winter = place === 'station',
    autumn = place === 'courtyard',
    hay = place === 'highland'
  const frond = winter ? 0x30554e : hay ? 0x80933f : autumn ? 0x728434 : 0x607851

  // Small, irregular groups frame the clearing, leaving the approach open.
  for (let i = 0; i < 55; i++) {
    const a = (rng() - 0.5) * 4.26
    const d = 0.95 + 1.32 * rng()
    const x = Math.sin(a) * d,
      z = -Math.cos(a) * d
    const p: Point = [x, site.floor(x, z) - 0.013, z]
    if (i % 6 === 0) {
      const r = 0.12 + 0.21 * rng()
      m.lump(winter ? 0xb7cee0 : 0x807568, p, [r, r * 0.62, r * 0.84], [0.18, i, 0.06], 1)
    }
    if (winter && i % 3) continue
    for (let j = 0; j < 8; j++) {
      const tint = j % 3 ? frond : winter ? 0x668275 : 0xa1a33e
      leaf(m, tint, p, j * 2.4 + i, 0.102 + 0.21 * rng(), 0.1 + 0.29 * rng(), 0.022 + 0.035 * rng())
    }
    if (i % 3 === 0 || winter) {
      const top: Point = [x + 0.09, p[1] + 0.32 + rng() * 0.312, z]
      m.rod(winter ? bark : frond, p, top, 0.009, 0.004)
      if (winter || autumn) {
        for (let j = 0; j < 6; j++) {
          const berry: Point = [
            x + 0.089 + Math.sin(j * 2.4) * 0.04,
            top[1] - j * 0.027,
            z + 0.04 * Math.cos(j * 2.4),
          ]
          m.rod(bark, [x + 0.08, berry[1] - 0.032, z], berry, 0.003)
          m.lump(0xc0381b, berry, [0.025, 0.03, 0.025], undefined, 1)
          leaf(m, frond, [x + 0.045, p[1] + 0.18, z], j * 2.4, 0.129, 0.23 * rng(), 0.035)
        }
      } else flower(m, top, 0.076, i % 2 ? 0xfdf0c7 : hay ? 0x9064b6 : 0xe6b055, rng() * 6)
    }
  }

  let lamp: T.PointLight | undefined
  if (winter) {
    const x = -0.94,
      z = -0.28
    const h = site.foot(x, z, 0.25)
    m.rod(bark, [x, h, z], [x, 0.437, z], 0.073, 0.074, 10)
    m.tube(iron, [x, 0.436, z], 0.119, 0.125, 0.064, 10)
    const bulb = new T.Mesh(
      new T.CylinderGeometry(0.076, 0.087, 0.21, 12),
      new T.MeshBasicMaterial({ color: 0xffdb85 }),
    )
    bulb.position.set(x, 0.569, z)
    for (let j = 0; j < 5; j++) {
      const a = j * 1.2566
      m.rod(
        iron,
        [x + 0.083 * Math.sin(a), 0.464, z + 0.083 * Math.cos(a)],
        [x + 0.08 * Math.sin(a), 0.674, z + 0.08 * Math.cos(a)],
        0.005,
      )
    }
    m.tube(iron, [x, 0.697, z], 0.056, 0.138, 0.073, 12)
    m.lump(0xeaf6ff, [x, 0.747, z], [0.112, 0.044, 0.115], undefined, 2)
    m.curve(
      brass,
      [
        [x - 0.087, 0.693, z],
        [x - 0.084, 0.824, z],
        [x, 0.878, z],
        [x + 0.084, 0.824, z],
        [x + 0.087, 0.693, z],
      ],
      0.006,
    )
    lamp = new T.PointLight(0xffc184, 1, 3.5)
    lamp.position.copy(bulb.position)
    frame.add(lamp, bulb, haloDots(bulb.position.toArray(), 0.89, 0xffab48))
  } else if (autumn) {
    const maple = new T.InstancedMesh(
      buildMapleLeafGeo(),
      new T.MeshLambertMaterial({
        side: T.DoubleSide,
        vertexColors: true,
      }),
      103,
    )
    const pose = new T.Object3D(),
      tint = new T.Color()
    maple.receiveShadow = true
    for (let i = 0; i < maple.count; i++) {
      const a = rng() * 6.28,
        r = 0.37 + rng() ** 1.6 * 1.08
      const x = r * Math.sin(a),
        z = r * Math.cos(a)
      const h = site.floor(x, z)
      pose.position.set(x, h + 0.009 + 0.011 * rng(), z)
      pose.rotation.set(0.14 * rng(), a + i, 0.12 * rng())
      pose.scale.setScalar(0.52 + 0.63 * rng())
      pose.updateMatrix()
      maple.setMatrixAt(i, pose.matrix)
      maple.setColorAt(i, tint.set([0xa13914, 0xe86318, 0xffaa27, 0xa82512][i % 4]))
    }
    frame.add(maple)
  } else if (hay) {
    let prev: Point | undefined
    for (let i = 0; i < 4; i++) {
      const x = i * 1.29 - 2.02,
        z = -1.36 - 0.18 * i
      const h = site.foot(x, z, 0.25, 0.23)
      const tip: Point = [x, h + 0.91, z]
      m.rod(oak, [x, h - 0.08, z], tip, 0.073, 0.06, 7)
      for (const d of [0.19, 0.52]) {
        if (prev) m.rod(bark, [prev[0], prev[1] - d, prev[2]], [x, tip[1] - d, z], 0.042)
        m.tube(0xc58d4c, [x, tip[1] - d, z], 0.079, 0.078, 0.064, 8)
      }
      prev = tip
    }
  } else {
    for (const [dx, dz, s] of [
      [-1.17, -0.32, 0.19],
      [-1.24, -0.047, 0.124],
      [1.18, 0.26, 0.145],
    ]) {
      const y = site.foot(dx, dz, s * 1.19)
      m.lump(0xc34f23, [dx, y + s, dz], [s, s, s], undefined, 2)
      m.tube(0xe8dfc1, [dx, y + s, dz], s * 1.01, s * 1.01, 0.49 * s, 20)
      m.tube(0x396369, [dx, y + 1.96 * s, dz], s * 0.3, s * 0.41, 0.19 * s)
    }
    for (let i = 0; i < 61; i++) {
      const x = rng() * 2 - 1,
        z = 0.55 + rng() * 0.54
      const r = 0.011 + 0.041 * rng()
      m.lump(
        i % 3 ? 0x9b8167 : 0xfde3bc,
        [x, site.floor(x, z) + r * 0.21, z],
        [r, r * 0.47, r * 0.8],
        [0.16, i, 0.14],
        1,
      )
    }
  }
  m.mount(frame)
  return (night: number) => {
    if (lamp) lamp.intensity = 0.14 + 0.78 * night
  }
}
