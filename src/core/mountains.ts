import * as T from 'three'
import { atmosphere } from './atmosphere'
import { random, smooth } from './shapes'

// Periodic noise lets each range close at north without a normal seam.
// Narrow ridges are less rounded than the broad passes below them.
export function ridgeProfile(seed: number) {
  const rnd = random(seed)
  const samples = Float32Array.from({ length: 512 }, () => rnd() * 2 - 1)
  return (a: number, count: number, corner = 0) => {
    const u = (a / (2 * Math.PI) + 2) * count
    const i = Math.floor(u)
    const f = u - i
    const t = f * (corner + (1 - corner) * f * (3 - 2 * f))
    const offset = (count * 37) % 509
    return (1 - t) * samples[((i % count) + offset) % 512] + t * samples[(((i + 1) % count) + offset) % 512]
  }
}

// Use the same inclined rock beds on the valley terrain and distant peaks.
// Snow collects on shelves and sheltered faces. Small fractures break up
// the exposed rock, without the repeated bright bands of a height gradient.
export const alpineSurface = `
vec3 alpineRock(sampler2D stoneMap,vec3 p,float up) {
  // Two differently tilted cuts keep detail on both the north and east faces.
  vec2 planeA=vec2(.83*p.x-.49*p.z,.41*p.y+.17*p.x+.38*p.z);
  vec2 planeB=vec2(.36*p.x+.925*p.z-.52*p.y,.76*p.y-.4*p.x+.09*p.z);
  float ledge=texture2D(stoneMap,planeA*.019).r-.5;
  float gully=texture2D(stoneMap,planeB*.028+ledge*.19).r-.5;
  float seam=texture2D(stoneMap,planeA*.071+.12*gully).r-.5;
  float grain=texture2D(stoneMap,planeB*.151+seam*.13).r-.5;
  float relief=ledge*.64+gully*.57+seam*.43+grain*.32;
  float height=smoothstep(26.,98.,p.y+relief*26.);
  float coverage=up+relief*1.36+.14*height;
  float snow=smoothstep(.62,.85,coverage);
  vec3 granite=mix(vec3(.054,.081,.133),vec3(.191,.247,.309),clamp(.54+2.3*relief,0.,1.));
  vec3 ice=mix(vec3(.39,.51,.678),vec3(.75,.858,.974),clamp(.14+height*.74+relief,0.,1.));
  return mix(granite,ice,snow)*(.97+.24*seam+.17*grain);
}
`

type Summit = [x: number, z: number, span: number, height: number]
type Palette = {
  base: number
  mid: number
  cap: number
  baseY: number
  seed: number
  snowy?: boolean
  minimumHeight?: (x: number, z: number) => number
  grain: T.Texture
}

