import { type Model, type Point } from './model'
import { random } from './shapes'

export const limestone = [0x82796b, 0x958a7a, 0xa09788, 0x847969, 0x93877a, 0xa79b87, 0x988c79]

// Stones follow the batter of the wall. A narrow reveal along each side
// exposes the mortar cylinder without a coplanar face on the surface.
export function courses(m: Model, scale: number, y0: number, y1: number, r0: number, r1: number, rows: number) {
  const rnd = random(91 + rows)
  for (let j = 0; j < rows; j++) {
    const n = 23 + (j % 4),
      step = (y1 - y0) / rows
    const a0 = j * 2.4
    const cuts = Array.from(
      { length: n + 1 },
      (_, k) => a0 + ((k + (k === 0 || k === n ? 0 : 0.4 * rnd() - 0.2)) * Math.PI * 2) / n,
    )
    for (let i = 0; i < n; i++) {
      const base = y0 + step * j + 0.009,
        top = base + step - 0.017
      const a = cuts[i] + 0.0036,
        b = cuts[i + 1] - 0.0036
      const relief = 0.038 + 0.024 * rnd()
      const c = limestone[Math.floor(rnd() * limestone.length)]
      const p = (angle: number, h: number, offset: number): Point => {
        const r = scale * (r0 + ((r1 - r0) * (h - y0)) / (y1 - y0) + offset)
        return [r * Math.sin(angle), h * scale, r * Math.cos(angle)]
      }
      const quad = (u: Point, v: Point, w: Point, s: Point) => {
        m.face(c, u, v, w)
        m.face(c, u, w, s)
      }
      for (let k = 0; k < 3; k++) {
        const left = a + ((b - a) * k) / 3,
          right = a + ((b - a) * (k + 1)) / 3
        const lo = p(left, base + 0.018, relief),
          ro = p(right, base + 0.018, relief)
        const hi = p(left, top - 0.023, relief),
          rh = p(right, top - 0.023, relief)
        quad(lo, ro, rh, hi)
        quad(hi, rh, p(right, top, -0.012), p(left, top, -0.012))
        quad(p(left, base, -0.012), p(right, base, -0.012), ro, lo)
        if (k === 0) quad(p(left, base, -0.013), lo, hi, p(left, top, -0.013))
        if (k === 2) quad(ro, p(right, base, -0.013), p(right, top, -0.013), rh)
      }
    }
  }
}
