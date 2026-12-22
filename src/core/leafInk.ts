import * as T from 'three'
import { random, smooth } from './shapes'

let shared: T.DataTexture | undefined

export type Spray = 'oak' | 'maple' | 'ginkgo' | 'bamboo' | 'fir' | 'snow'

// Full-size individual leaves for the last few metres of a walk. These
// sit on folded blades, with the midrib running from the base to the tip.
const tileSize = 256
export const tile: Record<Spray, number> = { oak: 0, maple: 1, ginkgo: 2, bamboo: 3, fir: 4, snow: 4 }
export const solid = 5
export function leafInk() {
  if (shared) return shared
  const width = tileSize * 3,
    height = tileSize * 2
  const pixels = new Uint8ClampedArray(width * height * 4)
  const rnd = random(2166)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 218
  }
  for (let shape = 0; shape < 6; shape++) {
    const put = (x: number, y: number, light: number, warm: number) => {
      const i = ((y + Math.floor(shape / 3) * tileSize) * width + x + (shape % 3) * tileSize) * 4
      const grain = shape === solid ? 0 : (rnd() - 0.5) * 0.052
      pixels[i] = 255 * (light * (1 + warm) + grain)
      pixels[i + 1] = 255 * (light + grain)
      pixels[i + 2] = 255 * (light * (1 - warm * 0.94) + grain)
      pixels[i + 3] = 255
    }
    for (let y = 2; y < 254; y++)
      for (let x = 2; x < 254; x++) {
        const u = (x + 0.5 - 128) / 123,
          a = Math.abs(u),
          t = (y - 3) / 250
        if (t < 0 || t > 1) continue
        if (shape === solid) {
          put(x, y, 1, 0)
          continue
        }
        if (shape === tile.fir) {
          if (a < 0.011 + 0.023 * (1 - t)) put(x, y, 0.54 + 0.37 * t, 0.1)
          continue
        }
        let light = 0.72 + t * 0.2,
          warm = 0.057
        let vein = a,
          edge = 0
        if (shape === tile.maple) {
          const h = t - 0.302
          const angle = Math.atan2(u * 0.667, h)
          const lobe = Math.min(3, Math.round(Math.abs(angle) * 1.342))
          const d = Math.abs(angle) - lobe * 0.745
          const r = Math.hypot(h, u * 0.667)
          const length = [0.69, 0.586, 0.421, 0.247][lobe]
          const serration = 0.024 * Math.sin(d * 89 + Math.sin(angle * 36))
          const outer = length * (1 - 0.56 * Math.abs(Math.sin(d * 4.22)) ** 0.85 + serration)
          if ((r > outer || Math.abs(angle) > 2.53) && !(a < 0.014 && t < 0.32)) continue
          vein = r * Math.abs(Math.sin(d)) * 1.82
          edge = r / outer
          light += 0.055 * Math.sin(angle * 8.42) + 0.05 * edge
          warm = 0.067 + 0.08 * edge
        } else if (shape === tile.ginkgo) {
          const w = 0.022 + 1.25 * t + 0.016 * Math.sin(29 * t)
          const angle = Math.atan2(a * 0.78, t + 0.016)
          const top =
            0.988 -
            0.282 * u * u -
            0.123 * Math.exp(-155 * u * u) +
            0.018 * Math.sin(angle * 53) +
            0.012 * Math.cos(angle * 98)
          if (a > w || t > top) continue
          edge = t / top
          light += 0.099 * Math.cos(angle * 36) + 0.042 * Math.sin(angle * 108) + 0.062 * edge
          vein = Math.abs(Math.sin(angle * 18)) * t * 0.12
          warm = 0.122 - 0.112 * edge
        } else {
          const reed = shape === tile.bamboo
          const w = (0.018 + 0.94 * Math.sin(Math.PI * t) ** (reed ? 0.95 : 0.69)) * (1.085 - 0.19 * t)
          const lip = reed ? w : w * (0.961 + 0.027 * Math.sin(41 * t + u) + 0.012 * Math.cos(130 * t))
          if (a > lip) continue
          edge = a / lip
          if (!reed) {
            const lines = (t - 0.292 * a + 0.073 * a * a) * 8.3
            vein = Math.min(a, Math.abs(lines - Math.round(lines)) * 0.188 + 0.006 + a * 0.013)
          }
          light += 0.061 * u + 0.037 * Math.sin(t * 33 - a * 9)
        }
        light += 0.196 * (1 - smooth(0.005, 0.029, vein)) + 0.098 * smooth(0.89, 1, edge)
        put(x, y, light, warm)
      }
    if (shape === tile.fir) {
      // Alternating needles. Gaps remain visible between the new shoots.
      for (const side of [-1, 1])
        for (let j = 0; j < 33; j++) {
          const t = (j + 0.21 + rnd() * 0.63) / 33
          const span = (0.66 + 0.33 * rnd()) * (1 - 0.77 * t ** 2)
          const rise = (0.065 + 0.082 * rnd()) * (1 - t ** 5)
          const value = 0.59 + 0.24 * t + 0.25 * rnd()
          const width = 0.006 + 0.007 * rnd()
          for (let i = 0; i <= 115; i++) {
            const s = i / 115
            const y = (t + rise * (s * 0.69 + 0.31 * s * s)) * 236 + 5
            const x = Math.round(128 + side * span * 118 * s)
            const radius = 245 * width * Math.sin(0.146 + s * 2.99) ** 0.65
            for (let k = Math.floor(y - radius); k < y + radius && k < 254; k++) {
              if (k > 1) put(x, k, value * (0.8 + 0.23 * s + 0.08 * Math.cos((k - y) * 0.78)), 0.02)
            }
          }
        }
    }
  }
  const texture = new T.DataTexture(new Uint8Array(pixels.buffer), width, height)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.anisotropy = 4
  texture.generateMipmaps = true
  texture.needsUpdate = true
  texture.userData.shared = true
  shared = texture
  return texture
}
