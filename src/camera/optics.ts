// Some WebKit versions support CSS filters but not the 2D canvas equivalent.
// Use the same colour wash for the preview and the PNG on those devices.
const supportsFilter = 'filter' in CanvasRenderingContext2D.prototype
export const filters = [
  { name: '原片', css: 'none', tint: 'transparent' },
  {
    name: '暖阳胶片',
    css: supportsFilter ? 'sepia(21%) saturate(124%) contrast(103%)' : 'none',
    tint: supportsFilter ? '#ffa94c12' : '#ffa94c26',
  },
  {
    name: '清冷阴天',
    css: supportsFilter ? 'saturate(67%) contrast(94%) brightness(102%)' : 'none',
    tint: supportsFilter ? '#628ebb22' : '#7798b93d',
  },
]

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建画布')
  return ctx
}

// Reuse one translucent grain tile in the live overlay and on the negative.
export function makeGrain() {
  const ctx = surface(128, 128)
  const pixels = ctx.createImageData(128, 128)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = Math.random() * 255
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value
    pixels.data[i + 3] = 8
  }
  ctx.putImageData(pixels, 0, 0)
  return ctx.canvas
}

function encode(canvas: HTMLCanvasElement, format: string) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('照片编码失败'))), format, 0.87)
  })
}

// Read the WebGL drawing buffer synchronously, before the browser clears it.
// Only the image and optical effects are copied, never the viewfinder UI.
export async function expose(
  source: HTMLCanvasElement,
  filter: (typeof filters)[number],
  grain: HTMLCanvasElement,
) {
  const { width, height } = source
  const ctx = surface(width, height)
  if (supportsFilter) ctx.filter = filter.css
  ctx.drawImage(source, 0, 0)
  if (supportsFilter) ctx.filter = 'none'
  ctx.fillStyle = filter.tint
  ctx.fillRect(0, 0, width, height)

  ctx.save()
  ctx.scale(width, height)
  const shade = ctx.createRadialGradient(0.5, 0.5, 0.26, 0.5, 0.5, Math.SQRT1_2)
  shade.addColorStop(0, '#04171300')
  shade.addColorStop(1, '#04171348')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 1, 1)
  ctx.restore()
  const noise = ctx.createPattern(grain, 'repeat')
  if (noise) {
    ctx.fillStyle = noise
    ctx.fillRect(0, 0, width, height)
  }

  const ratio = Math.min(1, 480 / Math.max(width, height))
  const thumbCtx = surface(Math.round(width * ratio), Math.round(height * ratio))
  thumbCtx.imageSmoothingQuality = 'high'
  thumbCtx.drawImage(ctx.canvas, 0, 0, thumbCtx.canvas.width, thumbCtx.canvas.height)
  const [image, thumb] = await Promise.all([
    encode(ctx.canvas, 'image/png'),
    encode(thumbCtx.canvas, 'image/jpeg'),
  ])
  return { image, thumb }
}
