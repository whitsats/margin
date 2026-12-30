import * as T from 'three'
import { pottery, cushion } from '../../core/details'
import { book, budVase, bindings, suitcase } from '../../core/props'
import { oak, brass, pine, bark, type Point } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { haloDots } from '../../core/halo'
import { steam } from '../../core/steam'
import type { Site, Tick } from './site'

const words = {
  island: [
    '在避风棚看海',
    '翻开守塔人的本子',
    '把碎木头拼成小船，\n用旧衬衣缝了一面帆。\n\n从南湾往东走，\n木桶里也有一片小小的海。',
    '海风把东岸的渔网吹破了。\n\n缝补时捡到七枚贝壳，\n一枚也没舍得扔。',
  ],
  station: [
    '坐进雪坡候车亭',
    '读夹在车票里的字条',
    '火车还没到。\n山那头的冰灯已经亮了。\n\n要是绕去看一眼，就坐下一班吧。',
    '去寄信的路上，脚印分了岔。\n我沿着矮灯往西爬上雪坡。\n\n林子里有个玻璃球，\n摇一摇，里面的冬天就醒了。',
  ],
  courtyard: [
    '在松下茶棚歇脚',
    '读一页茶记',
    '第一杯还烫，放在手边。\n第二杯刚好，留给远道来的你。\n\n山门东边的白沙里，\n还留着昨天画的水纹。',
    '隔着满山的红叶，\n看不清东边的纸灯。\n\n等天暗下来，再坐一会儿。',
  ],
  highland: [
    '在牧人棚下歇一会儿',
    '翻开牧场日记',
    '翻到最后一页，\n撕下来折了架纸飞机。\n\n南坡今天风很好，\n一松手，就飞出了山谷。',
    '山脊东边的风向袋\n今天一直指向西。\n\n放一只纸鸢，大概会飞到这里。',
  ],
}

