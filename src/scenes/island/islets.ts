import { FoliageCell } from '../../core/foliage'
import * as T from 'three'
import type { Point } from '../../core/model'
import { RockBatch } from '../../core/outcrop'
import { random, smooth } from '../../core/shapes'

// The old stacks used a single cone per distant tree. Build their coastline,
// ledges and crown together, sampling the same surface for each pine root.
export function* offshore(scene: T.Scene, stacks: number[][], leaves: T.Material, stone: T.MeshLambertMaterial) {
  const foliage = new FoliageCell(885)
  const rnd = random(501)
  const talus = new RockBatch()
  const colors: number[] = [],
    positions: number[] = [],
    index: number[] = []
  const tone = new T.Color(),
    mineral = new T.Color(0x384d56),
    meadow = new T.Color(0x557b44)
  for (const [id, [x, z, r, h]] of stacks.entries()) {
    yield
    const start = positions.length / 3
    const sides = r > 30 ? 144 : r > 17 ? 104 : 64,
      rows = r > 17 ? 36 : 26
    const bedOffset = (a: number) => {
      const u = a + id * 7.93
      return 0.047 * Math.sin(2 * u + id) + 0.013 * Math.sin(7 * u)
    }
    const p = (a: number, t: number): Point => {
      const u = a + id * 7.93
      const ledge =
        Math.sin(5 * u + 0.32 * t) * 0.128 +
        0.077 * Math.cos(8 * u - 1.37 * t) +
        0.043 * Math.cos(17 * u + 0.7 * t) +
        0.03 * Math.sin(33 * u - t)
      // Long joints meet inclined rock beds. Keep the large islands from
      // folding back over themselves where the coast faces the mainland.
      const joint = Math.abs(Math.sin(6 * u + 0.55 * t + Math.sin(3 * u)))
      const flutes = Math.abs(Math.sin(19 * u - 1.6 * t + 0.58 * Math.cos(8 * u)))
      const cut = 0.1 * (joint - 0.74) + 0.044 * (flutes - 0.7)
      const bed = t + bedOffset(a)
      const shelves =
        0.065 * smooth(0.16, 0.24, bed) + 0.093 * smooth(0.42, 0.51, bed) + 0.14 * smooth(0.65, 0.76, bed)
      const taper = 2.29 + 0.58 * Math.sin(id * 2.38)
      const rd = r * (1 + ledge + cut) * (1 - t ** taper) * (1 - shelves)
      const shoulder = 0.094 * Math.sin(3 * u + 1.8 * t) + 0.04 * Math.sin(9 * u + t)
      const alt = h * (1.18 * t + 0.04 * Math.sin(8 * t) + 4 * t * (1 - t) * shoulder)
      return [x + rd * Math.sin(a) + t * r * 0.12, alt - 0.91, z + 0.86 * rd * Math.cos(a)]
    }
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k < sides; k++) {
        const a = (2 * Math.PI * k) / sides,
          t = j / rows,
          pt = p(a, t)
        positions.push(...pt)
        const bed = t + bedOffset(a)
        const ledge = (1 - smooth(0, 0.082, Math.abs(bed - 0.48))) * smooth(-0.4, 1, Math.cos(a * 7 + id))
        const lichen = Math.max(0.56 * ledge, smooth(0.58, 0.81, t + 0.09 * Math.sin(5 * a + id) + 0.095 * rnd()))
        const seam = Math.cos(26 * t + 1.7 * Math.sin(2 * a + id) + 0.42 * Math.cos(7 * a))
        tone.set(0x958277).lerp(mineral, 0.37 + 0.18 * seam + 0.28 * smooth(0.42, 0, t))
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
        const w = Math.min(33, r) * (0.046 + 0.089 * rnd())
        const rise = 0.37 + rnd() * 0.63
        talus.stone(0x536469, [edge[0], 0.08, edge[2]], [w, w * rise, w * 0.8], [0.14, a, 0.06])
        if (rise > 0.84 && r > 11) {
          // Root each buttress below the tide, including the narrow ones on tall stacks.
          const [px, py, pz] = p(a, 0.16)
          const height = Math.max(w, (py + w) * (0.55 + 0.14 * Math.sin(7 * a + id)))
          const lean = 0.22 * Math.cos(9 * a)
          talus.stone(
            0x6c706b,
            [px - w * 0.37 * Math.sin(a), height * 0.73, pz - w * 0.37 * Math.cos(a)],
            [w * (1.1 + lean), height, 0.82 * w],
            [0.17, a, lean],
          )
        }
      }
      // Keep the seed of the telescope's foreground islet independent of
      // the older hand-placed foam patches.
      if (rnd() < 0.32) rnd()
    }
    // Only the flatter breaks in the rock support scrub below the tree line.
    if (r > 16) {
      for (let j = 0; j < sides; j += 3) {
        const a = (2 * Math.PI * j) / sides
        if (Math.cos(a * 7 + id) < 0.25) continue
        const [px, py, pz] = p(a, 0.48 - bedOffset(a))
        const size = (0.86 + 0.29 * Math.sin(17 * a)) * Math.min(r * 0.066, 1.76)
        foliage.shrub(0x638341, [px, py - size * 0.17, pz], size, a, false)
      }
    }
    for (let j = 0; j < (id === 0 ? 103 : r > 30 ? 122 : r < 9 ? 12 : 41); j++) {
      const a = rnd() * Math.PI * 2
      const [px, py, pz] = p(a, 0.65 + 0.32 * rnd())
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
  talus.build(scene, false, cliffs).name = 'offshore-rocks'
  foliage.finish(scene, offshoreHaze(new T.MeshLambertMaterial({ vertexColors: true })), offshoreHaze(leaves))
}
