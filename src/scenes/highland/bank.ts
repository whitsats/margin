import * as T from 'three'
import { random } from '../../core/shapes'

let cached: T.DataTexture | undefined

// Bake a periodic height field once. Each scale is a soft union of overlapping
// lobes. The two slope channels keep the lighting independent of mesh density.
export function* billows() {
  if (cached) return cached
  const rnd = random(977)
  const size = 512
  const at = (x: number, y: number) => (x & (size - 1)) + (y & (size - 1)) * size
  const field = new Float32Array(size * size)
  const layer = new Float32Array(field.length)
  function scatter(radius: number, gain: number) {
    layer.fill(0)
    for (let i = 0; i < (size / radius) ** 2 * 1.45; i++) {
      const cx = rnd() * size,
        cy = rnd() * size
      const rx = radius * (0.64 + rnd() * 0.65)
      const ry = radius * (0.68 + rnd() * 0.56)
      const peak = 0.53 + rnd() * 0.47
      for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
        const v = 1 - ((y - cy) / ry) ** 2
        for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
          const d = v - ((x - cx) / rx) ** 2
          if (d <= 0) continue
          const j = at(x, y)
          const h = peak * Math.sqrt(d)
          const blend = Math.max(0, 0.32 - Math.abs(h - layer[j]))
          layer[j] = Math.max(h, layer[j]) + (blend * blend) / 1.28
        }
      }
    }
    // Soften the intersections at the bottom of each bank.
    for (let j = 0; j < field.length; j++) field[j] += gain * layer[j] ** 1.6
  }
  yield
  scatter(58, 0.54)
  yield
  scatter(24, 0.27)
  yield
  scatter(10, 0.13)
  yield
  scatter(4, 0.06)
  yield
  const data = new Uint8ClampedArray(4 * field.length)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const j = at(x, y)
      data[4 * j] = 255 * field[j]
      data[4 * j + 1] = 128 + 1250 * (field[at(x - 2, y)] - field[at(x + 2, y)])
      data[4 * j + 2] = 128 + 1250 * (field[at(x, y - 2)] - field[at(x, y + 2)])
      data[4 * j + 3] = 255
    }
  const tex = new T.DataTexture(new Uint8Array(data.buffer), size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  tex.userData.shared = true
  cached = tex
  return tex
}

export const cloudField = `
uniform sampler2D bankMap;
uniform float bankClock;
const mat2 roll=mat2(.8,.6,-.6,.8);
vec4 bankAt(vec2 p) {
  vec2 q=(p+vec2(.91,-.38)*bankClock)/248.;
  vec3 lo=texture2D(bankMap,q).rgb;
  vec2 uv=roll*q*2.47+vec2(.32,.17+bankClock*.00088);
  vec3 hi=texture2D(bankMap,uv+.03*(lo.r-.5)).rgb;
  vec2 slope=lo.gb-.502+.76*((hi.gb-.502)*roll);
  // Hold the top below the lowest walkable shelf (16.5 m) near land.
  float offshore=smoothstep(74.,109.,length(p-vec2(0.,4.)));
  float loft=9.4*lo.r+3.1*hi.r;
  float height=11.25+loft*mix(.39,1.,offshore);
  return vec4(height,slope,loft);
}`

export type CloudField = {
  bankMap: { value: T.DataTexture }
  bankClock: { value: number }
}

// Only the triangles along the lower rim are translucent. The opaque ground
// still occludes the meadow and the normal walking surface stays fully visible.
export function mistAtRim(ground: T.MeshLambertMaterial, bank: CloudField) {
  const material = ground.clone()
  material.transparent = true
  material.customProgramCacheKey = () => 'highland-mist'
  material.onBeforeCompile = (shader, renderer) => {
    ground.onBeforeCompile(shader, renderer)
    Object.assign(shader.uniforms, bank)
    shader.fragmentShader =
      cloudField +
      '\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float clearance=earth.y-bankAt(earth.xz).x;
      float reveal=smoothstep(1.38,11.3,clearance);
      float fade=smoothstep(1.2,5.,length(vViewPosition))*(1.-smoothstep(17.,24.5,earth.y));
      // The flat southern meadow also dips below 24.5 m. Keep its turf
      // solid, even when looking down into the valley from the summit.
      fade*=1.-smoothstep(16.,19.5,earth.y)*(1.-bands.y);
      diffuseColor.a*=mix(1.,reveal,fade);
      if(diffuseColor.a<.006) discard;
      #include <opaque_fragment>
    `,
      )
  }
  return material
}