export function buildShelter(site: Site): Tick {
  const { frame, place } = site
  const winter = place === 'station',
    tea = place === 'courtyard',
    sea = place === 'island'
  const shade = { island: 0x397879, station: 0x864134, courtyard: 0x5d704e, highland: 0xbf7635 }[place]
  const wood = tea ? 0x653a27 : oak
  const m = new CraftModel({
    woods: new Set([oak, wood, bark, pine]),
    stones: new Set([0x605652]),
    weaves: new Set([shade, 0xeee3c5]),
    glaze: new Set([0xc8e4f7]),
  })
  const top = 2.29
  for (const s of [-1, 1]) {
    for (const v of [-0.76, 0.76]) {
      const u = s * 1.52
      const y = site.foot(u, v, 0.36, 0.32)
      m.box(wood, [u, (y + top) * 0.5, v], [0.139, top - y + 0.13, 0.139])
      m.box(0x605652, [u, y + 0.08, v], [0.264, 0.24, 0.264])
      bindings(m, [u, top - 0.18, v], 0.151)
      m.rod(bark, [u, top - 0.51, v], [u - s * 0.52, top, v], 0.049)
    }
    m.box(wood, [s * 1.52, top, 0], [0.17, 0.145, 2.32])
    m.box(bark, [0, top, 0.76 * s], [3.76, 0.139, 0.14])
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) * 0.421
      const tile = tea ? 0x494847 : winter ? 0x455660 : i % 2 ? 0xeee3c5 : shade
      m.box(tile, [u, 2.674, s * 0.588], [0.426, 0.076, 1.36], [s * 0.495, 0, 0])
      if (tea)
        for (let j = -1; j <= 1; j++) {
          const px = u + j * 0.14
          m.rod(0x555653, [px, 3.05, 0], [px, 2.419, s * 1.19], 0.056, 0.064, 9)
        }
      if (!tea && !winter) {
        m.box(tile, [u, 2.269, s * 1.183], [0.418, 0.184, 0.029])
        m.bead(brass, [u, 2.34, s * 1.2], [0.015, 0.015, 0.01], undefined, 0, 0.1)
      }
    }
    if (winter) {
      // Sculpted draped snow blanket over each pitched roof slope + translucent hanging icicles.
      const snowLight = new T.Color(0xeef6fc),
        snowShade = new T.Color(0xcbdff2),
        c = new T.Color()
      m.patch(20, 9, (u, v) => {
        const lx = (s > 0 ? 0.5 - u : u - 0.5) * 3.92
        const lz = s * (0.02 + v * 1.24)
        const baseY = 3.02 - v * 0.655
        const fade = Math.sin(u * Math.PI) ** 0.35 * Math.sin(v * Math.PI) ** 0.28
        const drift = 0.065 + 0.095 * fade + 0.024 * Math.sin(lx * 2.8 + lz * 2.2) + 0.014 * Math.cos(lx * 5.4 - s)
        const lip = v > 0.88 ? -(v - 0.88) * 0.42 : 0
        c.copy(snowLight).lerp(snowShade, 0.24 * (1 - fade))
        return [[lx, baseY + drift + lip, lz], c]
      })
      for (let i = -5; i <= 5; i++) {
        const ilen = 0.12 + 0.13 * ((Math.sin(i * 2.9 + s) + 1) * 0.5)
        m.rod(0xc8e4f7, [i * 0.34, 2.37, s * 1.22], [i * 0.34, 2.37 - ilen, s * 1.22], 0.015, 0.0025, 6)
      }
    }
  }
  m.box(wood, [0, 3.005, 0], [3.996, 0.127, 0.164])
  if (winter) m.rod(0xeef6fc, [-1.96, 3.12, 0], [1.96, 3.12, 0], 0.115, 0.115, 10)
  if (tea)
    for (const s of [-1, 1])
      m.curve(
        wood,
        [
          [1.56 * s, 3.04, 0],
          [1.98 * s, 3.075, 0],
          [2.24 * s, 3.34, 0],
        ],
        0.067,
      )
  if (winter || sea) {
    for (let i = 0; i < 8; i++) m.box(i % 2 ? bark : wood, [0, 0.28 + i * 0.18, -0.79], [3.08, 0.16, 0.061])
    for (const s of [-1, 1]) m.rod(pine, [0, 0.29, -0.744], [1.47 * s, 1.6, -0.744], 0.042)
  }
  // The bench, floor posts and table legs all terminate on the local slope.
  for (const u of [-1.13, 1.13]) {
    for (const v of [-0.43, -0.031]) {
      const h = site.foot(u, v, 0.16, 0.25)
      m.box(bark, [u, (0.55 + h) * 0.5, v], [0.097, 0.55 - h, 0.097])
    }
    m.box(wood, [u, 0.82, -0.536], [0.085, 0.66, 0.088], [-0.13, 0, 0])
  }
  for (let j = 0; j < 3; j++) m.box(wood, [0, 0.56, -0.44 + 0.206 * j], [2.67, 0.094, 0.196])
  for (let j = 0; j < 2; j++)
    m.box(wood, [0, 0.872 + 0.189 * j, -0.525 - j * 0.024], [2.59, 0.16, 0.073], [-0.13, 0, 0])
  cushion(m, [0, 0.614, -0.22], 0, [0.71, 0.081, 0.516], shade, 0xedd29d)
  site.foot(0, -0.215, 0.68, 0.57)
  if (winter) suitcase(m, [0.78, 0.613, -0.19], -0.12)
  if (sea) {
    // A life ring on the backrest, with a loose line threaded through the bands.
    const rim = (a: number, radius: number): Point => [
      0.86 + radius * Math.sin(a),
      1.06 + radius * Math.cos(a),
      -0.379,
    ]
    const line: Point[] = []
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16
      m.rod(i % 8 < 3 ? 0xf4dfbd : 0xc43920, rim(a, 0.221), rim(a + Math.PI / 16, 0.221), 0.055, 0.055, 12)
      line.push(rim(a, 0.283 + 0.043 * Math.sin(a * 2) ** 2))
      if (i % 8 === 0) m.rod(0xe0be89, rim(a, 0.264), rim(a, 0.292), 0.013)
    }
    m.curve(0xe0be89, line, 0.008, 48, true)
    m.curve(
      brass,
      [
        [0.86, 1.102, -0.548],
        [0.86, 1.106, -0.38],
        [0.86, 1.184, -0.379],
        [0.86, 1.224, -0.379],
      ],
      0.016,
    )
  } else if (place === 'highland') {
    // A rolled wool blanket with two leather straps and a stitched border.
    m.at([0.82, 0.747, -0.238], -0.22, () => {
      m.rod(shade, [-0.294, 0, 0], [0.294, 0, 0], 0.14, 0.14, 24)
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = (0.238 + 0.018 * j) * s
          m.rod(0xffedc6, [x, 0, 0], [x + 0.009 * s, 0, 0], 0.142, 0.142, 24)
        }
        m.rod(bark, [0.123 * s, 0, 0], [0.17 * s, 0, 0], 0.148, 0.148, 24)
        m.box(brass, [0.146 * s, 0.04, 0.143], [0.058, 0.044, 0.012])
        m.box(bark, [0.146 * s, 0.04, 0.151], [0.034, 0.022, 0.006])
        m.curve(
          0xffdc97,
          Array.from({ length: 40 }, (_, k) => {
            const r = 0.012 + 0.0031 * k
            return [0.295 * s, r * Math.sin(0.39 * k), r * Math.cos(0.39 * k)]
          }),
          0.004,
          56,
        )
      }
    })
  } else if (tea) {
    // A second cup waits on a low lacquer tray.
    m.at([0.84, 0.619, -0.227], 0.21, () => {
      m.tube(0x642b1e, [0, 0.005, 0], 0.239, 0.22, 0.026, 32)
      m.tube(brass, [0, 0.019, 0], 0.234, 0.234, 0.004, 32)
      m.tube(0x89382a, [0, 0.022, 0], 0.227, 0.227, 0.007, 32)
      pottery(m, [-0.096, 0.026, 0.023], 0x83aaa2, 0x975725)
      m.tube(0x477769, [0.078, 0.077, 0], 0.071, 0.075, 0.099, 18)
      m.tube(0xf4dfbd, [0.078, 0.125, 0], 0.08, 0.08, 0.013, 18)
      m.lump(0x477769, [0.078, 0.139, 0], [0.026, 0.018, 0.026], undefined, 2)
    })
  }
  const u = -0.88,
    v = 0.554
  const h = site.foot(u, v, 0.54, 0.41)
  m.tube(wood, [u, (0.736 + h) * 0.5, v], 0.137, 0.192, 0.736 - h, 12)
  m.tube(pine, [u, 0.742, v], 0.448, 0.43, 0.081, 36)
  book(m, [u + 0.157, 0.783, v + 0.038], 0.21, shade)
  pottery(m, [u - 0.106, 0.783, v + 0.158], 0x427776, 0x743d1b, !tea)
  budVase(m, [u - 0.181, 0.783, v - 0.154], tea)
  const lamp: Point = [1.23, 1.86, 0.52]
  m.at(lamp, 0, () => {
    m.rod(bark, [0, 0.43, 0.24], [0, 0.43, -0.03], 0.029)
    m.rod(brass, [0, 0.43, 0], [0, 0.137, 0], 0.008)
    for (const dy of [-0.137, 0.137]) {
      m.tube(bark, [0, dy, 0], 0.115, 0.108, 0.037, 16)
      m.tube(brass, [0, dy, 0], 0.117, 0.117, 0.007, 16)
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      m.tube(bark, [0.096 * Math.cos(a), 0, 0.096 * Math.sin(a)], 0.006, 0.006, 0.24)
    }
  })
  m.mount(frame)
  const glass = new T.Mesh(
    new T.CylinderGeometry(0.089, 0.094, 0.24, 18),
    new T.MeshLambertMaterial({ color: 0xffedb8, emissive: 0xffaa38, emissiveIntensity: 0 }),
  )
  glass.position.set(...lamp)
  const light = haloDots(lamp, 1.8, 0xffb452)
  frame.add(glass, light)
  const steamAt: Point = [u - 0.106, 0.783 + (tea ? 0.07 : 0.126), v + 0.158]
  const vapor = steam(frame, [steamAt], 0.364)
  const [label, page, ...notes] = words[place]
  let turn = 0
  const read = () => notes[turn++ % notes.length]
  const point = site.point(0, 1, -0.14)
  site.interactions.add(
    {
      point,
      radius: 1.13,
      range: 4.1,
      label: () => label,
      use: () => ({
        kind: 'sit',
        eye: site.point(0, 1.42, -0.18),
        yaw: site.yaw + Math.PI,
        pitch: -0.079,
        rest: { exitLabel: '起身', reading: { label: page, read } },
      }),
    },
    {
      point: site.point(u, 0.867, v),
      radius: 0.26,
      range: 2.4,
      label: () => page,
      use: () => ({ kind: 'note', text: read() }),
    },
  )
  return (_dt, t, night, eye) => {
    vapor(t, eye.distanceToSquared(point) < 16 ** 2)
    light.material.opacity = night * (0.74 + 0.036 * Math.sin(t * 2))
    glass.material.emissiveIntensity = light.material.opacity * 1.8
  }
}
