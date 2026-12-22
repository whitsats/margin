import * as T from 'three'
import type { Point } from './model'
import { random } from './shapes'

type Print =
  | 'harbour'
  | 'cape'
  | 'peaks'
  | 'scroll'
  | 'route'
  | 'timetable'
  | 'station'
  | 'gate'
  | 'letter'
  | 'guestbook'
  | 'poem'
  | 'weather'
  | 'chime'

const ink = '#25444b'
const red = '#b54331'
const paper = '#fff1d1'
type Brush = CanvasRenderingContext2D

function word(
  c: Brush,
  text: string,
  x: number,
  y: number,
  size: number,
  color = ink,
  face = 'STKaiti, KaiTi, SimSun, serif',
) {
  c.fillStyle = color
  c.font = `600 ${size}px ${face}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}

function disc(c: Brush, color: string, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
}

function stroke(c: Brush, color: string, width: number, ...points: number[]) {
  c.beginPath()
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.lineWidth = width
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.strokeStyle = color
  c.stroke()
}

function wash(c: Brush, top: number, bottom: number, start: string, end: string) {
  const paint = c.createLinearGradient(0, top, 0, bottom)
  paint.addColorStop(0, start)
  paint.addColorStop(1, end)
  c.fillStyle = paint
  c.fillRect(0, top, 1000, bottom - top)
}

function landscape(c: Brush, kind: Print) {
  const rnd = random(93)
  const sea = kind === 'harbour' || kind === 'cape',
    scroll = kind === 'scroll',
    route = kind === 'route'
  const w = scroll ? 500 : 1000,
    h = scroll ? 1000 : 600
  wash(c, 0, h, scroll ? '#e6dbbe' : sea ? '#739da7' : '#80b1c1', scroll ? '#fff8df' : '#ffdea4')
  disc(c, scroll ? red : '#ffedb5', sea ? 712 : 318, scroll ? 280 : 144, scroll ? 50 : 74)
  for (let i = 0; i < 60; i++) {
    const x = rnd() * w,
      y = (0.17 + rnd() * 0.31) * h
    stroke(c, '#fffde036', 2 + rnd() * 9, x, y, x + rnd() * 155, y)
  }
  const pine = (x: number, y: number, size: number, color: string) => {
    stroke(c, color, size * 0.04, x, y, x, y - size)
    for (let j = 0; j < 20; j++) {
      const py = y - size * (0.99 - j * 0.041)
      const span = size * (0.04 + 0.008 * j) * (0.65 + rnd() * 0.6)
      stroke(c, color, size * 0.036, x - span, py + size * 0.09, x, py, x + span * 0.86, py + size * 0.08)
    }
  }
  const palette = scroll
    ? ['#a7ac99', '#798f82', '#4c6a62', '#203d3c']
    : sea
      ? ['#a4a995', '#73918b', '#476f6a', '#234c4a']
      : ['#a3b5b6', '#7398a4', '#487785', '#214e5d']
  for (let row = 0; row < 4; row++) {
    const path: [number, number][] = []
    for (let x = -2; x <= w + 4; x += 3) {
      const a = x / w
      const detail = Math.sin(a * 39 + row) * 0.015 + Math.sin(a * 93) * 0.007 + rnd() * 0.01
      const waves = 0.079 * Math.sin(a * 8 + row * 1.83) + 0.053 * Math.cos(a * 17 + row)
      const altitude = (sea ? 0.48 + row * 0.05 : 0.39 + row * 0.133) + (waves + detail) * (sea ? 0.46 : 1)
      path.push([x, h * altitude])
    }
    c.beginPath()
    for (const [x, y] of path) c.lineTo(x, y)
    c.lineTo(w + 4, h)
    c.lineTo(-2, h)
    c.fillStyle = palette[row]
    c.fill()
    if (!sea && !scroll && row < 2) {
      path.forEach(([x, y]) => {
        const depth = Math.max(0, (row ? 288 : 214) - y) * (0.36 + rnd() * 0.56)
        if (depth > 0) stroke(c, '#fff8e4ba', 3.7, x, y + 1, x - depth * 0.35, y + depth)
      })
    }
    if (row >= 2) {
      for (let i = 0; i < path.length; i += 2) {
        const [x, y] = path[i]
        pine(x, y + 6, (sea ? 10 : 23) + rnd() * (row === 2 ? 23 : 55), palette[row])
      }
    }
    if (row < 3) wash(c, h * (0.31 + 0.13 * row), h, '#fff6de00', '#fff6de')
  }
  if (sea) {
    wash(c, 337, 600, '#649b9c', '#154a56')
    for (let i = 0; i < 490; i++) {
      const x = rnd() * 1000,
        y = 340 + rnd() * 258
      const lit = Math.abs(x - 712) < 18 + rnd() * (y - 320) * 0.54
      stroke(c, lit ? '#ffe7a8c0' : '#cde0d646', 1 + rnd() * 4, x, y, x + rnd() * 42, y)
    }
  }
  if (kind === 'cape') {
    c.beginPath()
    c.moveTo(0, 325)
    for (const [x, y] of [
      [138, 282],
      [385, 305],
      [482, 385],
      [496, 425],
      [556, 448],
      [619, 528],
      [702, 565],
      [727, 600],
      [0, 600],
    ])
      c.lineTo(x, y)
    c.fillStyle = '#253f42'
    c.fill()
    stroke(c, '#799359', 23, -40, 336, 134, 282, 382, 308, 483, 405)
    for (let i = 0; i < 5; i++) {
      const y = 104 + 39 * i,
        w = 32 + i * 4
      c.beginPath()
      c.moveTo(246 - w, y)
      c.lineTo(246 + w, y)
      c.lineTo(250 + w, y + 40)
      c.lineTo(242 - w, y + 40)
      c.fillStyle = i % 2 ? red : paper
      c.fill()
      if (i % 2 === 0) stroke(c, ink, 8, 252, y + 13, 252, y + 25)
    }
    stroke(c, ink, 21, 235, 275, 235, 291)
    stroke(c, ink, 12, 184, 103, 308, 103)
    stroke(c, ink, 54, 215, 74, 277, 74)
    disc(c, '#ffda78', 246, 74, 16)
    stroke(c, red, 16, 199, 49, 246, 24, 293, 49)
  }
  if (kind === 'harbour') {
    // A curved sail with a warm shadow along the leech.
    c.beginPath()
    c.moveTo(383, 145)
    c.quadraticCurveTo(290, 249, 269, 383)
    c.lineTo(383, 369)
    c.fillStyle = '#fff2c5'
    c.fill()
    c.beginPath()
    c.moveTo(397, 206)
    c.lineTo(468, 368)
    c.lineTo(397, 368)
    c.fillStyle = '#efba72'
    c.fill()
    stroke(c, ink, 6, 389, 136, 389, 402)
    stroke(c, red, 9, 390, 145, 351, 151)
    stroke(c, '#6d3434', 17, 258, 398, 279, 414, 451, 414, 476, 396)
    stroke(c, '#f9d18e', 5, 248, 394, 367, 399, 487, 390)
    for (let i = 0; i < 24; i++) {
      const x = 284 + rnd() * 119,
        y = 430 + rnd() * 130
      stroke(c, '#ffe3a965', 4, x, y, x + 10 + rnd() * 46, y)
    }
  }
  if (scroll) {
    pine(57, 966, 338, '#203d3c')
    pine(164, 970, 205, '#254844')
    Array.from('闲看山色').forEach((s, i) => word(c, s, 81, 90 + 49 * i, 38))
    c.fillStyle = red
    c.fillRect(60, 286, 42, 42)
    word(c, '山', 81, 309, 32, paper)
  }
  for (let i = 0; i < 5; i++) {
    const x = w * 0.54 + rnd() * 0.25 * w,
      y = h * (0.1 + rnd() * 0.12)
    stroke(c, '#264252cb', 3, x - 10, y - 4, x, y + 1, x + 12, y - 6)
  }
  if (route) {
    const stops = [
      [105, 431],
      [355, 369],
      [604, 381],
      [873, 302],
    ]
    stroke(c, paper, 16, ...stops.flat())
    stroke(c, red, 7, ...stops.flat())
    stops.forEach(([x, y], i) => {
      disc(c, red, x, y, 18)
      disc(c, paper, x, y, 10)
      word(c, ['海岬', '枫庭', '白雪', '云岭'][i], x, y + 55, 33, paper)
    })
    word(c, '山 海 线', 178, 79, 49, paper)
    word(c, 'COASTAL   RAILWAY', 179, 127, 20, paper, 'Georgia, serif')
  }
}

function signage(c: Brush, kind: Print) {
  if (kind === 'gate') {
    c.fillStyle = '#342520'
    c.fillRect(0, 0, 1000, 380)
    c.strokeStyle = '#b48955'
    c.lineWidth = 8
    c.strokeRect(22, 22, 956, 336)
    word(c, '秋 林 庭 院', 500, 201, 145, '#f3d69c')
  } else if (kind === 'station') {
    word(c, '白 雪 站', 500, 148, 151)
    word(c, 'B A I X U E', 500, 276, 44, ink, 'Georgia, serif')
    c.fillStyle = '#285775'
    c.fillRect(0, 326, 1000, 141)
    word(c, '←   枫 庭', 159, 400, 53, paper)
    word(c, '云 岭   →', 842, 400, 53, paper)
    disc(c, paper, 500, 395, 37)
    disc(c, red, 500, 395, 26)
  } else {
    c.fillStyle = ink
    c.fillRect(0, 0, 1000, 144)
    word(c, '白 雪 站   ·   列 车 时 刻', 500, 76, 62, paper)
    const board = [
      ['06  40', '海岬', '慢车'],
      ['09  15', '云岭', '慢车'],
      ['14  26', '枫庭', '区间'],
      ['18  05', '云岭', '区间'],
      ['21  30', '海岬', '夜行'],
    ]
    board.forEach(([time, stop, type], i) => {
      const y = 216 + i * 116
      word(c, time.replace('  ', '∶'), 185, y, 60, ink, 'Georgia, serif')
      word(c, stop, 512, y, 54)
      word(c, type, 819, y, 50, i === 4 ? red : ink)
      stroke(c, '#9f9c83', 3, 52, y + 55, 948, y + 55)
    })
  }
}

function writing(c: Brush, kind: Print) {
  if (kind === 'chime' || kind === 'poem') {
    const chime = kind === 'chime'
    const lines = chime ? ['听 风'] : ['风吹过廊下', '一片红叶', '落进茶里']
    lines.forEach((s, i) =>
      Array.from(s).forEach((ch, j) => {
        word(c, ch, chime ? 150 : 575 - 145 * i, 170 + j * (chime ? 192 : 128), chime ? 156 : 87)
      }),
    )
    c.fillStyle = red
    c.fillRect(99, 766, 101, 101)
    word(c, '白', 150, 820, 78, paper)
    return
  }
  const letter = kind === 'letter'
  const lines = letter
    ? ['给路过的人', '晚饭前还有一点光，', '够我们坐在门口，', '等一朵云慢慢散开。']
    : kind === 'guestbook'
      ? ['旅人留言簿', '雪停了。', '下一班车到来之前，', '再坐一会儿吧。']
      : ['云岭 · 观测手记', '午后   东南风', '云量   三成', '看见一只纸鸢。']
  const w = letter ? 800 : 1320
  if (!letter) {
    stroke(c, '#c5b89d', 7, 656, 12, 656, 988)
    stroke(c, '#ede1c0', 14, 673, 8, 673, 997)
  }
  lines.forEach((line, i) => {
    const y = 181 + i * 165
    const x = letter ? 395 : 325
    word(c, line, x, y, letter ? 58 : 51, i ? '#62533c' : ink)
    stroke(c, '#aaa78c', 2, 63, y + 60, x * 2 - 63, y + 60)
  })
  if (!letter) {
    c.save()
    c.translate(731, 144)
    c.scale(0.52, 0.52)
    landscape(c, kind === 'guestbook' ? 'route' : 'peaks')
    c.restore()
    word(c, kind === 'guestbook' ? '白 雪 站' : '云 岭 气 象 屋', 991, 575, 43)
    for (let j = 0; j < 3; j++) stroke(c, '#b8b296', 2, 752, 658 + 91 * j, 1224, 658 + 91 * j)
  }
  disc(c, red, w - 129, 866, 61)
  word(c, '余', w - 129, 868, 72, paper)
}

// Original paper illustrations baked once on scene creation, then released by disposeScene.
export function print(
  parent: T.Object3D,
  kind: Print,
  at: Point,
  width: number,
  height: number,
  yaw = 0,
  flat = false,
) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  if (!c) return
  const w = kind === 'scroll' ? 500 : kind === 'chime' ? 300 : flat ? (width / height) * 1000 : 1000
  const h =
    flat || kind === 'scroll' || kind === 'chime'
      ? 1000
      : ['harbour', 'peaks', 'route'].includes(kind)
        ? 600
        : Math.round((height / width) * 1000)
  const scale = (flat || kind === 'chime' ? 512 : 768) / Math.max(w, h)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  c.scale(canvas.width / w, canvas.height / h)
  c.fillStyle = paper
  c.fillRect(0, 0, w, h)
  if (kind === 'chime' || flat) writing(c, kind)
  else if (['gate', 'station', 'timetable'].includes(kind)) signage(c, kind)
  else landscape(c, kind)
  const rnd = random(785)
  for (let i = 0; i < 10500; i++) {
    c.fillStyle = i % 2 === 0 ? '#5a332219' : '#fffcdb2b'
    c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1.5)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshLambertMaterial({
    map,
    emissiveMap: map,
    emissive: kind === 'station' ? 0x5a5752 : 0x24221d,
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(width, height), material)
  sheet.name = 'margin-' + kind
  sheet.position.set(...at)
  sheet.rotation.set(flat ? -Math.PI / 2 : 0, yaw, 0, 'YXZ')
  sheet.receiveShadow = true
  parent.add(sheet)
  return sheet
}
