import { FoliageCell } from '../../core/foliage'
import * as T from 'three'
import { Model, type Point } from '../../core/model'
import { random } from '../../core/shapes'

// The old stacks used a single cone per distant tree. Build their coastline,
// ledges and crown together, sampling the same surface for each pine root.
export function* offshore(scene: T.Scene, stacks: number[][], leaves: T.Material, stone: T.MeshLambertMaterial) {
  const foliage = new FoliageCell(885)
  const rnd = random(501)
  const plants = new Model(true)
  const colors: number[] = [],
    positions: number[] = [],
    index: number[] = []
  const tone = new T.Color(),
    mineral = new T.Color(0x384d56),
    meadow = new T.Color(0x557b44)
  for (const [id, [x, z, r, h]] of stacks.entries()) {
    yield
    const start = positions.length / 3
    const sides = id === 0 ? 104 : 80,
      rows = id === 0 ? 27 : 22
    const p = (a: number, t: number): Point => {
      const u = a + id * 7.93
      const ledge =
        Math.sin(5 * u + 0.32 * t) * 0.128 +
        0.077 * Math.cos(8 * u - 1.37 * t) +
        0.043 * Math.cos(17 * u + 0.7 * t) +
        0.03 * Math.sin(33 * u - t)
      // Vary the inclination and height of each shelf. The shore mask,
      // foot boulders and roots above still use this exact profile.
      const bedding = 23 * t + 1.7 * Math.sin(3 * u) + id
      const lip = 0.031 * Math.cos(bedding) + 0.017 * Math.sin(2 * bedding + u)
      const taper = 2.42 + 0.5 * Math.sin(id * 2.38)
      const rd = r * (1 + ledge) * (1 - t ** taper) * (0.99 + lip)
      const shoulder = Math.sin(4 * u + t * 4) * 0.14 + t * 0.067 * Math.sin(11 * u + t * 7)
      const alt = h * (1.16 * t + 0.075 * Math.sin(8 * t) + 4 * t * (1 - t) * shoulder)
      return [x + rd * Math.sin(a) + t * r * 0.12, alt - 0.91, z + 0.86 * rd * Math.cos(a)]
    }
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k < sides; k++) {
        const a = (2 * Math.PI * k) / sides,
          t = j / rows,
          pt = p(a, t)
        positions.push(...pt)
        const lichen = T.MathUtils.smoothstep(t + 0.09 * Math.sin(5 * a + id) + 0.095 * rnd(), 0.54, 0.79)
        tone.set(0x665a53).lerp(mineral, 0.45 + 0.17 * Math.sin(j * 3.4))
        tone
          .lerp(meadow, lichen)
          .multiplyScalar(0.71 + 0.22 * rnd() + 0.13 * Math.sin(a * 8) + 0.086 * Math.cos(16 * a + 2 * t))
        colors.push(tone.r, tone.g, tone.b)
        if (j < rows) {
          const i = start + j * sides + k,
            b = start + j * sides + ((k + 1) % sides)
          index.push(i, b, b + sides)
          if (j !== rows - 1) index.push(i, b + sides, i + sides)
        }
      }
    for (let j = 0; j < sides; j++) {
      const a = (2 * Math.PI * j) / sides
      const edge = p(a, 0)
      if (rnd() > 0.53) {
        const w = r * (0.055 + 0.079 * rnd())
        plants.stone(0x46595d, [edge[0], 0.26, edge[2]], [w, w * (0.31 + rnd() * 0.58), w], a, true)
      }
      // Keep the seed of the telescope's foreground islet independent of
      // the older hand-placed foam patches.
      if (rnd() < 0.32) rnd()
    }
    for (let j = 0; j < (id === 0 ? 148 : 48); j++) {
      const a = rnd() * Math.PI * 2
      const [px, py, pz] = p(a, 0.66 + 0.317 * rnd())
      const size = (0.74 + 1.91 * rnd()) * Math.min(1.3, h * 0.093)
      const pine = j % 5 === 0
      const top = py + size * (pine ? 1.5 : 0.57)
      const root: Point = [px, py - size * 0.34, pz]
      if (pine) {
        foliage.rod(0x503c2e, root, [px + 0.18, top, pz], size * 0.049, 0.023, 6)
        for (let k = 0; k < 13; k++) {
          const f = k / 13,
            b = k * 2.4 + a
          const reach = size * (0.48 - 0.33 * f)
          const level = top - size * 1.25 * (1 - f)
          const base: Point = [px + (0.18 * (level - root[1])) / (top - root[1]), level, pz]
          const tip: Point = [
            base[0] + reach * Math.sin(b),
            base[1] + size * (0.19 + 0.18 * f),
            pz + reach * Math.cos(b),
          ]
          foliage.pineSpray(k < 7 ? 0x225142 : 0x468349, base, tip, reach * 0.74, id === 0)
        }
      } else {
        foliage.rod(0x65412a, root, [px, top, pz], size * 0.047, 0.018, 5)
        for (let k = 0; k < 4; k++) {
          const w = size * (0.47 + 0.15 * Math.sin(a + k)),
            b = k * 2.39 + a
          const center: Point = [
            px + Math.sin(b) * w * 0.63,
            top + size * (k * 0.113 - 0.18),
            pz + Math.cos(b) * w * 0.61,
          ]
          foliage.rod(0x634934, [px, top - size * (0.34 - 0.06 * k), pz], center, size * 0.022, 0.004, 4)
          foliage.leafSpray(
            [0x305440, 0x3b7543, 0x54853e, 0x738e44][k],
            center,
            [w, w * 0.76, w * 0.89],
            b,
            id === 0,
            'oak',
          )
        }
      }
    }
  }
  yield
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Keep the offshore geology legible while retaining denser night haze.
  function offshoreHaze(source: T.Material) {
    const mat = source.clone()
    mat.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile(shader, renderer)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <fog_vertex>',
        `
        #include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth*=.64;
        #endif
      `,
      )
    }
    mat.customProgramCacheKey = () => 'offshore-' + source.customProgramCacheKey()
    return mat
  }
  // Continue the mainland's weathering and tidal stain around every islet.
  const cliffs = offshoreHaze(stone)
  cliffs.side = T.DoubleSide
  const shelf = new T.Mesh(g, cliffs)
  shelf.name = 'offshore-cliffs'
  scene.add(shelf)
  plants.build(scene, false, cliffs).name = 'offshore-rocks'
  foliage.finish(scene, offshoreHaze(new T.MeshLambertMaterial({ vertexColors: true })), offshoreHaze(leaves))
}
