import * as T from 'three'
import { alpineSurface } from './mountains'
import { mix, random, smooth } from './shapes'

let shared: T.DataTexture | undefined

export type Biome = 'island' | 'courtyard' | 'highland' | 'station'

// Seamless, linear data. Red holds the broad wash, green fine stems,
// blue the relief of small stones, and alpha their rounded silhouettes.
function grainMap() {
  if (shared) return shared
  const n = 512
  const rng = random(385)
  const rand = Float32Array.from({ length: n * n }, rng)
  const data = new Uint8ClampedArray(n * n * 4)
  const cell = (x: number, y: number) => (y & (n - 1)) * n + (x & (n - 1))
  function layer(x: number, y: number, w: number) {
    const i = x - (x % w),
      j = y - (y % w)
    const u = smooth(0, w, x - i),
      v = smooth(0, w, y - j)
    return mix(
      mix(rand[cell(i, j)], rand[cell(i + w, j)], u),
      mix(rand[cell(i, j + w)], rand[cell(i + w, j + w)], u),
      v,
    )
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = cell(x, y)
      const f =
        0.44 * layer(x, y, 64) +
        0.26 * layer(x, y, 32) +
        0.15 * layer(x, y, 8) +
        0.09 * layer(x, y, 4) +
        0.06 * rand[i]
      data[4 * i] = 255 * f
      data[4 * i + 1] = 120 + 46 * (rand[i] - 0.5)
      data[4 * i + 2] = 128 + 75 * (rng() - 0.5)
    }
  // Irregular clusters of short strokes instead of isolated noise pixels.
  for (let i = 0; i < 3600; i++) {
    const x = rng() * n,
      y = rng() * n,
      angle = (rng() - 0.5) * 3.7 + Math.sin((y * Math.PI) / 64)
    for (let k = 0; k < 5; k++) {
      const a = angle + (rng() - 0.5) * 1.64,
        span = 3 + rng() * 10,
        c = Math.cos(a),
        s = Math.sin(a)
      const light = 125 + 97 * rng()
      for (let j = 0; j < span; j++) {
        const u = Math.floor(x + c * j),
          v = Math.floor(y + s * j)
        data[4 * cell(u + 1, v + 1) + 1] = 74
        data[4 * cell(u, v) + 1] = mix(68, light, j / span)
      }
    }
  }
  for (let i = 0; i < 3900; i++) {
    const x = rng() * n,
      y = rng() * n,
      a = rng() * Math.PI
    const r = 1.12 + 4.95 * rng() ** 3,
      w = r * (0.38 + 0.6 * rng()),
      c = Math.cos(a),
      s = Math.sin(a),
      shade = 75 * rng()
    for (let v = Math.floor(y - r - 1); v < y + r + 1; v++)
      for (let u = Math.floor(x - r - 1); u < x + r + 1; u++) {
        const dx = u - x,
          dy = v - y
        const d = ((dx * c + dy * s) / r) ** 2 + ((dy * c - dx * s) / w) ** 2
        if (d > 1.19) continue
        const offset = 4 * cell(u, v)
        data[offset + 2] = d > 1 ? 53 : 145 + shade - 47 * d - (56 * (dx + 0.6 * dy)) / r
        data[offset + 3] = 255 * smooth(1.12, 0.59, d)
      }
  }
  const tex = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 4
  tex.generateMipmaps = true
  tex.needsUpdate = true
  tex.userData.shared = true
  shared = tex
  return tex
}

const wash = `
  // A continuous projection avoids dragging the grain along triangle
  // edges where the interpolated rock weight changes on a slope.
  vec2 tile=earth.xz+.31*earth.y*vec2(.59,-.26);
  vec4 closeup=texture2D(map,tile*.346);
  vec4 patina=texture2D(map,mat2(.75,-.6614,.6614,.75)*tile*.141);
  vec4 field=texture2D(map,tile*.035);
  float mottling=(field.r-.5)*.58+(patina.r-.5)*.41+(closeup.r-.5)*.25;
  float taper=1.-smoothstep(8.,38.,length(vViewPosition));
  float coarse=patina.r+closeup.r*.6+field.r*.38-.99;
  float path=smoothstep(.12,.92,bands.x+coarse*.81);
  float stone=max(bands.y,path);
  float flecks=(closeup.b-.5)*.76+patina.a*(closeup.b-.5)*.19;
  float stroke=(closeup.g-.5)*.86+(patina.g-.5)*.28;
  float relief=mix(stroke,flecks,stone);
  vec3 tint=vec3(.95+.24*mottling);
`
const grass = `
  // The worn centre is dry. Wet greens reach through the broken,
  // gravelly edge where the soil has not been trodden flat.
  float verge=4.*bands.x*(1.-bands.x)*(1.-bands.y);
  tint*=mix(vec3(.835,.94,.856),vec3(1.093,1.054,.989),smoothstep(-.16,.19,mottling));
  tint*=mix(vec3(1.),mix(vec3(.7,.88,.56),vec3(1.14,1.025,.96),path),verge);
  tint*=1.+relief*taper*(.66+.17*stone)+.14*coarse;
  tint+=vec3(.12,.108,.087)*closeup.a*stone*taper;
`
const snow = `
  vec2 scour=mat2(.916,-.401,.401,.916)*tile;
  float snowbank=texture2D(map,scour*vec2(.038,.16)+.116*field.r).r;
  float ripples=texture2D(map,scour*vec2(.12,.64)+.126*patina.r).r;
  float ridge=.54*snowbank+.23*ripples+.23*field.r;
  tint=mix(vec3(.728,.84,.974),vec3(.994,.994,1.),smoothstep(.26,.72,ridge));
  tint*=1.+(.087*(ripples-.5)+.118*(closeup.b-.5))*taper;
  tint*=mix(vec3(1.),vec3(.902,.961,.998),path);
  tint*=1.+bands.y*(.65*flecks+.25*coarse);
  float crystals=smoothstep(.78,.96,closeup.b)*smoothstep(.44,.59,field.g);
  tint+=.29*crystals*taper*(1.-path);
  // Snow settles unevenly between the ends of the sleepers. Let the
  // windward edge taper back into the powder away from the tracks.
  float rail=abs(earth.x-4.6);
  float drift=rail+.54*(snowbank-.5)+.28*coarse+.14*flecks;
  float grit=(1.-smoothstep(1.24,1.94,drift))*smoothstep(.29,.64,patina.r+.57*flecks);
  tint*=mix(1.,.52+.27*closeup.r,grit);
  tint+=vec3(.139,.15,.16)*smoothstep(1.17,1.67,drift)*(1.-smoothstep(1.72,2.86,rail));
`

