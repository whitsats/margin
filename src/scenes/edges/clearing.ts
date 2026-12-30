import * as T from 'three'
import {
  addWinterberryTwig,
  archedLeaf,
  cuppedBloom,
  snowPillow,
  winterBarkWoods,
  winterBerryGlaze,
} from '../../core/botany'
import { haloDots } from '../../core/halo'
import { bark, brass, iron, oak, type Point } from '../../core/model'
import { random } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { buildMapleLeafGeo } from '../courtyard/maple'
import { addScallopShell } from '../island/bottle'
import type { Site } from './site'

export function clearing(site: Site) {
  const { frame, place } = site
  const rng = random(3375)
  const m = new CraftModel({
    woods: new Set([...winterBarkWoods, oak]),
    stones: new Set([0xb7cee0, 0x807568, 0x9b8167, 0x74766b, 0x9a9387]),
    weaves: new Set([0x396369, 0xc58d4c, 0xd8b470]),
    glaze: new Set([...winterBerryGlaze, 0xc34f23, 0x2d7b7e, 0xe66e37]),
  })
  const winter = place === 'station',
    autumn = place === 'courtyard',
    hay = place === 'highland'
  const frond = winter ? 0x2b5047 : hay ? 0x7b8f3e : autumn ? 0x6b7f33 : 0x5c764e

  // Curated natural groups frame the clearing, leaving the approach open.
  const count = winter ? 28 : 34
  for (let i = 0; i < count; i++) {
    const a = (rng() - 0.5) * 4.26
    const d = 0.98 + 1.32 * rng()
    const x = Math.sin(a) * d,
      z = -Math.cos(a) * d
    const p: Point = [x, site.floor(x, z) - 0.013, z]
    if (i % 5 === 0) {
      const r = 0.11 + 0.19 * rng()
      m.lump(winter ? 0x7a8999 : autumn ? 0x74766b : 0x807568, p, [r, r * 0.58, r * 0.84], [0.16, i, 0.06], 2)
      if (winter) snowPillow(m, [x, p[1] + r * 0.44, z], [r * 0.86, r * 0.24, r * 0.74], [0.06, i, 0.05])
    }
    if (winter) {
      if (i % 3 === 0) {
        const yaw = rng() * Math.PI * 2
        const reach = 0.12 + rng() * 0.16
        addWinterberryTwig(m, p, Math.cos(yaw) * reach, 0.28 + rng() * 0.26, Math.sin(yaw) * reach, rng, {
          dense: i % 6 === 0,
          snowCap: true,
          leaves: true,
          baseRadius: 0.0075,
        })
      }
      continue
    }
    for (let j = 0; j < 5; j++) {
      const tint = j % 3 ? frond : autumn ? 0x998e3b : 0x9aa442
      archedLeaf(m, tint, p, j * 2.399 + i, 0.12 + 0.18 * rng(), 0.09 + 0.22 * rng(), 0.02 + 0.022 * rng())
    }
    if (i % 3 === 0) {
      const yaw = rng() * Math.PI * 2
      const h = 0.26 + rng() * 0.24
      const leanX = Math.cos(yaw) * 0.06,
        leanZ = Math.sin(yaw) * 0.06
      const mid: Point = [x + leanX * 0.45, p[1] + h * 0.55, z + leanZ * 0.45]
      const top: Point = [x + leanX, p[1] + h, z + leanZ]
      if (autumn) {
        // Delicate autumn fern & russet dwarf-maple sprig instead of berries around the zen tray.
        m.rod(bark, p, mid, 0.006, 0.004, 4)
        m.rod(0x7c4e36, mid, top, 0.004, 0.0025, 4)
        for (let k = 0; k < 4; k++) {
          const f = 0.35 + k * 0.2
          const node: Point = [x + leanX * f, p[1] + h * f, z + leanZ * f]
          archedLeaf(
            m,
            [0xc94922, 0xe27d28, 0xa8321b, 0x878d3c][k],
            node,
            yaw + k * 1.95,
            0.095 + rng() * 0.04,
            0.03 + rng() * 0.04,
            0.024,
          )
        }
      } else {
        m.rod(frond, p, mid, 0.0065, 0.0045, 4)
        m.rod(frond, mid, top, 0.0045, 0.003, 4)
        cuppedBloom(m, top, 0.062, i % 2 ? 0xfdf0c7 : hay ? 0x9064b6 : 0xe6b055, yaw)
      }
    }
  }

  let lamp: T.PointLight | undefined
  if (winter) {
    const x = -0.94,
      z = -0.28
    const h = site.foot(x, z, 0.25)
    m.rod(bark, [x, h, z], [x, 0.437, z], 0.073, 0.074, 12)
    m.tube(iron, [x, 0.436, z], 0.119, 0.125, 0.064, 14)
    m.tube(brass, [x, 0.468, z], 0.112, 0.112, 0.012, 14)
    const bulb = new T.Mesh(
      new T.CylinderGeometry(0.076, 0.087, 0.21, 14),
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
    m.lathe(
      iron,
      [x, 0.664, z],
      [
        [0.146, 0],
        [0.135, 0.02],
        [0.082, 0.052],
        [0.04, 0.076],
        [0, 0.082],
      ],
      16,
    )
    snowPillow(m, [x, 0.742, z], [0.112, 0.042, 0.115])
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
      m.rod(oak, [x, h - 0.08, z], tip, 0.073, 0.06, 8)
      m.tube(0x807568, [x, h + 0.05, z], 0.095, 0.125, 0.16, 8)
      for (const d of [0.19, 0.52]) {
        if (prev) m.rod(bark, [prev[0], prev[1] - d, prev[2]], [x, tip[1] - d, z], 0.042, 0.042, 7)
        m.tube(0xc58d4c, [x, tip[1] - d, z], 0.079, 0.078, 0.064, 10)
        m.bead(iron, [x, tip[1] - d, z + 0.078], [0.011, 0.011, 0.008], undefined, 0, 0.1)
      }
      prev = tip
    }
  } else {
    // Glazed coastal glass fishing buoys cradled in braided hemp twine + shells & pebbles.
    for (const [dx, dz, s, col] of [
      [-1.17, -0.32, 0.18, 0xc34f23],
      [-1.24, -0.047, 0.12, 0x2d7b7e],
      [1.18, 0.26, 0.14, 0xe66e37],
    ] as const) {
      const y = site.foot(dx, dz, s * 1.19)
      m.bead(col, [dx, y + s, dz], [s, s, s], undefined, 1, 0.14)
      m.tube(0xe8dfc1, [dx, y + s, dz], s * 1.01, s * 1.01, 0.42 * s, 20)
      m.tube(brass, [dx, y + 1.94 * s, dz], s * 0.24, s * 0.36, 0.18 * s, 14)
      for (let n = 0; n < 4; n++) {
        const na = (n * Math.PI) / 2 + dx
        m.curve(
          0xd8b470,
          [
            [dx, y + 0.06 * s, dz],
            [dx + Math.cos(na) * s * 1.04, y + s, dz + Math.sin(na) * s * 1.04],
            [dx, y + 1.94 * s, dz],
          ],
          0.006,
          8,
        )
      }
    }
    for (let i = 0; i < 42; i++) {
      const x = rng() * 2 - 1,
        z = 0.55 + rng() * 0.54
      const py = site.floor(x, z)
      if (i % 10 === 0) {
        addScallopShell(m, [x, py, z], rng() * 6.28, 0.65 + rng() * 0.45)
        continue
      }
      const r = 0.014 + 0.042 * rng()
      m.lump(
        i % 3 ? 0x9b8167 : 0xfde3bc,
        [x, py + r * 0.21, z],
        [r, r * 0.45, r * 0.8],
        [0.14, i, 0.12],
        1,
      )
    }
  }
  m.mount(frame)
  return (night: number) => {
    if (lamp) lamp.intensity = 0.14 + 0.78 * night
  }
}
