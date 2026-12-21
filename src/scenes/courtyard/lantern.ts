import { type Model, type Point } from '../../core/model'
import { leaf } from '../../core/props'
import { random } from '../../core/shapes'
import { stone, stoneLight, darkWood } from './timber'

// The corner height grows towards the eaves, while the crown stays round.
// Keep the undercut visible to a walker approaching from below the bridge.
export function lanternRoof(m: Model, seed: number) {
  const rnd = random(731 + Math.round(100 * Math.abs(seed)))
  const profile = [
    [0.08, 1.664],
    [0.243, 1.663],
    [0.32, 1.68],
    [0.467, 1.701],
    [0.511, 1.716],
    [0.515, 1.769],
    [0.499, 1.784],
    [0.399, 1.801],
    [0.314, 1.833],
    [0.245, 1.866],
    [0.184, 1.917],
    [0.137, 1.982],
    [0.122, 2.019],
    [0, 2.022],
  ]
  const polar = (r: number, h: number, a: number): Point => {
    const weight = (r / 0.511) ** 2
    const corners = (1 - Math.cos(4 * a)) * 0.5
    const d = r * (1 + weight * (corners * 0.212 - 0.045))
    return [d * Math.sin(a), h + weight * (0.121 * corners - 0.026), d * Math.cos(a)]
  }
  const n = 40
  for (let i = 1; i < profile.length; i++) {
    const [ri, hi] = profile[i - 1],
      [ro, ho] = profile[i]
    const c = i === 4 || i === 2 ? 0x55554e : i === 5 || i === 8 ? stoneLight : stone
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n,
        b = ((j + 1) * 2 * Math.PI) / n
      const p = polar(ri, hi, a),
        q = polar(ri, hi, b),
        r = polar(ro, ho, b),
        s = polar(ro, ho, a)
      m.face(c, p, q, r)
      if (ro) m.face(c, p, r, s)
    }
  }
  for (let j = 0; j < 4; j++) {
    const a = ((j + 0.5) * Math.PI) / 2
    m.curve(
      0x8d8975,
      profile.slice(6, 13).map(([r, h]) => polar(r, h + 0.003, a)),
      0.015,
      12,
    )
    // Raised circular opening within a square stone surround.
    m.at([0, 1.514, 0], (j * Math.PI) / 2, () => {
      m.curve(
        darkWood,
        Array.from({ length: 24 }, (_, k): Point => [
          Math.sin((k * Math.PI) / 12) * 0.119,
          Math.cos((k * Math.PI) / 12) * 0.119,
          0.192,
        ]),
        0.013,
        30,
        true,
      )
      for (const side of [-1, 1]) {
        m.box(darkWood, [side * 0.052, 0, 0.184], [0.011, 0.227, 0.013])
        m.box(darkWood, [0, side * 0.068, 0.184], [0.214, 0.012, 0.012])
        for (const dir of [-1, 1]) {
          m.rod(darkWood, [side * 0.081, dir * 0.088, 0.193], [side * 0.143, dir * 0.143, 0.193], 0.014)
        }
      }
    })
  }
  m.lathe(
    0x736f61,
    [0, 0, 0],
    [
      [0.418, 1.222],
      [0.433, 1.231],
      [0.433, 1.245],
      [0.42, 1.251],
    ],
    28,
  )
  for (const [y, r] of [
    [0.412, 0.178],
    [0.455, 0.175],
    [0.961, 0.158],
    [1.019, 0.173],
  ]) {
    m.lathe(
      stone,
      [0, y, 0],
      [
        [r - 0.01, -0.019],
        [r + 0.012, -0.012],
        [r + 0.012, 0.005],
        [r, 0.014],
      ],
      24,
    )
  }
  // Irregular cushions cling to the shaded side, leaving bare stone visible.
  for (let i = 0; i < 22; i++) {
    const a = 0.73 + seed * 0.054 + 0.46 * (rnd() - 0.5) + 0.29 * Math.sin(i)
    const r = 0.319 + 0.173 * rnd(),
      h = 1.8 + (0.412 - r) * 0.26
    const center = polar(r, h, a)
    m.lump(
      i % 3 ? 0x727a3e : 0x949447,
      center,
      [0.046 + rnd() * 0.047, 0.009 + 0.02 * rnd(), 0.032 + rnd() * 0.038],
      [0, a, -0.046],
      1,
      0.14,
    )
    if (i % 6 === 0)
      leaf(m, i % 12 ? 0xbc4321 : 0xec8628, [center[0], center[1] + 0.028, center[2]], a, 0.075, 0.013, 0.028)
  }
}