export function groundMaterial(g: T.PlaneGeometry, biome: Biome, mask: Float32Array, grain?: T.Texture) {
  g.setAttribute('soil', new T.BufferAttribute(mask, 3))
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: grainMap() })
  const coast = biome === 'island'
  mat.customProgramCacheKey = () => 'earth-' + biome
  mat.onBeforeCompile = (shader, renderer) => {
    if (grain) shader.uniforms.strata = { value: grain }
    const header = 'varying vec3 earth,bands;\n'
    shader.vertexShader =
      header +
      'attribute vec3 soil;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      earth=position;
      bands=soil;
    `,
      )
    if (biome === 'station' || biome === 'courtyard') {
      // Let a little more light through the fog over the high ledges.
      shader.vertexShader = shader.vertexShader.replace(
        '#include <fog_vertex>',
        `
        #include <fog_vertex>
        #ifdef FOG_EXP2
          vFogDepth *= mix(1.,${biome === 'station' ? 0.69 : 0.86},smoothstep(8.,38.,earth.y));
        #endif
      `,
      )
    }
    let local = ''
    if (coast)
      local = `
      float wedge=earth.y+.11*earth.x-.085*earth.z+field.r*.21;
      float layer=texture2D(strata,vec2(earth.z*.001,wedge*.014)).r;
      tint*=1.+bands.y*(.29*(layer-.5)+.05*sin(wedge*6.));
      tint*=mix(vec3(1.),vec3(.52,.71,.78),bands.y*(1.-smoothstep(.3,1.35,earth.y+.3*field.r)));
      tint=mix(tint,vec3(.965+.24*mottling+.147*flecks),bands.z);
    `
    if (biome === 'courtyard')
      local = `
      float moss=smoothstep(.37,.64,patina.r+.36*(closeup.r-.5))*(1.-path);
      tint*=mix(vec3(1.055,.983,.93),vec3(.792,.97,.691),moss);
      tint*=1.+bands.z*(.44*flecks-.1);
      // A single wet band crosses the pebbles, granite and soil at the
      // pond's actual level. Lichen recedes at the waterline.
      float shore=1.-smoothstep(.97,1.28,length((earth.xz+vec2(0.,2.5))/vec2(9.5,6.7)));
      float above=earth.y-3.55+.058*coarse+.029*flecks;
      float wet=shore*(1.-smoothstep(.015,.21,above));
      tint*=mix(vec3(1.),vec3(.54,.69,.71),wet);
      float speckle=smoothstep(.53,.69,patina.r+.25*flecks+.13*coarse);
      float lichen=shore*bands.y*speckle*smoothstep(.035,.21,above);
      tint*=mix(vec3(1.),vec3(.78,1.19,.56),lichen);
      tint+=vec3(.11,.118,.06)*lichen*closeup.a;
    `
    if (biome === 'highland')
      local = `
      tint*=mix(vec3(1.),vec3(1.08,1.04,.907),smoothstep(.35,.75,field.r)*(1.-stone));
    `
    shader.fragmentShader =
      header +
      (coast ? 'uniform sampler2D strata;\n' : '') +
      (biome === 'station' ? alpineSurface : '') +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        wash +
          (biome === 'station' ? snow : grass) +
          local +
          `
      diffuseColor.rgb*=max(tint,vec3(.22));
    `,
      )
    // The opaque offscreen colour buffer has a spare alpha channel. Mark
    // ground fragments so the contact pass can distinguish props from slopes.
    // The transparent cloud rim shares this shader and needs its real opacity.
    if (renderer.capabilities.maxSamples >= 2)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        #ifdef OPAQUE
          gl_FragColor.a = 0.;
        #endif`,
      )
    if (biome === 'station')
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      if(earth.y>7.) {
        float stoneFace=smoothstep(7.,19.,earth.y)*(1.-smoothstep(.81,.97,bands.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,alpineRock(map,earth,bands.z),stoneFace);
      }
    `,
      )
  }
  return mat
}
