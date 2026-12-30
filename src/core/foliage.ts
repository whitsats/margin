import type { GroveShadows } from './shade'
import * as T from 'three'
import { Batch, random, type XYZ } from './shapes'

import type { LeafLayers } from './leafLayers'
import { buildBiomeLeafAtlas, type BiomeAtlasKind } from './leafAtlas'
export type { BiomeAtlasKind } from './leafAtlas'

// Project the bark from the cell's continuous coordinates. There is no
// angular UV cut or repeat at a bend. Winter cells also contain blue-grey
// banks and stones, so limit the grain to warm wood and fade it at distance.
export function createBarkMaterial() {
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 treeCoord;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n treeCoord=position;')
    shader.fragmentShader =
      `
     varying vec3 treeCoord;
     float woodHash(vec2 p){
       vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
       h+=dot(h,h.yzx+33.33);
       return fract((h.x+h.y)*h.z);
     }
     float woodNoise(vec2 p){
       vec2 i=floor(p), f=fract(p);
       f=f*f*(3.-2.*f);
       return mix(mix(woodHash(i),woodHash(i+vec2(1,0)),f.x),
                  mix(woodHash(i+vec2(0,1)),woodHash(i+vec2(1)),f.x),f.y);
     }
   ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float nearWood=(1.-smoothstep(7.,27.,length(vViewPosition)))*smoothstep(.005,.022,diffuseColor.r-diffuseColor.g);
    vec3 p=treeCoord;
    float grainSize=max(length(dFdx(p)),length(dFdy(p)));
    if(nearWood>.001){
      float patchy=woodNoise(p.xz*3.+p.y*vec2(1.13,1.71));
      float bend=woodNoise(vec2(p.x-p.z,p.y)*vec2(6.,2.2));
      vec2 q=p.xz + .036*vec2(bend,patchy) + p.y*vec2(.027,-.036);
      float furrow=woodNoise(q*28.);
      float hair=woodNoise(q*91.+vec2(2.,5.)*p.y);
      // Blend neighbouring horizontal slices so flecks don't line up
      // as diagonal streaks around a round trunk.
      float level=p.y*38.;
      vec2 cell=p.xz*43.+floor(level)*vec2(17.,31.);
      float broken=mix(woodNoise(cell),woodNoise(cell+vec2(17.,31.)),smoothstep(0.,1.,fract(level)));
      float small=(1.-smoothstep(.005,.021,grainSize))*(.34*(hair-.5)+.18*(broken-.5));
      float ridges=(1.-smoothstep(.019,.081,grainSize))*(.35*(furrow-.5)-.38*smoothstep(.62,.83,furrow+.105*(broken-.5)));
      float tone=1.086+.35*(patchy-.5)+ridges+small;
      float fleck=smoothstep(.65,.85,.44*patchy+.37*broken+.19*hair);
      diffuseColor.rgb+=vec3(.015,.017,.009)*fleck*nearWood*(1.-smoothstep(.005,.033,grainSize));
      diffuseColor.rgb*=mix(1.,tone,nearWood);
    }
   `,
      )
  }
  return mat
}

