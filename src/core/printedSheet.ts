import * as T from 'three'
import { random } from './shapes'

let fibres: HTMLCanvasElement | undefined

// Composite a small, translucent grain tile onto the print. Reading an entire
// painted canvas back to the CPU would also wait for outstanding WebGL draws.
function grainTile() {
  if (fibres) return fibres
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const c = tile.getContext('2d')
  if (!c) return tile
  const pixels = c.createImageData(tile.width, tile.height)
  const rnd = random(128)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = rnd() + rnd() - 1
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = grain > 0 ? 255 : 0
    pixels.data[i + 3] = Math.abs(grain) * 31
  }
  c.putImageData(pixels, 0, 0)
  fibres = tile
  return tile
}

// Local pigment and fibres. Geometry can also be built headlessly for collision tests.
export function printedSheet(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return null
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  const c = sheet.getContext('2d')
  if (!c) return null
  c.save()
  paint(c)
  c.restore()
  const grain = c.createPattern(grainTile(), 'repeat')
  if (grain) {
    c.fillStyle = grain
    c.fillRect(0, 0, width, height)
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
