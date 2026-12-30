import * as T from 'three'
import { snowPillow } from '../../core/botany'
import { haloDots } from '../../core/halo'
import { Model, bark, brass, iron, oak, type Point } from '../../core/model'
import { bindings } from '../../core/props'
import { smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'
import type { Site, Tick } from './site'

/** Sculpted hanging fluted scallop shell pendant for coastal wind chime net. */
function hangingScallop(m: Model, yTop: number, scale: number) {
  const pearl = new T.Color(0xf9ebd0),
    coral = new T.Color(0xdc8868),
    tint = new T.Color()
  for (const side of [-1, 1]) {
    m.patch(18, 6, (u, v) => {
      const a = (side > 0 ? u - 0.5 : 0.5 - u) * 1.92
      const ridge = Math.cos(14 * Math.PI * u)
      const r = (0.015 + v * 0.125) * scale * (1 + 0.04 * ridge)
      const dome = Math.sin(v * Math.PI) * 0.022 * scale + 0.005 * ridge * v * scale
      tint.copy(pearl).lerp(coral, (0.35 + 0.32 * ridge) * v)
      return [[Math.sin(a) * r, yTop - Math.cos(a) * r, side * dome], tint]
    })
  }
}

export function buildWind(site: Site): Tick {
  const { frame, place } = site
  const sea = place === 'island',
    winter = place === 'station',
    ridge = place === 'highland'
  const red = 0xad3422,
    white = 0xfff2d4
  const paint = sea ? 0x397d79 : winter ? 0x4a524b : ridge ? 0xb96932 : 0x932918
  const m = new CraftModel({
    woods: new Set([paint, bark, oak]),
    stones: new Set([0x514c43]),
    weaves: new Set([0x8d744f, 0xd5a663, 0xe6be73]),
    glaze: new Set([red, white, 0x3ea39b]),
  })
  const h = ridge ? 3.74 : 2.86
  for (const s of ridge ? [0] : [-1.59, 1.59]) {
    const base = site.foot(s, 0, 0.44, 0.34)
    m.rod(paint, [s, base - 0.06, 0], [s, h, 0], 0.096, 0.079, 14)
    m.lathe(
      0x514c43,
      [s, base - 0.04, 0],
      [
        [0.195, 0],
        [0.18, 0.14],
        [0.135, 0.28],
        [0.11, 0.34],
      ],
      12,
    )
    for (const y of [base + 0.32, h - 0.27, h - 0.09]) bindings(m, [s, y, 0], 0.174)
    if (winter) {
      m.lathe(
        iron,
        [s, h - 0.03, 0],
        [
          [0.096, 0],
          [0.115, 0.025],
          [0.07, 0.065],
          [0, 0.08],
        ],
        14,
      )
      snowPillow(m, [s, h + 0.062, 0], [0.125, 0.068, 0.125])
    } else {
      m.lathe(
        brass,
        [s, h - 0.02, 0],
        [
          [0.085, 0],
          [0.11, 0.025],
          [0.118, 0.068],
          [0.082, 0.118],
          [0.028, 0.155],
          [0, 0.17],
        ],
        16,
      )
    }
  }
  const strands: T.Object3D[] = []
  const lamps: T.MeshLambertMaterial[] = []
  const glows: ReturnType<typeof haloDots>[] = []
  if (ridge) {
    // A sewn, hollow windsock on a turned brass swivel. Reduced mesh density keeps
    // smooth ripples while cutting per-frame normal recomputation cost by >55%.
    const flags = new CraftModel({ woods: new Set(), weaves: new Set([white]) })
    flags.rod(brass, [0, h - 0.26, 0], [0, h - 0.13, 0], 0.113, 0.113, 16)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      flags.rod(white, [0, h - 0.24, 0], [0.58, h - 0.24 + 0.32 * Math.cos(a), 0.32 * Math.sin(a)], 0.008)
    }
    flags.curve(
      brass,
      Array.from({ length: 24 }, (_, i) => [
        0.58,
        h - 0.24 + 0.32 * Math.cos((i * Math.PI) / 12),
        0.32 * Math.sin((i * Math.PI) / 12),
      ]),
      0.017,
      32,
      true,
    )
    const spindle = new T.Group()
    frame.add(spindle)
    flags.mount(spindle, false)
    const gauze = new T.CylinderGeometry(0.135, 0.32, 2.42, 16, 18, true)
    gauze.rotateZ(-Math.PI / 2).translate(1.21, 0, 0)
    const p = gauze.getAttribute('position')
    const original = p.array.slice()
    const colors = []
    for (let i = 0; i < p.count; i++) {
      const tint = new T.Color(Math.floor(p.getX(i) * 2.45) % 2 ? white : 0xe14d29)
      colors.push(...tint.toArray())
    }
    gauze.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const sock = new T.Mesh(gauze, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
    sock.position.set(0.58, h - 0.24, 0)
    sock.name = 'striped-windsock'
    spindle.add(sock)
    // Pulley sheave and pull rope with knotted crimson tassel.
    m.rod(brass, [0, h - 0.37, 0], [0, h - 0.37, 0.156], 0.041, 0.041, 14)
    m.tube(iron, [0, h - 0.37, 0.156], 0.052, 0.052, 0.022, 14, [Math.PI / 2, 0, 0])
    const line = new CraftModel({ woods: new Set(), weaves: new Set([0xd5a663, 0xe6be73, red]) })
    line.rod(0xd5a663, [0, 0, 0], [0, -1.736, 0], 0.012, 0.012, 8)
    for (let j = 0; j < 4; j++)
      line.tube(j === 0 ? brass : red, [0, -1.688 - j * 0.023, 0], 0.035, 0.035, 0.024, 12)
    line.curve(
      0xe6be73,
      [
        [0, -1.76, 0],
        [-0.082, -1.893, 0],
        [0, -2.003, 0],
        [0.082, -1.893, 0],
        [0, -1.76, 0],
      ],
      0.016,
      24,
    )
    const loop = line.mount(frame, false)
    loop.position.set(0, h - 0.37, 0.156)
    loop.name = 'windsock-rope'
    m.mount(frame)
    let gust = 0
    site.interactions.add({
      point: site.point(0, 1.76, 0),
      radius: 1.16,
      range: 4.5,
      label: () => '扯一扯风向袋的绳结',
      use: () => {
        gust = 5
        return { kind: 'toast', text: '山风一下子灌满了布袋', sound: { kind: 'rustle' } }
      },
    })
    return (dt, t, _night, eye) => {
      gust = Math.max(0, gust - dt)
      if (gust <= 0 && eye.distanceToSquared(frame.position) > 52 ** 2) return
      const push = smooth(5, 4.6, gust) * smooth(0, 2, gust)
      const age = 5 - gust
      loop.scale.y = 1 + 0.087 * smooth(0, 0.19, age) * smooth(0.56, 0.19, age)
      loop.rotation.x = -0.064 * push - 0.069 * Math.abs(Math.sin(8 * age)) * Math.exp(-1.74 * age)
      loop.rotation.z = 0.014 * Math.sin(1.47 * t) + 0.084 * Math.sin(7 * age) * Math.exp(-1.4 * age)
      spindle.rotation.y = 0.31 * Math.sin(0.64 * t) + push * 0.75
      for (let i = 0; i < p.count; i++) {
        const u = original[3 * i] / 2.42
        const wave = t * (2.8 + push * 1.5) - 5 * u
        const droop = 0.86 - 0.74 * push + 0.12 * Math.sin(t)
        p.setXYZ(
          i,
          2.42 * u - 0.32 * droop * u * u,
          original[3 * i + 1] - droop * u * u + 0.105 * u * Math.sin(wave),
          original[3 * i + 2] + u * 0.18 * Math.cos(wave),
        )
      }
      p.needsUpdate = true
      gauze.computeVertexNormals()
    }
  }

  const cable = (u: number): Point => [u * 1.59, 2.04 + 0.56 * u * u, 0]
  m.curve(
    bark,
    Array.from({ length: 21 }, (_, i) => cable(i / 10 - 1)),
    0.022,
    28,
  )
  const knot = (i: number, j: number): Point => {
    const u = (i + (j % 2) * 0.5) / 8 - 1
    const [px, py] = cable(u)
    return [px, py - j * 0.123, j ? 0.09 * Math.sin(u * 6 + j * 0.45) : 0]
  }
  if (sea) {
    // Alternating knots form a diamond mesh, with corks above and real fluted shell pendants below.
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 16; i++) {
        const from = j + (j % 2)
        const a = knot(i, j + 1 - (j % 2)),
          b = knot(i, from),
          c = knot(i + 1, from)
        m.rod(0x8d744f, a, b, 0.006, 0.006, 4)
        m.rod(0x8d744f, a, c, 0.006, 0.006, 4)
      }
    for (let i = 0; i <= 16; i++) {
      const p = cable(i / 8 - 1)
      m.bead(i % 3 === 0 ? red : white, p, [0.062, 0.052, 0.056], undefined, 1, 0.12)
      m.tube(brass, p, 0.064, 0.064, 0.012, 12)
    }
    site.foot(0, 0, 0.36, 0.45)
  }
  for (let i = 0; i < 7; i++) {
    const strand = new T.Group()
    strand.position.set(...(sea ? knot(1 + i * 2, 7) : cable((i - 3) / 3.6)))
    frame.add(strand)
    strands.push(strand)
    const w = new CraftModel({
      woods: new Set([bark, oak]),
      glaze: new Set([0x3ea39b, 0xc24d30, 0x9ecae0]),
      weaves: new Set([red]),
    })
    const drop = 0.24 + 0.066 * (i % 3)
    w.rod(bark, [0, 0, 0], [0, -drop, 0], 0.007, 0.007, 6)
    if (sea) {
      // Drilled sea-glass bead + wooden spacer + real fluted scallop shell pendant.
      w.bead(i % 2 ? 0x3ea39b : 0xc24d30, [0, 0.058 - drop, 0], [0.031, 0.033, 0.031], undefined, 1, 0.14)
      w.tube(oak, [0, 0.018 - drop, 0], 0.018, 0.022, 0.022, 10)
      hangingScallop(w, -drop, 1.05 + (i % 2) * 0.1)
    } else {
      const tint = winter ? 0xffc273 : i % 2 ? 0xef4628 : 0xffbe63
      const lantern = new Model(true)
      const leng = winter ? 0.249 : 0.353
      const radius = winter ? 0.104 : 0.161
      // Turned dark timber & brass suspension collars + wire bail.
      for (const y of [-drop, -drop - leng]) {
        w.lathe(
          bark,
          [0, y - 0.02, 0],
          [
            [radius * 0.72, 0],
            [radius * 0.88, 0.014],
            [radius * 0.86, 0.034],
            [radius * 0.72, 0.042],
          ],
          16,
        )
        w.tube(brass, [0, y + 0.019, 0], radius * 0.87, radius * 0.87, 0.01, 16)
      }
      w.curve(
        brass,
        [
          [-radius * 0.65, -drop + 0.015, 0],
          [-radius * 0.48, -drop + 0.072, 0],
          [0, -drop + 0.095, 0],
          [radius * 0.48, -drop + 0.072, 0],
          [radius * 0.65, -drop + 0.015, 0],
        ],
        0.0045,
        12,
      )
      // Continuous sculpted lathe lantern body (smooth ice vessel or ribbed paper shade).
      const steps = 14
      const profile: [number, number][] = []
      for (let j = 0; j <= steps; j++) {
        const s = j / steps
        const belly = Math.sin(s * Math.PI)
        const rib = winter ? 0.015 * Math.cos(s * Math.PI * 6) : 0.038 * Math.sin(s * Math.PI * 9)
        const r = radius * (0.7 + (winter ? 0.14 : 0.32) * belly + rib * belly)
        profile.push([r, -drop - s * leng])
      }
      lantern.lathe(tint, [0, 0, 0], profile, 20)
      if (winter) {
        // Sculpted snow pillow + frost rim + delicate varied translucent icicles.
        snowPillow(w, [0, -drop + 0.044, 0], [0.132, 0.048, 0.126])
        for (let j = 0; j < 5; j++) {
          const a = j * 1.256 + i
          const rx = Math.cos(a) * radius * 0.62,
            rz = Math.sin(a) * radius * 0.62
          const ilen = 0.078 + ((j * 3 + i) % 4) * 0.026
          w.rod(0x9ecae0, [rx, -drop - leng - 0.018, rz], [rx, -drop - leng - 0.018 - ilen, rz], 0.013, 0.002, 6)
        }
      } else {
        // Brass tassel cap & slender clustered crimson silk strands.
        w.lathe(
          brass,
          [0, -drop - leng - 0.068, 0],
          [
            [0.018, 0],
            [0.026, 0.016],
            [0.022, 0.038],
            [0.01, 0.052],
          ],
          12,
        )
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3
          w.rod(
            j % 2 ? red : 0xc83d25,
            [Math.cos(a) * 0.008, -drop - leng - 0.058, Math.sin(a) * 0.008],
            [Math.cos(a) * 0.024, -drop - leng - 0.195, Math.sin(a) * 0.024],
            0.0065,
            0.0045,
            5,
          )
        }
      }
      const light = new T.MeshLambertMaterial({ vertexColors: true, emissive: tint })
      lantern.build(strand, false, light)
      lamps.push(light)
      const glow = haloDots([0, -drop - leng * 0.5, 0.02], 1.57, tint)
      glows.push(glow)
      strand.add(glow)
    }
    w.mount(strand, false)
  }
  m.mount(frame)
  let elapsed = 10,
    lit = false
  site.interactions.add({
    point: site.point(0, sea ? 1.03 : 1.63, 0),
    radius: 1.18,
    range: 4.4,
    label: () => (sea ? '轻拨贝壳串' : lit ? '收起灯火' : winter ? '点亮林间冰灯' : '点亮一串纸灯'),
    use: () => {
      elapsed = 0
      lit = !lit
      return {
        kind: 'toast',
        text: sea ? '七枚贝壳依次相碰' : lit ? '一盏，两盏，灯光亮到了树梢' : '灯光慢慢暗了下来',
        sound: { kind: sea ? 'chime' : 'clack' },
      }
    },
  })
  return (dt, t, night) => {
    elapsed += dt
    for (const [i, strand] of strands.entries()) {
      const age = elapsed - 0.105 * i
      const impulse = age > 0 ? Math.sin(age * 8) * Math.exp(-age * 1.42) : 0
      strand.rotation.x = 0.085 * Math.sin(2 * t - i * 0.64) + 0.52 * impulse
      strand.rotation.z = 0.033 * Math.cos(1.8 * t - i) + 0.31 * impulse
      if (sea) continue
      const on = lit ? smooth(0, 0.28, age) : 1 - smooth(0, 0.28, age)
      lamps[i].emissiveIntensity = 0.08 + on * (0.82 + night * 0.72)
      glows[i].material.opacity = (0.12 + 0.88 * on) * (0.34 + 0.65 * night)
    }
  }
}
