import * as T from 'three'
import { Model, type Point } from '../../core/model'
import { random, smooth } from '../../core/shapes'
import type { ColliderSet } from '../../core/craft'
import { ground } from './terrain'

const mouth = 81
const centre = 4.6
const spring = 3.96
function arch(u: number, thickness: number, depth: number): Point {
  const a = (u - 0.5) * Math.PI
  return [Math.sin(a) * (2.14 + thickness), spring + Math.cos(a) * (1.62 + thickness), depth]
}

// Both portals use the same clear bore, with a separate weathered stone
// facing and a snow apron that meets the actual height of the hillside.
export function snowGalleries(scene: T.Scene, colliders: ColliderSet) {
  const m = new Model(true)
  const rnd = random(372)
  const stone = [0x686f7b, 0x737c85, 0x606e7b, 0x77838d, 0x667381]
  const block = () => stone[Math.floor(rnd() * stone.length)]
  for (const side of [-1, 1]) {
    const z = mouth * side
    m.at([centre, 2, z], side > 0 ? Math.PI : 0, () => {
      const hill = (x: number, depth: number) => ground(centre - side * x, side * (mouth - depth)) - 2
      for (const s of [-1, 1]) {
        m.box(0x27313f, [s * 2.64, 1.91, -6], [1, 4.1, 12])
        for (let j = 0; j < 8; j++) {
          m.box(block(), [s * 2.58, ((j + 0.5) * spring) / 8, 0.062], [0.91, spring / 8 - 0.015, 0.46])
        }
        m.box(0x99a4ae, [s * 2.59, spring - 0.08, 0.09], [1.04, 0.19, 0.58])
        // Low return walls carry the snow down either side of the opening.
        for (let j = 0; j < 3; j++) {
          const x = s * (3.45 + 0.87 * j),
            h = 3.94 - 0.8 * j
          for (let k = 0; k < 6; k++)
            m.box(block(), [x, (h * (k + 0.5)) / 6, -0.23 * j - 0.44], [0.91, h / 6 - 0.021, 1.78])
          m.lump(0xdbeaf7, [x, h, -0.25 * j - 0.43], [0.62, 0.22, 1.08], undefined, 1, 0.02)
        }
      }
      m.patch(38, 5, (u, v) => [arch(u, 0, -12.2 + v * 12.4), v > 0.8 ? 0x44515d : 0x202933])
      m.patch(38, 2, (u, v) => [arch(u, 0.86 * v, 0.125), 0x394550])
      for (let j = 0; j < 19; j++) {
        const key = j === 9
        const depth = key ? 0.396 : 0.29 + rnd() * 0.052
        const thick = key ? 0.98 : 0.86
        const curve = (u: number) => (j + 0.013 + u * 0.974) / 19
        const color = key ? 0xa2a59f : block()
        m.patch(4, 1, (u, v) => [arch(curve(u), v * thick, depth), color])
        m.patch(4, 1, (u, v) => [arch(curve(u), 0, 0.08 + v * (depth - 0.08)), 0x535d68])
        m.patch(4, 1, (u, v) => [arch(curve(u), thick, depth - v * (depth + 0.4)), color])
      }
      // The snow crown overhangs the keystone. At the sides it rolls
      // down into the grade, with no flat roof sticking out of the cut.
      m.patch(72, 32, (u, v) => {
        const x = (u - 0.5) * 19
        const ax = Math.abs(x)
        const lip = 0.18 + 0.12 * Math.cos(x * 1.34) + 0.071 * Math.cos(x * 4.4)
        const depth = lip - v * 16
        const foot = hill(x, depth) - 0.14
        const roof = 6.81 - 0.24 * x * x + 0.054 * Math.cos(5 * x + v) + 0.14 * Math.cos(1.9 * x - v * 3)
        const roll =
          7.92 - 0.086 * x * x + 0.56 * Math.sin(0.76 * x + side + v * 4) + 0.23 * Math.cos(v * 7 - 1.42 * x)
        const t = smooth(0, 0.53, v)
        const h = roof * (1 - t) + roll * t
        const coverage = (1 - smooth(6.4, 9.5, ax)) * (1 - smooth(0.76, 1, v))
        return [[x, foot + Math.max(0, h - foot) * coverage, depth], v < 0.03 ? 0xc8dbea : 0xe3f0f9]
      })
      // Receding masonry rings and two warm wall lamps reveal the depth
      // of the passage without a point light on the snow outside.
      for (const distance of [2.1, 5.4, 8.7]) {
        m.patch(28, 2, (u, v) => [arch(u, -0.065, -distance + v * 0.26), 0x394450])
        for (const sign of [-1, 1]) {
          m.box(0x34434c, [sign * 2.13, 1.97, -distance], [0.16, 4.02, 0.29])
          m.box(0x181e24, [sign * 2.01, 3.05, -distance], [0.13, 0.41, 0.21])
          m.box(0xffbf68, [sign * 1.945, 3.06, -distance + 0.051], [0.089, 0.272, 0.155])
        }
      }
      m.box(0x0b1321, [0, 2.75, -11.86], [4.38, 5.7, 0.21])
    })
    colliders.segment(-0.25, z, 9.45, z)
    for (const x of [-0.25, 9.45]) colliders.segment(x, z, x, side * 94)
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    const header = 'varying vec3 galleryPoint;\n'
    shader.vertexShader =
      header +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      galleryPoint=position;
    `,
      )
    shader.fragmentShader =
      header +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float dist=abs(galleryPoint.z)-81.;
      float inside=1.-smoothstep(2.15,2.39,abs(galleryPoint.x-4.6));
      inside*=1.-smoothstep(6.5,7.6,galleryPoint.y);
      outgoingLight*=1.-inside*.92*smoothstep(-.08,6.,dist);
      float lamp=smoothstep(.78,.95,diffuseColor.r)*(1.-smoothstep(.21,.43,diffuseColor.b));
      outgoingLight+=lamp*vec3(1.,.49,.12);
      #include <opaque_fragment>
    `,
      )
    shader.vertexShader = shader.vertexShader.replace(
      '#include <fog_vertex>',
      `
      #include <fog_vertex>
      #ifdef FOG_EXP2
        float bore=(1.-smoothstep(2.1,2.6,abs(position.x-4.6)))*smoothstep(81.,88.,abs(position.z));
        vFogDepth*=.76-.36*bore;
      #endif
    `,
    )
  }
  const mesh = m.build(scene, false, material)
  mesh.name = 'snow-galleries'
}
