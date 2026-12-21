import * as T from 'three'
import { random } from '../../core/shapes'

// Paint once in the flat sheet's coordinates. Mipmaps let distant views keep
// the big colour shapes without sparkling from individual fibres and gilt lines.
function paintedPaper() {
  if (typeof document === 'undefined') return null
  const page = document.createElement('canvas')
  page.width = 1200
  page.height = 1080
  const ctx = page.getContext('2d')
  if (!ctx) return null
  const c = ctx
  const rng = random(4529)
  const indigo = '#183d50',
    gold = '#f6c86b',
    paper = '#fff0c6',
    red = '#c33722'
  c.scale(1.2, 1.2)
  const path = (d: string, fill: string | CanvasGradient, line?: string, width = 1) => {
    const s = new Path2D(d)
    c.fillStyle = fill
    c.fill(s)
    if (line) {
      c.strokeStyle = line
      c.lineWidth = width
      c.stroke(s)
    }
  }
  const circle = (x: number, y: number, r: number, color: string | CanvasGradient) => {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = color
    c.fill()
  }
  const linear = (y: number, h: number, ...colors: string[]) => {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  c.fillStyle = linear(70, 400, '#e4ac66', '#ffdf9d', '#ffedc1', '#f9c479')
  c.fillRect(0, 0, 1000, 900)
  // A cinnabar sun seen through narrow banks of mist.
  circle(564, 287, 119, '#f9d67f')
  circle(564, 287, 114, paper)
  circle(564, 287, 110, linear(177, 190, '#bd241b', '#ef4722', '#f59844'))
  c.lineCap = 'round'
  for (let i = 0; i < 44; i++) {
    const x = 146 + rng() * 709,
      y = 195 + rng() * 196
    c.fillStyle = i % 2 ? '#fff6cb80' : '#ffedac9c'
    c.fillRect(x, y, 12 + rng() * 98, 0.6 + rng() * 1.8)
  }
  function cloud(x: number, y: number, size: number) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    path(
      'M-126 7 Q-90 4 -56 4 Q-49 -10 -36 -5 Q-20 -35 -1 -16 Q13 -19 20 -6 Q48 -12 61 3 L128 7 Q36 13 -126 7',
      paper,
      '#d99849',
      1.8,
    )
    path('M-60 16 Q-14 12 58 16 Q14 19 -60 16', '#fff6d6')
    c.restore()
  }
  cloud(378, 208, 0.69)
  cloud(690, 272, 0.92)
  cloud(259, 317, 1.16)
  // Freehand ridgelines and a few crags, fading into the paper below.
  for (let layer = 0; layer < 4; layer++) {
    const offset = layer * 71
    const high = [335, 371, 455, 534][layer],
      tone = ['#799d99', '#507e82', '#286074', '#173f56'][layer]
    const ridge = (x: number) =>
      high +
      36 * Math.sin(0.012 * x + offset) +
      17 * Math.cos(0.025 * x + layer) +
      7 * Math.sin(0.076 * x + offset) +
      1.7 * Math.sin(0.39 * x)
    c.beginPath()
    c.moveTo(0, 900)
    for (let x = 0; x <= 1000; x += 2) c.lineTo(x, ridge(x) + rng() * 3)
    c.lineTo(1000, 900)
    c.closePath()
    c.fillStyle = linear(high - 42, 135, tone, layer < 3 ? '#ebdbaa' : '#266578')
    c.fill()
    for (let j = 0; j < 210; j++) {
      const x = rng() * 1000,
        y = ridge(x)
      c.fillStyle = j % 3 ? '#fcf0c335' : '#112f4129'
      c.beginPath()
      c.moveTo(x, y + 4)
      c.lineTo(x - 6, y + 13)
      c.lineTo(x - 26, y + 18 + rng() * 22)
      c.fill()
    }
  }
  // Paired swallows. Long pointed wings and a split tail read at arm's length.
  function swallow(x: number, y: number, s: number, angle: number) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(s, s)
    path(
      'M-65 -60 Q-18 -52 -4 -14 Q4 -28 11 -13 Q43 -38 84 -22 Q52 -20 22 5 L10 9 L20 47 L1 21 L-25 44 L-7 9 Q-22 -6 -33 -24 Q-45 -47 -65 -60',
      '#142f3c',
    )
    path('M-5 0 Q0 11 11 -4 Q1 25 -5 0', paper)
    c.restore()
  }
  swallow(349, 262, 0.75, 0.44)
  swallow(435, 233, 0.49, 0.27)
  // Reserve on the lower panel. Alternating overlapping wave crests.
  path('M 0 484 Q230 636 506 570 T1000 529 L1000 900 L0 900Z', '#1c495f', gold, 4)
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 12; i++) {
      const x = 75 + i * 76 + (j % 2) * 38,
        y = 620 + j * 29
      for (let n = 0; n < 7; n++) circle(x, y, 42 - 5.3 * n, n % 2 ? '#235467' : n === 0 ? '#f3c66b' : '#79aa9d')
    }
  // Folded edge, contrasting corner patches and fine double rules.
  const frame = 'M500 0 L1000 372 L500 900 L0 372 Z'
  const border = (stroke: string, width: number) => {
    c.strokeStyle = stroke
    c.lineJoin = 'round'
    c.lineWidth = width
    c.stroke(new Path2D(frame))
  }
  border(indigo, 103)
  border(gold, 93)
  border(indigo, 86)
  border(paper, 50)
  border(red, 43)
  border('#8a251e', 11)
  const corners = [
    [500, 0, 0],
    [500, 900, Math.PI],
    [0, 372, -1.51],
    [1000, 372, 1.51],
  ]
  for (const [x, y, a] of corners) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    path('M-150 -12L150 -12 L144 82 Q36 59 0 134 Q-36 59 -144 82Z', red, gold, 4)
    path('M-97 67Q-40 64 0 121Q40 64 97 67Q40 56 0 112Q-40 56 -97 67', gold)
    for (let j = 0; j < 5; j++) {
      c.save()
      c.translate(0, 68)
      c.rotate(j * Math.PI * 0.4)
      path('M0 -6 Q-22 -27 0 -32 Q22 -27 0 -6', paper)
      c.restore()
    }
    circle(0, 68, 6, gold)
    c.restore()
  }
  // The folds follow the frame beneath the paper. These are not decals
  // suspended above the surface, so both sides share one unbroken print.
  for (const horizontal of [true, false]) {
    c.save()
    c.translate(500, 372)
    if (horizontal) c.rotate(Math.PI / 2)
    const shadow = c.createLinearGradient(-15, 0, 15, 0)
    ;['#71311800', '#71311835', '#ffecab65', '#87441a12', '#87441a00'].forEach((color, i) =>
      shadow.addColorStop(i / 4, color),
    )
    c.fillStyle = shadow
    c.fillRect(-15, -560, 30, 1120)
    c.restore()
  }
  // Fibres at two scales, and a little uneven absorption of pigment.
  for (let i = 0; i < 17500; i++) {
    const x = rng() * 1000,
      y = rng() * 900
    c.strokeStyle = i % 3 ? '#fffbd335' : '#75381431'
    c.lineWidth = 0.35 + rng() * 0.72
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + rng() * 6, y + 2, x + rng() * 13 - 5, y + rng() * 7 - 3)
    c.stroke()
  }
  const sheet = c.getImageData(0, 0, page.width, page.height)
  const data = sheet.data
  for (let i = 0; i < data.length; i += 4) {
    const grain = (rng() + rng() - 1) * 20
    for (let k = i; k < i + 3; k++) data[k] += grain
  }
  c.putImageData(sheet, 0, 0)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function kitePaper() {
  const material = new T.MeshLambertMaterial({ map: paintedPaper(), side: T.DoubleSide, color: 0xfff8ee })
  // Transmitted sunlight follows the normal of the opposite side.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #if NUM_DIR_LIGHTS > 0
        float transmit=max(0.,-dot(normal,directionalLights[0].direction));
        outgoingLight += diffuseColor.rgb * directionalLights[0].color * vec3(.209,.178,.139)*transmit;
      #endif
      if(!gl_FrontFacing)outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.31,.61,.08))),.16);
      #include <opaque_fragment>
    `,
    )
  }
  return material
}
