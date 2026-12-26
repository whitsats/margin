import * as T from 'three'
import { haloDots } from '../../core/halo'
import { Model, bark, brass, pine, type Point } from '../../core/model'
import { bindings } from '../../core/props'
import { smooth } from '../../core/shapes'
import type { Site, Tick } from './site'

export function buildWind(site: Site): Tick {
  const { frame, place } = site
  const sea = place === 'island',
    winter = place === 'station',
    ridge = place === 'highland'
  const red = 0xad3422,
    white = 0xfff2d4
  const m = new Model(true)
  const paint = sea ? 0x397d79 : winter ? 0x4a524b : ridge ? 0xb96932 : 0x932918
  const h = ridge ? 3.74 : 2.86
  for (const s of ridge ? [0] : [-1.59, 1.59]) {
    const base = site.foot(s, 0, 0.44, 0.34)
    m.rod(paint, [s, base - 0.06, 0], [s, h, 0], 0.096, 0.079, 12)
    m.tube(0x514c43, [s, base + 0.135, 0], 0.13, 0.18, 0.34, 9)
    for (const y of [base + 0.32, h - 0.27, h - 0.09]) bindings(m, [s, y, 0], 0.174)
    m.lump(winter ? 0xf3f8fc : brass, [s, h, 0], [0.123, 0.106, 0.123], undefined, 2)
  }
  const strands: T.Object3D[] = []
  const lamps: T.MeshLambertMaterial[] = []
  const glows: ReturnType<typeof haloDots>[] = []
  if (ridge) {
    // A sewn, hollow windsock. Each ring of fabric bends a little later
    // than the one ahead of it, even when the wind is dying down.
    const flags = new Model(true)
    flags.rod(brass, [0, h - 0.26, 0], [0, h - 0.13, 0], 0.113)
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
      36,
      true,
    )
    const spindle = new T.Group()
    frame.add(spindle)
    flags.build(spindle, false)
    const gauze = new T.CylinderGeometry(0.135, 0.32, 2.42, 24, 30, true)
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
    // The pull loop hangs from a pulley. Its pivot stays at the axle as
    // the visitor pulls down, then the knot swings back against the post.
    m.rod(brass, [0, h - 0.37, 0], [0, h - 0.37, 0.156], 0.041)
    const line = new Model(true)
    line.rod(0xd5a663, [0, 0, 0], [0, -1.736, 0], 0.012)
    for (let j = 0; j < 4; j++)
      line.tube(j === 0 ? brass : red, [0, -1.688 - j * 0.023, 0], 0.035, 0.035, 0.024, 10)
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
      28,
    )
    const loop = line.build(frame, false)
    loop.position.set(0, h - 0.37, 0.156)
    loop.name = 'windsock-rope'
    m.build(frame)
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
      if (eye.distanceToSquared(frame.position) > 80 ** 2) return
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
    32,
  )
  const knot = (i: number, j: number): Point => {
    const u = (i + (j % 2) * 0.5) / 8 - 1
    const [px, py] = cable(u)
    return [px, py - j * 0.123, j ? 0.09 * Math.sin(u * 6 + j * 0.45) : 0]
  }
  if (sea) {
    // Alternating knots form a diamond mesh, with corks above and shell
    // pendants below. Keep an opening underneath for passing visitors.
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 16; i++) {
        const from = j + (j % 2)
        const a = knot(i, j + 1 - (j % 2)),
          b = knot(i, from),
          c = knot(i + 1, from)
        m.rod(0x8d744f, a, b, 0.006)
        m.rod(0x8d744f, a, c, 0.006)
      }
    for (let i = 0; i <= 16; i++) {
      const p = cable(i / 8 - 1)
      m.lump(i % 3 === 0 ? red : white, p, [0.065, 0.056, 0.059], undefined, 1)
    }
    site.foot(0, 0, 0.36, 0.45)
  }
  for (let i = 0; i < 7; i++) {
    const strand = new T.Group()
    strand.position.set(...(sea ? knot(1 + i * 2, 7) : cable((i - 3) / 3.6)))
    frame.add(strand)
    strands.push(strand)
    const w = new Model(true)
    const drop = 0.24 + 0.066 * (i % 3)
    w.rod(bark, [0, 0, 0], [0, -drop, 0], 0.007)
    if (sea) {
      for (let j = -5; j <= 5; j++) {
        const a = j * 0.19
        w.rod(
          j % 2 ? 0xffd098 : 0xf6e5c7,
          [0, -drop, 0],
          [0.124 * Math.sin(a), -drop - 0.136 * Math.cos(a), 0],
          0.004,
          0.016,
        )
      }
      w.lump(i % 2 ? 0x3ea39b : 0xc24d30, [0, 0.048 - drop, 0], [0.033, 0.034, 0.033], undefined, 1)
    } else {
      const tint = winter ? 0xffc273 : i % 2 ? 0xef4628 : 0xffbe63
      const lantern = new Model(true)
      const leng = winter ? 0.249 : 0.353
      const radius = winter ? 0.101 : 0.161
      for (const y of [-drop, -drop - leng]) {
        w.tube(bark, [0, y, 0], radius * 0.85, radius * 0.85, 0.045, 14)
        w.tube(brass, [0, y + 0.019, 0], radius * 0.861, radius * 0.861, 0.01, 14)
      }
      for (let j = 0; j < 14; j++) {
        const r = radius * (0.68 + (winter ? 0.11 : 0.32) * Math.sin(((j + 0.5) / 14) * Math.PI))
        lantern.tube(tint, [0, -drop - ((j + 0.5) / 14) * leng, 0], r, r, leng / 14 + 0.002, 18)
      }
      if (winter) {
        w.lump(0xf3f8fa, [0, -drop + 0.041, 0], [0.139, 0.052, 0.129], undefined, 2)
        for (let j = 0; j < 4; j++)
          w.tube(0x6699b2, [(j - 1.5) * 0.037, -drop - leng - 0.086, 0], 0.015, 0.001, 0.105 + j * 0.031, 6)
      } else {
        for (let j = -2; j <= 2; j++)
          w.rod(red, [0, -drop - leng, 0], [0.012 * j, -drop - leng - 0.175, 0.004 * j], 0.008, 0.006)
        w.tube(brass, [0, -drop - leng - 0.066, 0], 0.024, 0.022, 0.036)
      }
      const light = new T.MeshLambertMaterial({ vertexColors: true, emissive: tint })
      lantern.build(strand, false, light)
      lamps.push(light)
      const glow = haloDots([0, -drop - leng * 0.5, 0.02], 1.57, tint)
      glows.push(glow)
      strand.add(glow)
    }
    w.build(strand, false)
  }
  m.build(frame)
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
