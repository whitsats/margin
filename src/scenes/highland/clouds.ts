import * as T from 'three'
import type { SkyController, Triple } from '../../core/atmosphere'
import { buildMountainRange } from '../../core/craft'
import { Batch, random } from '../../core/shapes'

const cloudSeaVert = `
varying vec3 worldPos;
varying float billow;
uniform float time;
void main(){
  vec3 p = position;
  float w1 = sin(p.x * 0.024 + time * 0.22) * cos(p.z * 0.022 - time * 0.14);
  float w2 = sin((p.x * 0.7 - p.z * 0.5) * 0.055 + time * 0.31) * 0.6;
  float w3 = cos(p.x * 0.08 + p.z * 0.07 - time * 0.19) * 0.35;
  billow = w1 * 2.6 + w2 * 1.6 + w3 * 0.9;
  p.y += billow;
  vec4 wp = modelMatrix * vec4(p, 1.);
  worldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`

const cloudSeaFrag = `
varying vec3 worldPos;
varying float billow;
uniform sampler2D tex;
uniform vec3 sun, horizon, topColor, shadeColor;
uniform float time, night;
float n(vec2 p){
  vec2 f = fract(p);
  return texture2D(tex, (floor(p) + f * f * (3. - 2. * f) + .5) / 256.).r;
}
float fbm(vec2 p){
  float v = .54 * n(p);
  mat2 m = mat2(1.68, -1.12, 1.12, 1.68);
  v += .28 * n(m * p);
  v += .18 * n(m * m * p);
  return v;
}
void main(){
  vec2 uv = worldPos.xz * 0.015 + vec2(time * 0.022, -time * 0.012);
  vec2 warp = vec2(fbm(uv * 2.0), fbm(uv * 1.8 + 4.2)) * 0.55;
  float puff = fbm(uv + warp);
  float puff2 = fbm(uv * 2.4 - warp * 0.4 + time * 0.015);
  float ridge = smoothstep(0.24, 0.78, puff * 0.65 + puff2 * 0.35 + billow * 0.065);
  vec3 col = mix(shadeColor, topColor, ridge);
  vec3 viewDir = normalize(worldPos - cameraPosition);
  float sunGlint = pow(max(0., dot(normalize(viewDir.xz), normalize(sun.xz))), 5.) * (1. - night * 0.68);
  col += mix(vec3(1.0, 0.94, 0.8), vec3(0.45, 0.64, 0.88), night) * sunGlint * ridge * 0.3;
  float dist = length(worldPos - cameraPosition);
  col = mix(col, horizon, smoothstep(140., 460., dist) * 0.84);
  gl_FragColor = vec4(col, 1.);
}`

export function createCloudSeaAndPeaks(scene: T.Scene, sky: SkyController) {
  const rnd = random(977)
  const topVals = [0xfffdf5, 0xffcea6, 0x627ba6].map((c) => new T.Color(c).convertLinearToSRGB()) as Triple<T.Color>
  const shadeVals = [0xb6d2e6, 0xa86f7c, 0x243354].map((c) => new T.Color(c).convertLinearToSRGB()) as Triple<T.Color>
  const topColor = new T.Color()
  const shadeColor = new T.Color()

  const cloudGeo = new T.PlaneGeometry(1020, 1020, 108, 108)
  cloudGeo.rotateX(-Math.PI / 2)
  const cloudSea = new T.Mesh(
    cloudGeo,
    new T.ShaderMaterial({
      uniforms: {
        tex: { value: sky.tex },
        sun: { value: sky.sunDir },
        horizon: { value: sky.horizon },
        topColor: { value: topColor },
        shadeColor: { value: shadeColor },
        time: sky.timeUniform,
        night: sky.nightUniform,
      },
      vertexShader: cloudSeaVert,
      fragmentShader: cloudSeaFrag,
    }),
  )
  cloudSea.position.y = 14.0
  scene.add(cloudSea)

  // Far-horizon jagged snow-tipped alpine mountain ranges (pushed far out to 210..290m so
  // they frame the cloud sea delicately in atmospheric mist — NEVER giant looming boulders!).
  buildMountainRange(
    scene,
    [
      [-210, -235, 88, 68],
      [-72, -275, 105, 82],
      [92, -260, 96, 74],
      [230, -180, 92, 66],
      [265, -18, 86, 60],
      [215, 168, 88, 62],
      [-235, -36, 86, 62],
      [-195, 165, 92, 64],
      [18, 265, 96, 58],
    ],
    {
      base: 0x6d87a0,
      mid: 0x8ea7bf,
      cap: 0xf4f9ff,
      baseY: 11,
      seed: 985,
    },
  )

  // Multi-layer soft volumetric cumulus cloud banks hugging the plateau cliff skirts & floating above the cloud deck!
  const puffMat = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.82 })
  const puffs = Array.from({ length: 34 }, (_, i) => {
    const b = new Batch()
    const baseR = 5.5 + rnd() * 6.5
    const lobes = 5 + (i % 3)
    for (let k = 0; k < lobes; k++) {
      const a = (k * Math.PI * 2) / lobes + rnd() * 0.5
      const rad = baseR * (0.55 + rnd() * 0.4)
      b.lump(
        k % 2 ? 0xffffff : 0xeef5fc,
        [Math.cos(a) * baseR * 0.62, (k % 3) * 0.85, Math.sin(a) * baseR * 0.52],
        [rad, rad * 0.36, rad * 0.86],
        [0, a, 0],
        1,
        0.1,
      )
    }
    const mesh = b.build(scene, false, puffMat)
    const ang = (i / 34) * Math.PI * 2 + rnd() * 0.25
    const dist = i < 14 ? 68 + rnd() * 34 : 108 + rnd() * 75
    const baseX = Math.cos(ang) * dist
    const baseZ = Math.sin(ang) * dist
    const baseY = 14.8 + rnd() * 6.5
    mesh.position.set(baseX, baseY, baseZ)
    return { mesh, baseX, baseY, baseZ, speed: 0.45 + rnd() * 0.55, phase: rnd() * 6.28 }
  })

  return (time: number) => {
    const [a0, a1, a2] = sky.amount
    topColor.setRGB(
      a0 * topVals[0].r + a1 * topVals[1].r + a2 * topVals[2].r,
      a0 * topVals[0].g + a1 * topVals[1].g + a2 * topVals[2].g,
      a0 * topVals[0].b + a1 * topVals[1].b + a2 * topVals[2].b,
    )
    shadeColor.setRGB(
      a0 * shadeVals[0].r + a1 * shadeVals[1].r + a2 * shadeVals[2].r,
      a0 * shadeVals[0].g + a1 * shadeVals[1].g + a2 * shadeVals[2].g,
      a0 * shadeVals[0].b + a1 * shadeVals[1].b + a2 * shadeVals[2].b,
    )
    for (const p of puffs) {
      p.mesh.position.x = p.baseX + Math.sin(time * 0.08 * p.speed + p.phase) * 9
      p.mesh.position.z = p.baseZ + Math.cos(time * 0.06 * p.speed + p.phase) * 9
      p.mesh.position.y = p.baseY + Math.sin(time * 0.28 + p.phase) * 0.65
    }
  }
}
