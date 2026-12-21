import * as T from 'three'
import { createNoiseTexture } from './atmosphere'
import { Batch, random, type XYZ } from './shapes'

// The same outline carries through the layers. Keeping the irregularities
// aligned gives each stone a few distinct sloping faces and a worn lip.
function outcrop(seed: number) {
  const rng = random(seed)
  const bands = [
    [0.58, -0.88],
    [0.96, -0.47],
    [1, 0.04],
    [0.91, 0.55],
    [0.73, 0.78],
    [0.39, 0.88],
  ]
  const pos: number[] = [],
    ids: number[] = []
  const sides = 11
  const slopes = [rng() * 0.32 - 0.16, rng() * 0.45 - 0.22]
  const profile = Array.from({ length: sides }, (_, i) => {
    const a = ((i + rng() * 0.36) * 2 * Math.PI) / sides
    const edge = (v: number) => Math.sign(v) * Math.abs(v) ** 0.76
    const r = 0.78 + rng() * 0.32
    return [r * edge(Math.sin(a)), r * edge(Math.cos(a)), 0.14 * rng() - 0.07]
  })
  bands.forEach(([w, h], j) => {
    for (let i = 0; i < sides; i++) {
      const [x, z, fracture] = profile[i]
      const size = w * (0.948 + 0.095 * rng())
      pos.push(size * x + slopes[0] * h, h + x * slopes[1] + fracture, size * z + slopes[1] * h)
      const k = j * sides + i,
        next = j * sides + ((i + 1) % sides)
      if (j) ids.push(k - sides, next - sides, k, k, next - sides, next)
    }
  })
  const top = pos.length / 3
  pos.push(slopes[0], 0.93, slopes[1], 0, -0.96, 0)
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides
    ids.push(top - sides + i, top - sides + next, top, next, i, top + 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(ids)
  g.computeVertexNormals()
  return g
}

const profiles = Array.from({ length: 8 }, (_, i) => outcrop(756 + i * 217))

export class RockBatch extends Batch {
  constructor() {
    super(true)
  }
  stone(c: T.ColorRepresentation, p: XYZ, size: XYZ, angles: XYZ) {
    const i = Math.abs(Math.floor(p[0] * 37 + p[2] * 61)) % profiles.length
    this.put(profiles[i], c, p, size, angles, 0.32)
  }
}

/** One world-space wash across intersecting rocks, including a darker
 * intertidal strip and patchy lichen on the upward-facing ledges. */
export function stoneMaterial() {
  const noise = createNoiseTexture(582)
  noise.generateMipmaps = true
  noise.minFilter = T.LinearMipmapLinearFilter
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: noise })
  mat.onBeforeCompile = (shader) => {
    const params = 'varying vec3 cRock; varying float shelf;\n'
    shader.vertexShader =
      params +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      cRock=position;
      shelf=normal.y;
    `,
      )
    shader.fragmentShader =
      params +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uvStone = cRock.xz + vec2(.76,-1.18)*cRock.y;
      float bank=texture2D(map,(uvStone*1.6+7.)/256.).r;
      float chip=texture2D(map,(uvStone*7.1+bank)/256.).r;
      float dust=texture2D(map,uvStone*.126).r;
      float broken = .51*bank+.31*chip+.18*dust;
      float level=cRock.y+.19*cRock.x-.08*cRock.z + .34*broken;
      float strata=sin(5.3*level)*.048+sin(12.8*level)*.022;
      diffuseColor.rgb*=.76+.47*broken+strata;
      float moss=smoothstep(.55,.87,broken+.17*shelf)*smoothstep(.35,.9,shelf)*smoothstep(.66,2.,cRock.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.24,.062),moss*.58);
      float wet = 1.-smoothstep(.17,.51,cRock.y+.22*broken);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.44,.57,.67),wet);
      diffuseColor.rgb += vec3(.16,.23,.20)*(1.-smoothstep(.04,.135,cRock.y+.12*broken));
    `,
      )
  }
  mat.customProgramCacheKey = () => 'weathered-sea-stone'
  return mat
}
