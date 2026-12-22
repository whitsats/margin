import * as T from 'three'
import { random } from './shapes'

const atlases = new Map<BiomeAtlasKind, T.DataTexture>()

export type BiomeAtlasKind = 'temperate' | 'winter' | 'autumn'
type Blade = 'maple' | 'ginkgo' | 'oak' | 'bamboo' | 'cypress' | 'fir' | 'snow' | 'twig'

// Local coordinates are relative to the centre of one leaf. A single atlas
// contains whole twigs, including the negative space between adjacent shoots.
export function* buildBiomeLeafAtlas(kind: BiomeAtlasKind) {
  const shared = atlases.get(kind)
  if (shared) return shared
  const size = 512,
    width = size * 2
  const rgba = new Uint8ClampedArray(width * width * 4)
  const tiles: Blade[] =
    kind === 'autumn' ? ['maple', 'ginkgo', 'fir', 'bamboo'] : ['oak', 'cypress', 'fir', 'snow']
  const rnd = random(3187)

  // Carry midtones through transparent texels for the smaller mip levels.
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = rgba[i + 1] = rgba[i + 2] = 184
  }
  for (const [tile, species] of tiles.entries()) {
    if ((kind === 'winter' && tile < 2) || (kind === 'temperate' && tile === 3)) continue
    yield
    const offset = (tile % 2) * size + Math.floor(tile / 2) * size * width
    const winter = species === 'snow'
    const conifer = species === 'fir' || winter
    const narrow = species === 'bamboo'
    const paint = (
      shape: Blade,
      cx: number,
      cy: number,
      a: number,
      len: number,
      breadth: number,
      tone: number,
    ) => {
      const cos = Math.cos(a),
        sin = Math.sin(a)
      const rx = Math.abs(len * cos) + Math.abs(breadth * sin)
      const ry = Math.abs(len * sin) + Math.abs(breadth * cos)
      const x0 = Math.max(5, Math.floor((cx - rx) * size)),
        y0 = Math.max(5, Math.floor((cy - ry) * size))
      const x1 = Math.min(size - 5, (cx + rx) * size),
        y1 = Math.min(size - 5, (cy + ry) * size)
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const dx = x / size - cx,
            dy = y / size - cy
          const u = (dx * cos + dy * sin) / len,
            v = (dy * cos - dx * sin) / breadth
          if (Math.abs(u) > 1 || Math.abs(v) > 1) continue
          let fold = v
          if (shape === 'maple') {
            const angle = Math.atan2(v, u + 0.18)
            const lobe = Math.max(0, 1 - Math.abs(angle) * 0.21)
            const tip = 0.42 + lobe * (0.14 + 0.61 * Math.pow(0.5 + 0.5 * Math.cos(angle * 7.7), 2))
            if ((u + 0.18) ** 2 + v * v > tip * tip) continue
            fold = Math.sin(7.7 * angle)
          } else if (shape === 'ginkgo') {
            const w = Math.abs(v)
            if (w > 0.57 * (u + 1) + 0.06 || u > 0.95 - 0.72 * v * v - 0.23 * Math.exp(-160 * v * v)) continue
            fold = Math.sin(28 * Math.atan2(v, u + 1)) * 0.56 + v * 0.45
          } else if (shape === 'oak') {
            if (v * v > (1 - u * u) * (0.82 + 0.14 * Math.cos(u * 14))) continue
          } else if (shape !== 'twig' && Math.abs(v) > 1 - u * u) continue
          const k = (offset + y * width + x) * 4
          const light = tone * (0.94 + 0.12 * u + 0.08 * fold + 0.12 * Math.exp(-125 * fold * fold))
          rgba[k] = light * (winter ? 0.98 : 1.04)
          rgba[k + 1] = light * (1 + 0.068 * u)
          rgba[k + 2] = light * (winter ? 1.04 : 0.92)
          rgba[k + 3] = 255
        }
      }
    }
    if (species === 'cypress') {
      // Short paired scales overlap along each ascending terminal shoot.
      const seed = random(477)
      const axis = (x: number, y: number, a: number, len: number, w: number, tone: number) => {
        paint('twig', x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, a, len * 0.5, w, tone)
      }
      axis(0.5, 0.02, Math.PI / 2, 0.926, 0.008, 106)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 14; i++) {
          if (i % 4 === 0) yield
          const t = (i + 0.8 * seed()) / 14
          const x = 0.5,
            y = 0.045 + 0.833 * t
          const spread = (0.325 + 0.106 * seed()) * (0.73 + 0.31 * Math.sin(5 * t)) * (1 - 0.62 * t * t)
          const rise = (0.209 + 0.17 * seed()) * (1 - 0.72 * t * t)
          const tone = 116 + 44 * seed() + 44 * t
          axis(x, y, Math.atan2(rise, side * spread), Math.hypot(spread, rise), 0.005, tone * 0.76)
          for (let j = 0; j < 11; j++) {
            const s = (j + 0.28 * seed()) / 11
            const a =
              Math.atan2(rise, side * spread) + (j % 2 ? -1 : 1) * side * (0.39 + 0.73 * seed()) * (1 - 0.6 * s)
            const length = (0.064 + 0.079 * seed()) * (1 - 0.62 * s * s)
            const px = x + side * s * spread,
              py = y + s * rise
            const gain = tone + 38 * seed() + 23 * s
            axis(px, py, a, length, 0.004, gain * 0.85)
            for (let q = 0; q < 9; q++) {
              const f = q / 9
              const angle = a + (q % 2 ? 1 : -1) * (0.28 + 0.32 * seed()) * (1 - 0.72 * f)
              paint(
                'cypress',
                px + length * f * Math.cos(a),
                py + length * f * Math.sin(a),
                angle,
                0.011 + 0.006 * seed(),
                0.0045 + 0.003 * seed(),
                gain - 27 + f * 53,
              )
            }
          }
        }
      }
      continue
    }
    const shoot = (x: number, y: number, a: number, length: number, count: number) => {
      const dx = Math.cos(a) * length,
        dy = Math.sin(a) * length
      paint('twig', x + dx * 0.5, y + dy * 0.5, a, length * 0.5, 0.004, winter ? 190 : 105)
      for (let i = 0; i < count; i++) {
        const t = (i + 0.6 + rnd() * 0.4) / count
        const side = i % 2 ? -1 : 1
        const theta = a + side * (0.52 + rnd() * 0.97) * (1 - 0.44 * t)
        const s = (0.034 + rnd() * 0.027) * (conifer ? 0.92 : narrow ? 1.46 : 1)
        const r = s * (conifer ? (winter ? 0.27 : 0.225) : narrow ? 0.21 : 0.94)
        const reach = s * (conifer || narrow ? 0.78 : 0.48)
        const tx = x + dx * t + Math.cos(theta) * reach,
          ty = y + dy * t + Math.sin(theta) * reach
        const base = winter ? 194 : 124
        paint(species, tx, ty, theta, s, r, base + 46 * t + rnd() * (winter ? 28 : 82))
      }
    }
    if (conifer) {
      // Both layers use the same branch order. Leave gaps in the snow
      // between tufts and along the ends of the outermost needles.
      const fan = random(6583)
      paint('twig', 0.5, 0.48, Math.PI / 2, 0.47, winter ? 0.018 : 0.009, winter ? 202 : 111)
      for (let i = 0; i < 34; i++) {
        if (i % 8 === 0) yield
        const t = (i + 0.58 * fan()) / 34,
          side = i % 2 ? -1 : 1
        const a = Math.PI / 2 + side * (1.02 + 0.35 * fan() - 0.33 * t)
        const len = (0.31 + fan() * 0.107) * (1 - 0.86 * t * t)
        const coat = 0.62 + 0.39 * fan()
        const y = 0.028 + 0.84 * t
        if (!winter) {
          shoot(0.5, y, a, len, Math.ceil(61 * len) + 5)
          continue
        }
        const n = Math.ceil(len * coat * 41)
        for (let j = 0; j < n; j++) {
          const v = (j + 0.4) / n
          const r = (0.021 + 0.014 * rnd()) * (1 - 0.37 * v)
          const x = v * len * coat
          paint('snow', 0.5 + x * Math.cos(a), y + x * Math.sin(a), a, 1.29 * r, r, 180 + 30 * v + 26 * rnd())
        }
      }
    } else {
      const stems = narrow ? 8 : 13
      for (let i = 0; i < stems; i++) {
        if (i % 4 === 0) yield
        const a = ((i + rnd() * 0.6) * 2 * Math.PI) / stems
        const len = 0.28 + 0.135 * rnd()
        shoot(0.5, 0.5, a, len, narrow ? 11 : 13)
        if (!narrow)
          shoot(0.5 + 0.49 * len * Math.cos(a), 0.5 + 0.49 * len * Math.sin(a), a + 0.72, 0.14 + rnd() * 0.07, 6)
      }
    }
  }
  const atlas = new T.DataTexture(new Uint8Array(rgba.buffer), width, width)
  atlas.magFilter = T.LinearFilter
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.anisotropy = 4
  atlas.generateMipmaps = true
  atlas.needsUpdate = true
  atlas.userData.shared = true
  atlases.set(kind, atlas)
  return atlas
}