// A single continuous range. Each summit has a different shoulder, saddle
// and depth, so neighbouring peaks meet without overlapping sheets.
export function* buildMountainRange(scene: T.Scene, clusters: Summit[], palette: Palette) {
  const { base, mid, cap, baseY, seed, snowy, grain } = palette
  const noise = ridgeProfile(seed)
  const cols = snowy ? 1360 : 920,
    rows = snowy ? 34 : 22
  const peaks = clusters.map(([x, z, span, height], i) => {
    const radius = Math.hypot(x, z)
    return {
      angle: Math.atan2(x, -z),
      width: span / radius,
      peak: height * (0.62 + 0.062 * Math.sin(i * 7.31)),
      skew: 0.25 * Math.sin(i * 2.27 + seed),
    }
  })
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const tint = new T.Color(),
    foot = new T.Color(base),
    slope = new T.Color(mid),
    crest = new T.Color(cap)
  for (let j = 0; j <= rows; j++) {
    if (j % 8 === 0) yield
    const t = j / rows
    const low = 1 - t
    for (let i = 0; i < cols; i++) {
      const a = (i * 2 * Math.PI) / cols
      const u = a + 0.18 * low * noise(a + 0.12 * t, 8) + 0.042 * low * noise(a - 0.09 * t, 19)
      let summit = 23
      for (const s of peaks) {
        const delta = T.MathUtils.euclideanModulo(u - s.angle + Math.PI, 2 * Math.PI) - Math.PI
        const d = Math.abs(delta) / (s.width * (1 + (delta > 0 ? s.skew : -s.skew)) + 0.22 * low)
        if (d < 1.25) summit = Math.max(summit, 23 + (s.peak - 23) * (1 - d * 0.8) ** (snowy ? 1.08 : 1.5))
      }
      const cut =
        8.2 * noise(u, 24, 0.63) + 4.7 * noise(u, 53, 0.81) + 2.8 * noise(u, 119, 0.8) + 1.3 * noise(u, 257, 0.77)
      const v = u + 0.04 * noise(u - 0.19 * t, 12) + 0.11 * low * noise(u, 7)
      const saddle = 8.4 * noise(v + t * 0.21, 17) + 4.7 * noise(v - 0.19 * t, 40, 0.6)
      const rib =
        10 * (0.39 - Math.abs(noise(v, 54, 0.78))) +
        5.85 * noise(v + 0.108 * t, 99, 0.9) +
        2.71 * noise(v - 0.094 * t, 211, 0.87)
      const relief = cut + rib * (1 + 0.5 * low) + 4 * t * low * saddle
      const radius =
        105 + 87 * t + 13 * noise(a, 8) + 5.2 * noise(a, 21, 0.44) + 3.3 * noise(v - 0.076 * t, 51, 0.55)
      const y = baseY + t * (summit + relief * (snowy ? 1 : 0.69))
      const x = Math.sin(a) * radius,
        z = -Math.cos(a) * radius
      positions.push(x, palette.minimumHeight ? Math.max(y, palette.minimumHeight(x, z)) : y, z)
      if (!snowy) {
        tint
          .copy(foot)
          .lerp(slope, t)
          .lerp(crest, smooth(0.5, 1, t + 0.017 * relief))
          .multiplyScalar(0.9 + 0.018 * relief)
        colors.push(tint.r, tint.g, tint.b)
      }
      if (j === 0) continue
      const left = (j - 1) * cols + i,
        right = (j - 1) * cols + ((i + 1) % cols)
      indices.push(left, right, left + cols, right, right + cols, left + cols)
    }
  }
  // A lower-contrast skyline behind the saddles, with different summits
  // from the nearer range. Leave the northern window on the aurora open.
  yield
  const start = positions.length / 3
  for (let i = 0; i < cols; i++) {
    const a = (i * 2 * Math.PI) / cols
    const spur = 14 * noise(a, 13, 0.58) + 9 * noise(a, 38, 0.76) + 5 * noise(a, 77, 0.84) + 2 * noise(a, 208, 0.9)
    const north = smooth(0.86, 1, Math.cos(a))
    const h = snowy ? 100 + 1.45 * spur - 34 * north : 76 + spur
    const r = 278 + 15 * noise(a, 7)
    for (const t of [0, 1]) {
      positions.push(Math.sin(a) * (r + 35 * t), t * h, -Math.cos(a) * (r + 35 * t))
      if (!snowy) {
        tint.copy(foot).lerp(crest, 0.3 * t)
        colors.push(tint.r, tint.g, tint.b)
      }
    }
    const j = start + 2 * i,
      k = start + 2 * ((i + 1) % cols)
    indices.push(j, k, j + 1, k, k + 1, j + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (!snowy) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const rock = new T.MeshLambertMaterial({ map: grain, vertexColors: !snowy })
  rock.onBeforeCompile = (shader) => {
    const header = 'varying vec3 summitPoint; varying float snowShelf;\n'
    shader.uniforms.ridgeTime = atmosphere.get(scene)?.clock ?? { value: 0 }
    shader.vertexShader =
      header +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      summitPoint=position;
      snowShelf=normal.y;
    `,
        )
        .replace(
          '#include <fog_vertex>',
          `
      #include <fog_vertex>
      #ifdef FOG_EXP2
        float backRange = smoothstep(218.,260.,length(position.xz));
        float exposure = smoothstep(12.,${snowy ? 86 : 68}.,position.y);
        vFogDepth *= mix(.83,${snowy ? 0.216 : 0.298}, exposure) + backRange * ${snowy ? 0.085 : 0.009};
      #endif
    `,
        )
    shader.fragmentShader =
      header +
      'uniform float ridgeTime;\n' +
      (snowy ? alpineSurface : '') +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          snowy
            ? `
      diffuseColor.rgb*=alpineRock(map,summitPoint,snowShelf);
    `
            : `
      vec2 p=summitPoint.xz+summitPoint.y*vec2(.34,-.56);
      float coppice=texture2D(map,p*.003).r;
      float crown=texture2D(map,p*.021).r;
      float treeLine=smoothstep(.18,.61,snowShelf+.35*(crown-.5));
      vec3 leaves=mix(vec3(.089,.144,.09),vec3(.52,.188,.039),smoothstep(.31,.68,coppice+.36*(crown-.5)));
      diffuseColor.rgb=mix(diffuseColor.rgb,leaves,.72*treeLine)*(.74+.46*crown);
    `,
        )
        .replace(
          '#include <fog_fragment>',
          `
      #ifdef USE_FOG
        // Soft breaks in the valley mist follow the wind well below the summits.
        vec2 q=summitPoint.xz*.00057+vec2(-.00027,.00011)*ridgeTime;
        float wisp=texture2D(map,q).r + .41*texture2D(map,q*2.4).r;
        float band=abs(summitPoint.y - ${snowy ? 41 : 32}. + (wisp-.7)*14.);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.41*(1.-smoothstep(0.,9.,band)));
      #endif
      #include <fog_fragment>
    `,
        )
  }
  rock.customProgramCacheKey = () => (snowy ? 'alpine-haze' : 'autumn-haze')
  const ridges = new T.Mesh(geo, rock)
  ridges.name = 'distant-ridges'
  scene.add(ridges)
}