export function* createBiomeCanopyMaterial(clock: { value: number }, kind: BiomeAtlasKind = 'temperate') {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    map: yield* buildBiomeLeafAtlas(kind),
    alphaTest: 0.29,
    alphaToCoverage: true,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec2 blade = fract(uv * 2.);
      float gust = windTime * ${kind === 'winter' ? '.71' : '1.04'} + dot(position.xz, vec2(.47, .31));
      bool upright = uv.y > .5 ${kind === 'temperate' ? '|| uv.x > .5' : ''};
      float edge = upright ? blade.y : length(blade - .5) * 1.8;
      // Very little movement at the petiole. Let the outer leaves flutter independently.
      float flex = ${kind === 'winter' ? '.014' : '.035'} * smoothstep(.07,.91,edge);
      transformed.xz += flex * vec2(sin(gust), .48*cos(gust*1.32));
      transformed.y += flex * .29 * sin(gust*2.6 + position.y*3.);
    `,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <alphatest_fragment>',
        `
      #ifdef ALPHA_TO_COVERAGE
        float edgeWidth = clamp(fwidth(diffuseColor.a)*.56, .035, .33);
        float threshold = mix(.42, .225, smoothstep(7., 48., length(vViewPosition)));
        diffuseColor.a = smoothstep(threshold-edgeWidth, threshold+edgeWidth, diffuseColor.a);
        if (diffuseColor.a < .01) discard;
      #else
        #include <alphatest_fragment>
      #endif
      `,
      )
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal *= faceDirection;')
      .replace(
        '#include <opaque_fragment>',
        `
      // Soft transmitted skylight on the undersides, attenuated with natural light at night.
      outgoingLight += diffuseColor.rgb * reflectedLight.indirectDiffuse.g * vec3(.19, .15, .08);
      #include <opaque_fragment>
    `,
      )
  }
  mat.customProgramCacheKey = () => `biome-canopy-${kind}`
  return mat
}

const color = new T.Color()
const up = new T.Vector3(0, 1, 0)
const across = new T.Vector3()
const along = new T.Vector3()
const local = new T.Vector3()
const lightNormal = new T.Vector3()
const rim = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
]

/**
 * Spatial cell combining smooth-normal branches/trunks with alpha-cutout tented leaf sprays.
 * Compatible with src/core/trees.ts TreeBatch hooks.
 */
export class FoliageCell extends Batch {
  private xyz: number[] = []
  private uv: number[] = []
  private shades: number[] = []
  private directions: number[] = []
  private indices: number[] = []
  private rnd

  constructor(
    seed: number,
    private readonly layers?: LeafLayers,
    readonly shade?: GroveShadows,
  ) {
    super(true, true)
    this.rnd = random(8423 + seed)
  }

  private spray(
    tile: number,
    center: XYZ,
    rgb: number,
    bend: number,
    gain: number,
    curved = true,
    fullSize = false,
  ) {
    const base = this.xyz.length / 3
    const tx = tile % 2,
      ty = Math.floor(tile / 2)
    color.set(rgb)
    // Keep the woody core and the silhouette at every distance, including
    // in the shadow map. Folded leaves occupy the outer tips of this layer.
    const width = this.layers && !fullSize ? 0.8 : 1
    const length = this.layers && !fullSize ? (tile >= 2 ? 0.94 : 0.78) : 1
    if (this.layers) gain *= 0.91
    const count = curved ? 8 : 4
    for (let k = 0; k <= count; k++) {
      const [u, v] = k === count ? [0, 0] : rim[k * (8 / count)]
      local
        .copy(across)
        .multiplyScalar(u * width)
        .addScaledVector(along, v * length)
      // Radial sprays grow from the centre, upright fans from the bottom.
      const rise = fullSize ? bend * (1 - v * v - 0.6 * u * u) : -bend * (0.44 * u * u + 0.46 * v * v)
      this.xyz.push(center[0] + local.x, center[1] + local.y + rise, center[2] + local.z)
      this.uv.push((tx + 0.5 + u * 0.495) * 0.5, (ty + 0.5 + v * 0.495) * 0.5)
      lightNormal.copy(local).normalize().multiplyScalar(0.66).addScaledVector(up, 1).normalize()
      this.directions.push(lightNormal.x, lightNormal.y, lightNormal.z)
      const brightness = gain * (1 + 0.23 * lightNormal.y + 0.22 * local.y)
      this.shades.push(color.r * brightness, color.g * brightness, color.b * brightness)
      if (k < count) this.indices.push(base + k, base + ((k + 1) % count), base + count)
    }
  }

  leafSpray(rgb: number, p: XYZ, r: XYZ, yaw: number, detailed: boolean, species: 'oak' | 'maple' | 'ginkgo') {
    if (this.layers) {
      const small = species === 'oak' && r[0] < 0.54
      this.layers.crown(small ? 'sprig' : species, rgb, p, r, yaw)
    }
    const n = detailed ? 3 : 2
    for (let i = 0; i < n; i++) {
      const a = yaw + i * 2.24
      const s = Math.sin(a),
        c = Math.cos(a)
      const tilt = i === 2 ? 0.21 : 0.74 + this.rnd() * 0.5
      const side = Math.cos(tilt) * r[2] * 1.27
      across.set(c * r[0] * 1.18, (this.rnd() - 0.5) * r[1] * 0.78, -s * r[0] * 1.18)
      along.set(s * side, Math.sin(tilt) * r[1] * 1.47, c * side)
      this.spray(species === 'ginkgo' ? 1 : 0, p, rgb, r[1] * 0.55, 1.03 + this.rnd() * 0.32, detailed)
    }
  }

  // Low, uneven fans of new growth over shaded woody branches. Reuse the
  // same canopy atlas and near-leaf templates as the taller trees.
  shrub(
    rgb: number,
    [x, y, z]: XYZ,
    size: number,
    angle: number,
    near: boolean,
    species: 'oak' | 'maple' = 'oak',
  ) {
    this.shade?.shrub([x, y, z], size, angle)
    const dx = Math.sin(angle) * size,
      dz = Math.cos(angle) * size
    const top: XYZ = [x + dx * 0.19, y + size * 0.51, z + dz * 0.19]
    const under = color.set(rgb).multiplyScalar(0.58).getHex()
    if (near) {
      const fork: XYZ = [x, y + size * 0.24, z]
      this.rod(0x5e4834, [x, y - 0.06, z], top, size * 0.042, size * 0.009, 5)
      this.rod(0x735739, fork, [x - dx * 0.57, y + size * 0.4, z - dz * 0.57], size * 0.023, 0.004, 4)
    }
    this.leafSpray(
      under,
      [x - dx * 0.13, y + size * 0.23, z - dz * 0.13],
      [size * 0.92, size * 0.38, size * 0.81],
      angle + 1.96,
      false,
      species,
    )
    this.leafSpray(rgb, top, [size * 0.79, size * 0.42, size * 0.73], angle, near, species)
    if (near && size > 0.24) {
      for (let j = 0; j < 4; j++) {
        const a = angle + 2.4 * j
        const tip: XYZ = [
          x + Math.sin(a) * 0.56 * size,
          y + size * (0.41 + 0.123 * j),
          z + Math.cos(a) * 0.57 * size,
        ]
        this.rod(0x6a482d, [x, y + 0.12 * size, z], tip, 0.014 * size, 0.004 * size, 4)
        const leafTone = color
          .set(rgb)
          .lerp(new T.Color(0xffcf76), 0.035 * (j + 1))
          .getHex()
        this.leafSpray(leafTone, tip, [size * 0.39, size * 0.23, size * 0.35], a, true, species)
      }
    }
    if (near && size > 0.35) {
      const tip = color.set(rgb).lerp(new T.Color(0xc5c965), 0.16).getHex()
      this.leafSpray(
        tip,
        [x - dx * 0.5, y + size * 0.49, z - dz * 0.5],
        [size * 0.49, size * 0.32, size * 0.48],
        angle - 1.1,
        false,
        species,
      )
    }
  }

  bamboo(p: XYZ, angle: number) {
    this.layers?.crown('bamboo', 0x729444, p, [0.54, 0.57, 0.54], angle)
    for (let j = 0; j < 3; j++) {
      const a = angle + j * 2.12
      across.set(Math.sin(a) * 0.53, 0.07, Math.cos(a) * 0.53)
      along.set(Math.cos(a) * 0.36, 0.35, -Math.sin(a) * 0.36)
      this.spray(3, p, 0x729444, 0.14, 1.08)
    }
  }

  cypressSpray(rgb: number, root: XYZ, r: XYZ, yaw: number, detailed: boolean) {
    // Keep the same curved scale-leaf fans at every distance. Place the
    // foot of each fan on its branch so the inner twigs stay connected.
    const [width, height, reach] = r
    const count = detailed ? 11 : 7
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const k = i / (count - 1)
      const a = yaw + side * (0.55 + 1.14 * k) + 0.21 * Math.sin(yaw + i)
      const s = Math.sin(a),
        c = Math.cos(a)
      const slant = 0.46 * Math.sin(i * 4.4 + yaw)
      const spread = width * (0.16 + 0.93 * k)
      const lift = height * (0.96 - 0.61 * k + 0.121 * Math.cos(4.23 * i + yaw))
      const anchor = height * 0.28 * (1 - k) * Math.abs(Math.sin(i * 3.8))
      const dx = reach * Math.cos(yaw),
        dz = reach * Math.sin(yaw)
      along.set((spread * c + dx) * 0.5, lift * 0.5, (spread * s + dz) * 0.5)
      across
        .set(-s, slant, c)
        .normalize()
        .multiplyScalar(width * (0.41 + 0.23 * Math.sin(i * 2.14 + yaw) ** 2))
      const center: XYZ = [
        root[0] + along.x + (dx * anchor) / height,
        root[1] + along.y + anchor,
        root[2] + along.z + (dz * anchor) / height,
      ]
      this.spray(1, center, rgb, height * 0.065, 1.36 + 0.28 * Math.cos(yaw * 3 + i * 1.27), true, true)
    }
  }

  pineSpray(rgb: number, root: XYZ, tip: XYZ, width: number, detailed = true) {
    this.evergreen(rgb, root, tip, width, detailed, false)
  }

  snowPineSpray(rgb: number, root: XYZ, tip: XYZ, width: number, detailed = true) {
    this.evergreen(rgb, root, tip, width, detailed, true)
  }

  // The visible needles and the snow on top follow the same arched stem
  // as the small folded shoots. The outer twigs hang below the ridge.
  private evergreen(rgb: number, root: XYZ, tip: XYZ, width: number, detailed: boolean, snowy: boolean) {
    this.layers?.branch(snowy ? 'snow' : 'fir', rgb, root, tip, width)
    along.set(tip[0] - root[0], tip[1] - root[1], tip[2] - root[2])
    across.set(along.z, 0, -along.x)
    if (across.lengthSq() < 1e-9) across.set(1, 0, 0)
    across.normalize()
    const lift = new T.Vector3().crossVectors(along, across).normalize()
    const phase = root[1] * 3.4 + tip[0] * 1.12 + tip[2] * 1.65
    const rows = detailed ? 4 : 2
    for (let layer = 0; layer <= Number(snowy); layer++) {
      const base = this.xyz.length / 3
      color.set(layer ? 0xddebf7 : rgb)
      for (let j = 0; j <= rows; j++) {
        const t = j / rows
        const bow = Math.sin(t * Math.PI)
        const twist = 0.105 * Math.sin(phase + 6 * t)
        for (let u = -1; u <= 1; u++) {
          const side = u * (layer ? 0.686 : 1.09)
          const sag = Math.abs(side) * (0.31 + 0.11 * bow) - twist * side
          const height = 0.13 * bow - sag + layer * (0.027 + 0.043 * bow)
          local
            .copy(along)
            .multiplyScalar(t)
            .addScaledVector(across, width * (side + 0.027 * Math.sin(4 * t)))
            .addScaledVector(lift, width * height)
          this.xyz.push(root[0] + local.x, root[1] + local.y, root[2] + local.z)
          this.uv.push((layer + 0.5 + u * 0.495) * 0.5, 0.5025 + 0.495 * t)
          lightNormal
            .copy(lift)
            .addScaledVector(up, 0.54)
            .addScaledVector(across, side - twist)
            .normalize()
          this.directions.push(lightNormal.x, lightNormal.y, lightNormal.z)
          const gain = (layer ? 1.23 : 1.03) + 0.17 * t - 0.16 * Math.abs(side) + 0.05 * Math.cos(phase + 3 * t)
          this.shades.push(color.r * gain, color.g * gain, color.b * gain)
          if (u === 1 || j === rows) continue
          const k = base + j * 3 + u + 1
          this.indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4)
        }
      }
    }
  }

  finish(scene: T.Scene, wood: T.Material, leaves: T.Material, cast = true) {
    this.build(scene, cast, wood)
    if (!this.indices.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.directions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.shades, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    const mesh = new T.Mesh(g, leaves)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    scene.add(mesh)
    this.xyz.length = this.directions.length = this.shades.length = this.uv.length = this.indices.length = 0
  }
}
