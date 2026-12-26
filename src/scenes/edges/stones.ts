import * as T from 'three'
import { Model, type Point } from '../../core/model'
import { haloDots } from '../../core/halo'
import { smooth } from '../../core/shapes'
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
    tea = place === 'courtyard'
  const m = new Model(true)
  const floor = site.foot(0, 0, 0.98, 0.87)
  m.lump(colors[0], [0, floor - 0.13, 0], [0.89, 0.425, 0.8], [0.03, 0.67, 0.04], 2)
  for (let j = 0; j < 13; j++) {
    const x = 1.4 * Math.sin(j * 2.4),
      z = 0.94 * Math.cos(j * 2.4) - 0.39
    const y = site.foot(x, z, 0.24)
    m.lump(colors[j % 4], [x, y, z], [0.24, 0.11, 0.15], [0.15, j, 0.14], 1)
  }
  m.build(frame)
  let top = 0.25
  const pieces = Array.from({ length: 5 }, (_, i) => {
    const stone = new Model(true)
    const w = 0.337 - 0.044 * i
    const c = colors[(i + 1) % 4]
    let height = 0.165 - 0.012 * i
    if (tea) {
      height = 0.285 - i * 0.012
      stone.lathe(
        c,
        [0, 0, 0],
        [
          [w * 0.5, 0],
          [w * 0.51, height * 0.52],
          [w * 1.3, height * 0.58],
          [w * 1.32, height * 0.73],
          [w * 0.41, height],
          [0, height],
        ],
        6,
      )
      if (i === 4) stone.lump(0x77715e, [0, height + 0.05, 0], [0.068, 0.127, 0.068], undefined, 1)
    } else if (snow) {
      height = 0.227
      stone.lathe(
        c,
        [0, 0, 0],
        [
          [w * 0.91, 0],
          [w, 0.041],
          [w * 0.97, 0.177],
          [w * 0.8, height],
          [0, height],
        ],
        9,
      )
      stone.lump(0xf3fcff, [0, 0.211, 0], [w * 0.83, 0.05, w * 0.83], undefined, 2)
    } else {
      stone.lump(c, [0, height * 0.5, 0], [w, height * 0.56, w * 0.77], [0.041, i * 1.293, 0.047], 2)
      if (i === 4 && place === 'island') {
        for (let j = -6; j <= 6; j++) {
          const a = j * 0.148
          stone.rod(
            0xffe1c3,
            [0, height, 0.057],
            [0.124 * Math.sin(a), height + 0.068 * Math.cos(a), -0.068 * Math.cos(a)],
            0.005,
            0.014,
          )
        }
      }
    }
    const ice = snow
      ? new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb968, emissiveIntensity: 0 })
      : undefined
    const mesh = stone.build(frame, true, ice)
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
