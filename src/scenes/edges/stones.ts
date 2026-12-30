import * as T from 'three'
import { snowPillow } from '../../core/botany'
import { haloDots } from '../../core/halo'
import { Model, type Point } from '../../core/model'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import { addScallopShell } from '../island/bottle'
import type { Site, Tick } from './site'

const stones = {
  island: {
    label: '叠一块海边卵石',
    colors: [0xb3aa8a, 0x547a78, 0xd7b077, 0x657674],
    end: '最上面留了一片白贝壳',
  },
  station: {
    label: '垒一块冰砖',
    colors: [0xa6cede, 0xc8e7eb, 0xb2d7eb, 0x8ec1db],
    end: '雪地里的小冰塔亮了',
  },
  courtyard: {
    label: '叠一层青石塔',
    colors: [0x72715f, 0x88816c, 0x777968, 0x94856f],
    end: '树梢的光落在了塔尖',
  },
  highland: {
    label: '给石堆添一块石头',
    colors: [0x846753, 0xb2a080, 0x707c71, 0xc29d74],
    end: '让山风慢慢替它磨圆棱角',
  },
}

export function buildStones(site: Site): Tick {
  const { place, frame } = site
  const { colors, label, end } = stones[place]
  const snow = place === 'station',
    tea = place === 'courtyard',
    sea = place === 'island'
  const stoneSet = new Set([...colors, 0x696859, 0x45463e])
  const rng = random(421 + place.length * 37)

  const base = new CraftModel({
    woods: new Set(),
    stones: snow ? new Set([0x6c7c8d]) : stoneSet,
    glaze: snow ? new Set(colors) : new Set(),
  })
  const floor = site.foot(0, 0, 0.98, 0.87)
  // Sculpted weathered plinth boulder with flattened balancing table on top.
  base.lump(snow ? 0x6c7c8d : colors[0], [0, floor - 0.13, 0], [0.89, 0.425, 0.8], [0.03, 0.67, 0.04], 2)
  if (snow) snowPillow(base, [0, floor + 0.19, 0], [0.78, 0.095, 0.72], [0.02, 0.4, 0.02])
  else if (tea) base.bead(0x6b7c39, [0.42, floor + 0.15, 0.28], [0.22, 0.055, 0.17], [0.08, 0.6, 0.04], 1, 0.12)
  else if (place === 'highland')
    base.bead(0x7c8a47, [-0.36, floor + 0.16, 0.24], [0.2, 0.045, 0.15], [0.06, 1.1, 0.05], 1, 0.12)

  // Varied natural scatter stones framing the cairn.
  for (let j = 0; j < 13; j++) {
    const a = j * 2.4 + (rng() - 0.5) * 0.28
    const dist = 0.98 + rng() * 0.52
    const x = dist * Math.sin(a) * 1.15,
      z = dist * Math.cos(a) * 0.86 - 0.34
    const y = site.foot(x, z, 0.2)
    const sx = 0.12 + rng() * 0.16
    const sy = sx * (0.36 + rng() * 0.22)
    const sz = sx * (0.62 + rng() * 0.34)
    base.lump(colors[j % 4], [x, y, z], [sx, sy, sz], [0.12 * rng(), a, 0.12 * rng()], 2)
    if (snow && sx > 0.2) snowPillow(base, [x, y + sy * 0.75, z], [sx * 0.72, sy * 0.34, sz * 0.66], [0, a, 0])
  }
  base.mount(frame)

  let top = 0.25
  const pieces = Array.from({ length: 5 }, (_, i) => {
    const w = 0.337 - 0.044 * i
    const c = colors[(i + 1) % 4]
    let height = 0.165 - 0.012 * i
    let mesh: T.Mesh
    let ice: T.MeshLambertMaterial | undefined

    if (snow) {
      // Chiseled crystalline ice block with beveled facets & frosted snow pillow on top.
      height = 0.227
      const block = new Model(true)
      block.lathe(
        c,
        [0, 0, 0],
        [
          [w * 0.86, 0],
          [w * 0.99, 0.028],
          [w * 1.02, 0.056],
          [w * 0.98, 0.168],
          [w * 0.88, 0.204],
          [w * 0.76, height],
          [w * 0.44, height - 0.018],
          [0, height - 0.022],
        ],
        8,
      )
      // Delicate chiseled frost ridge ring & sculpted snow cushion.
      block.tube(0xdbf2fb, [0, 0.046, 0], w * 1.01, w * 0.99, 0.018, 8)
      block.bead(0xf3fcff, [0, 0.214, 0], [w * 0.76, 0.036, w * 0.76], undefined, 1, 0.08)
      ice = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb968, emissiveIntensity: 0 })
      mesh = block.build(frame, true, ice)
    } else {
      const stone = new CraftModel({ woods: new Set(), stones: stoneSet, glaze: new Set([0xf2d9c6]) })
      if (tea) {
        // Carved granite pagoda tier with upturned eave, mossy patina & lotus finial on top.
        height = 0.285 - i * 0.012
        if (i === 4) {
          // Lantern firebox chamber with 4 stone corner pillars & dark inner recess before the final roof.
          stone.lathe(
            c,
            [0, 0, 0],
            [
              [w * 0.62, 0],
              [w * 0.66, 0.036],
              [w * 0.56, 0.048],
              [0, 0.048],
            ],
            6,
          )
          stone.tube(0x45463e, [0, 0.095, 0], w * 0.36, w * 0.36, 0.095, 6)
          for (let p = 0; p < 4; p++) {
            const pa = (p * Math.PI) / 2 + Math.PI / 4
            stone.rod(
              c,
              [Math.cos(pa) * w * 0.48, 0.045, Math.sin(pa) * w * 0.48],
              [Math.cos(pa) * w * 0.48, 0.145, Math.sin(pa) * w * 0.48],
              0.022,
              0.02,
              6,
            )
          }
          stone.lathe(
            c,
            [0, 0.142, 0],
            [
              [w * 0.58, 0],
              [w * 1.38, 0.028],
              [w * 1.44, 0.052],
              [w * 0.94, 0.088],
              [w * 0.42, height - 0.142],
              [0, height - 0.142],
            ],
            6,
          )
          // Turned lotus-bud finial (宝珠).
          stone.lathe(
            0x696859,
            [0, height, 0],
            [
              [w * 0.38, 0],
              [w * 0.46, 0.022],
              [w * 0.24, 0.038],
              [w * 0.36, 0.072],
              [w * 0.26, 0.115],
              [w * 0.08, 0.148],
              [0, 0.16],
            ],
            12,
          )
        } else {
          stone.lathe(
            c,
            [0, 0, 0],
            [
              [w * 0.54, 0],
              [w * 0.58, 0.026],
              [w * 0.5, height * 0.5],
              [w * 1.24, height * 0.56],
              [w * 1.34, height * 0.65],
              [w * 1.26, height * 0.74],
              [w * 0.74, height * 0.89],
              [w * 0.42, height],
              [0, height],
            ],
            6,
          )
          stone.bead(0x6b7c39, [w * 0.62, height * 0.77, w * 0.32], [w * 0.26, 0.016, w * 0.22], [0, i * 1.7, 0], 0, 0.1)
        }
      } else {
        // Smooth water-worn beach cobble or layered alpine granite slab.
        stone.lump(c, [0, height * 0.5, 0], [w, height * 0.54, w * (sea ? 0.81 : 0.76)], [0.035, i * 1.293, 0.04], 2)
        if (!sea && i % 2 === 0) {
          stone.bead(0x7c8a47, [w * 0.28, height * 0.94, -w * 0.14], [w * 0.3, 0.014, w * 0.24], [0, i * 2, 0], 0, 0.1)
        }
        if (i === 4 && sea) {
          addScallopShell(stone, [0, height * 0.96, -0.055], 0.12, 1.05)
        }
      }
      mesh = stone.mount(frame, true)
    }
    const u = (i % 2 ? 1 : -1) * (1.02 + 0.07 * Math.cos(i * 3)),
      v = 0.78 - 0.714 * Math.floor(i / 2)
    const home: Point = [u, site.floor(u, v) - 0.017, v]
    const rest: Point = [0.023 * Math.sin(i * 3.7), top, 0.016 * Math.cos(i * 2.4)]
    top += height - 0.004
    return { mesh, home, rest, value: 0, ice }
  })
  // Idle pieces lie on the two flanks of the same low boulder.
  const cap = haloDots([0, top - 0.19, 0], 2.26, snow ? 0xffae52 : 0xffe6a3)
  frame.add(cap)
  cap.visible = false
  let count = 0,
    elapsed = 1
  const point = site.point(0, 0.59, 0)
  site.interactions.add({
    point,
    radius: 1,
    range: 3.9,
    label: () => (count === pieces.length ? '拆开放回原处' : label),
    use: () => {
      count = (count + 1) % (pieces.length + 1)
      elapsed = 0
      return {
        kind: 'toast',
        text:
          count === 5
            ? end
            : count === 0
              ? '又回到了开始的地方'
              : ['轻轻放下第一块', '两块稳稳靠在一起', '找到了平衡', '再往左一点'][count - 1],
        sound: { kind: snow ? 'snow' : count === 5 ? 'chime' : 'clack' },
      }
    },
  })
  function update(dt: number) {
    elapsed += dt
    for (const [i, p] of pieces.entries()) {
      if (count > i) p.value = Math.min(1, p.value + dt * 1.85)
      else if (count !== 0 || elapsed > (4 - i) * 0.071) p.value = Math.max(0, p.value - dt * 1.95)
      const t = smooth(0, 1, p.value)
      const arc = 4 * t * (1 - t)
      p.mesh.position.set(...p.home).lerp(target.set(...p.rest), t)
      p.mesh.position.y += arc * (0.24 + 0.1 * i)
      p.mesh.rotation.z = 0.18 * arc * Math.sin(t * 7 + i)
      if (p.ice) {
        const shine = count === pieces.length ? smooth(0.38 + i * 0.078, 0.72 + i * 0.078, elapsed) : 0
        p.ice.emissiveIntensity = T.MathUtils.damp(
          p.ice.emissiveIntensity,
          shine * (0.11 + 0.132 * i),
          16,
          dt,
        )
      }
    }
    cap.visible = count === pieces.length
    cap.material.opacity = smooth(0.34, 0.93, elapsed) * (snow ? 0.96 : 0.49)
  }
  const target = new T.Vector3()
  update(0)
  return (dt) => {
    if (elapsed < 1.55) update(dt)
  }
}
