import * as T from 'three'

// Pattern painted on the curved glass itself. Every quarter has a separate
// fish, so the design also reads from the pond side of the pavilion.
export function chimeEnamel(parent: T.Object3D, shell: T.LatheGeometry) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 512
  const c = canvas.getContext('2d')
  if (!c) return
  c.translate(0, 512)
  c.scale(1, -1)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(384 * i + 188, 129 + 23 * Math.cos(i * 3.1))
    c.rotate(0.21 * Math.cos(i * Math.PI))
    const paint = i % 2 ? '#d34b28' : '#e96527'
    c.fillStyle = paint
    c.beginPath()
    c.moveTo(93, 0)
    c.bezierCurveTo(99, 49, 20, 55, -49, 0)
    c.bezierCurveTo(12, -42, 75, -49, 93, 0)
    c.fill()
    c.beginPath()
    c.moveTo(-41, 1)
    c.bezierCurveTo(-62, 15, -59, 44, -129, 57)
    c.bezierCurveTo(-108, 38, -102, 9, -74, 1)
    c.bezierCurveTo(-102, -4, -108, -46, -137, -55)
    c.bezierCurveTo(-74, -52, -63, -14, -41, 1)
    c.fill()
    c.fillStyle = '#ffd396'
    for (const s of [-1, 1]) {
      c.beginPath()
      c.ellipse(9, s * 34, 38, 12, s * -0.55, 0, Math.PI * 2)
      c.fill()
    }
    for (const [x, y, r, color] of [
      [65, 13, 11, '#fff9de'],
      [68, 14, 7, '#273c40'],
      [70, 16, 2.8, '#fffbe3'],
      [-23, 1, 10, '#fff1c7'],
      [37, -17, 15, '#fff1c7'],
    ] as const) {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }
    c.strokeStyle = '#f4fff9'
    c.lineWidth = 4
    for (const [x, y, r] of [
      [121, 14, 7],
      [149, 41, 12],
      [128, 74, 17],
    ]) {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
  }
  c.lineWidth = 4
  for (let i = 0; i < 2; i++) {
    c.strokeStyle = i ? '#f1f7db' : '#79bcb3'
    c.beginPath()
    for (let x = 0; x <= 1536; x += 4) c.lineTo(x, 21 + 12 * i + 8 * Math.sin((x * Math.PI) / 96 + i))
    c.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const art = new T.Mesh(
    shell,
    new T.MeshLambertMaterial({ map, alphaTest: 0.38, side: T.DoubleSide, emissiveMap: map, emissive: 0x454035 }),
  )
  art.scale.set(1.008, 1, 1.008)
  art.name = 'chime-enamel'
  parent.add(art)
}
