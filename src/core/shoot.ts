import * as T from 'three'
import { random } from './shapes'
import { tile, solid, type Spray } from './leafInk'

const up = new T.Vector3(0, 1, 0)

// One reusable shoot per species. Each blade has a continuous folded
// surface, a fixed petiole and a flexible tip. Its neighbours occupy
// different heights and banks, including when seen from below.
export function makeShoot(template: Spray | 'sprig') {
  const small = template === 'sprig'
  const kind = small ? 'oak' : template
  const rnd = random(170 + tile[kind] * 59)
  const xyz: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    flutter: number[] = [],
    indices: number[] = []
  const fir = kind === 'fir' || kind === 'snow'
  const slender = kind === 'bamboo'
  const sample = (
    cols: number,
    rows: number,
    tex: number,
    point: (u: number, t: number) => T.Vector3,
    gain: number,
    hue: number,
    phase: number,
    flex: number,
  ) => {
    const offset = xyz.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const x = i / cols,
          t = j / rows,
          u = x * 2 - 1
        const p = point(u, t)
        xyz.push(p.x, p.y, p.z)
        const a = tex === solid ? 0.5 : x,
          b = tex === solid ? 0.5 : t
        uv.push(((tex % 3) + a) / 3, (Math.floor(tex / 3) + b) / 2)
        const light = gain * (tex === solid ? 1 : 0.72 + 0.26 * t + 0.092 * u)
        rgb.push(light * (1 + hue), light, light * (1 - hue))
        flutter.push(flex < 0 ? -1 : t * t * flex, phase)
        if (j === rows || i === cols) continue
        const k = offset + j * (cols + 1) + i
        indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2)
      }
  }
  function blade(base: T.Vector3, d: T.Vector3, w: number, bank: number, bow: number, gain: number) {
    const axis = d.clone().normalize()
    const cross = new T.Vector3().crossVectors(up, axis).normalize().applyAxisAngle(axis, bank)
    const lift = new T.Vector3().crossVectors(axis, cross)
    const curl = w * (rnd() - 0.5) * 0.54
    const arch = w * (fir ? 0.29 : 0.22)
    sample(
      2,
      small || slender || fir ? 2 : 3,
      tile[kind],
      (u, t) => {
        const folded = bow * 4 * t * (1 - t) - arch * Math.abs(u) * (0.34 + t * 0.66) + u * curl * (t - 0.26)
        return base
          .clone()
          .addScaledVector(d, t)
          .addScaledVector(cross, u * w)
          .addScaledVector(lift, folded)
      },
      gain,
      (rnd() - 0.53) * (kind === 'maple' ? 0.32 : 0.166),
      rnd() * Math.PI * 2,
      fir ? 0.32 : 1,
    )
  }

  if (!fir) {
    const stems = small ? 6 : slender ? 8 : 11
    const count = small ? 5 : 8
    for (let k = 0; k < stems; k++) {
      const a = k * 2.4 + rnd() * 0.42
      const lift = ((k % 4) - 1.2) * 0.465 + rnd() * 0.36
      const spread = (0.69 + 0.205 * rnd()) * (1 - 0.22 * Math.abs(lift))
      const axis = new T.Vector3(Math.sin(a), 0, Math.cos(a))
      const side = new T.Vector3(axis.z, 0, -axis.x)
      const start = (s: number) =>
        axis
          .clone()
          .multiplyScalar(s * spread)
          .addScaledVector(side, 0.09 * Math.sin(s * 4.3 + k) * s)
          .addScaledVector(up, lift * s + 0.144 * Math.sin(s * Math.PI))
      sample(1, 4, solid, (u, s) => start(s).addScaledVector(side, u * (0.011 - 0.007 * s)), 0.39, 0.31, 0, 0)
      const gain = 0.84 + lift * 0.16 + rnd() * 0.26
      for (let j = 0; j < count; j++) {
        const s = (j + 0.86 + rnd() * 0.64) / (count + 1)
        const theta = j === count - 1 ? 0 : (j % 2 === 0 ? 1 : -1) * (0.58 + rnd() * 0.81) * (0.98 - 0.32 * s)
        const stretch = (slender ? 0.52 : small ? 0.345 : 0.27) * (0.75 + 0.59 * rnd())
        const dir = axis.clone().applyAxisAngle(up, theta)
        dir.y = -0.43 + rnd() * 0.69 + lift * 0.17
        dir.multiplyScalar(stretch)
        const w = stretch * (slender ? 0.16 : kind === 'maple' ? 0.66 : kind === 'ginkgo' ? 0.74 : 0.42)
        blade(start(s), dir, w, (rnd() - 0.5) * 1.72, 0.045 + stretch * 0.12, gain * (0.87 + 0.33 * s))
      }
    }
  } else {
    // Local +Z follows the bough. Needles fan out from a curved rachis.
    // The snow is a rounded drift on top of each branch, with an
    // irregular trailing lip and a blue reflected light underneath.
    const snowy = kind === 'snow'
    const stem = (s: number) => new T.Vector3(0.027 * Math.sin(4 * s), 0.13 * Math.sin(s * Math.PI), s)
    sample(
      1,
      6,
      solid,
      (u, t) => stem(t).addScaledVector(new T.Vector3(1, 0, 0), u * (0.022 - 0.016 * t)),
      0.34,
      0.28,
      0,
      0,
    )
    for (let k = 0; k < 25; k++) {
      const t = (k + 0.15 + rnd() * 0.69) / 26
      const side = k % 2 ? 1 : -1
      const span = (0.71 + rnd() * 0.38) * (1 - 0.81 * t * t)
      const length = 0.19 + 0.164 * rnd()
      const dir = new T.Vector3(span * side, -span * (0.26 + rnd() * 0.23), length * (1 - 0.55 * t))
      const root = stem(t)
      blade(root, dir, 0.095 * (1 - 0.43 * t), side * (0.39 - 0.83 * rnd()), 0.064, 0.85 + 0.39 * rnd())
      blade(
        root,
        new T.Vector3(dir.x * 0.718, -0.35 - rnd() * 0.24, dir.z),
        0.078,
        side * 0.72,
        0.065,
        0.73 + 0.28 * rnd(),
      )
      if (snowy && k % 4 < 2) {
        const extent = 0.37 + 0.44 * rnd()
        const pad = (0.074 + rnd() * 0.047) * (1 - 0.34 * t)
        const cross = new T.Vector3(dir.z, 0, -dir.x).normalize()
        sample(
          7,
          7,
          solid,
          (u, s) => {
            const h = Math.sin(s * Math.PI)
            const w = pad * Math.sqrt(h) * (1 + 0.17 * Math.sin(s * 13 + k))
            const p = root
              .clone()
              .addScaledVector(dir, s * extent)
              .addScaledVector(cross, Math.sin(u * Math.PI) * w)
            p.y += 0.028 + 0.062 * h + 0.021 * Math.sin(9 * s + k) + Math.cos(u * Math.PI) * w * 0.83
            return p
          },
          0.89 + 0.11 * rnd(),
          -0.053,
          0,
          -1,
        )
      }
    }
    if (snowy) {
      sample(
        8,
        13,
        solid,
        (u, t) => {
          const p = stem(t)
          const w =
            (0.206 + 0.056 * Math.sin(t * 28) + 0.031 * Math.sin(46 * t)) *
            (1 - 0.66 * t) *
            (0.05 + Math.sin(t * Math.PI) ** 0.36)
          p.x += w * Math.sin(Math.PI * u)
          p.y += 0.043 + 0.56 * w * Math.cos(Math.PI * u)
          return p
        },
        0.965,
        -0.048,
        0,
        -1,
      )
    }
    blade(stem(0.75), new T.Vector3(0.02, -0.09, 0.336), 0.18, -0.31, 0.045, 1.14)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('flutter', new T.Float32BufferAttribute(flutter, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
