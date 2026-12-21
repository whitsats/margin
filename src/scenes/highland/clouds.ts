import * as T from 'three'
import type { SkyController, Triple } from '../../core/atmosphere'
import { Batch, random } from '../../core/shapes'

const cloudBillowGLSL = `
float cloudBillow(vec2 xz, float t){
  vec2 drift=xz+vec2(1.44,-.74)*t;
  float w1 = sin(drift.x * 0.024) * cos(drift.y * 0.022);
  float w2 = sin((drift.x * 0.7 - drift.y * 0.5) * 0.055) * 0.6;
  float w3 = cos(drift.x * 0.08 + drift.y * 0.07 + t * 0.019) * 0.35;
  return w1 * 2.6 + w2 * 1.6 + w3 * 0.9;
}`

const cloudSeaVert = `
varying vec3 worldPos;
varying float billow;
uniform float time;
${cloudBillowGLSL}
void main(){
  vec3 p = position;
  billow = cloudBillow(p.xz, time);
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
  float side = fbm(uv + warp + .155*sun.xz);
  float contour= smoothstep(.12,.76,puff2)*(.24+.76*ridge);
  vec3 col = mix(shadeColor, topColor, clamp(ridge*.84+.14*contour+(puff-side)*.91,0.,1.));
  vec3 viewDir = normalize(worldPos - cameraPosition);
  float sunGlint = pow(max(0., dot(normalize(viewDir.xz), normalize(sun.xz))), 5.) * (1. - night * 0.68);
  col += mix(vec3(1.0, 0.94, 0.8), vec3(0.45, 0.64, 0.88), night) * sunGlint * ridge * 0.3;
  float dist = length(worldPos - cameraPosition);
  col = mix(col, horizon, smoothstep(140., 460., dist) * 0.84);
  gl_FragColor = sRGBTransferEOTF(vec4(col, 1.));
  #include <colorspace_fragment>
}`

// Both ranges wrap around the plateau. Angular frequencies are integral so
// that the elevation, gullies and lighting join across the north seam.
function distantPeaks(scene: T.Scene, sky: SkyController, light: T.Color, shade: T.Color) {
  const material = new T.ShaderMaterial({
    uniforms: {
      tex: { value: sky.tex },
      horizon: { value: sky.horizon },
      light: { value: light },
      shade: { value: shade },
      sun: { value: sky.keyDir },
      time: sky.timeUniform,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 p, n;
      void main() {
        p = position;
        n = normal;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 horizon, light, shade, sun;
      uniform float time;
      uniform sampler2D tex;
      varying vec3 p, n;
      ${cloudBillowGLSL}
      float hashNoise(vec2 q) {
        vec2 s=fract(q);
        return texture2D(tex,(floor(q)+s*s*(3.-2.*s)+.5)/256.).r;
      }
      void main() {
        float d=length(p.xz);
        float nearLayer=1.-smoothstep(144.,171.,d);
        float cloudY=14.+cloudBillow(p.xz,time);
        float above=p.y-cloudY;
        vec2 bankUv=p.xz*.017+vec2(time*.022,-time*.012);
        float bank=hashNoise(bankUv)*.62+hashNoise(bankUv*2.25+vec2(4.1,2.3))*.38;
        float veilBase=2.6+bank*7.4+nearLayer*3.;
        float veilSpan=mix(14.,17.,nearLayer);
        float emerge=smoothstep(veilBase,veilBase+veilSpan,above);
        float alpha=emerge*emerge*(3.-2.*emerge);
        if(alpha<.002) discard;

        float depth=smoothstep(236.,321.,d);
        vec2 uv=p.xz+vec2(.45,.56)*p.y;
        float vein=hashNoise(uv*.24);
        float rockGrain=hashNoise(uv*1.3+vein*4.);
        float chip=hashNoise(uv*3.1);
        float strata=sin(.55*p.x+.37*p.z+p.y*2.35+4.*vein+rockGrain);
        float grit=vein*.52+rockGrain*.29+chip*.13+.06*strata-.47;
        vec3 N=normalize(n+vec3(grit*.34,.06*strata,0.));
        float sunlit=smoothstep(-.33,.88,dot(N,sun)+grit*.43);
        float snowline=59.+depth*17.+27.*(.65-N.y)-grit*23.;
        float snow=smoothstep(snowline-1.3,snowline+1.6,p.y);
        snow*=smoothstep(.16,.54,N.y+grit*.31+.012*(p.y-snowline));
        vec3 rock=shade*mix(vec3(.35,.42,.52),vec3(.84,.81,.79),sunlit);
        vec3 ice=mix(shade*vec3(.76,.84,.94),light,.22+.75*sunlit);
        vec3 cliff=mix(rock,ice,snow)*(.99+grit*.21);
        cliff=mix(cliff,cliff*vec3(.66,.76,.76),nearLayer);
        float mist = hashNoise(vec2(p.x*.031+p.z*.025,p.y*.133+vein*.29));
        float clarity=smoothstep(veilBase+2.,veilBase+34.,above+3.2*vein+4.8*mist)*(.85+.15*mist);
        clarity*=mix(.87,.53,depth)*smoothstep(.16,.90,emerge);
        vec3 cloudMist=mix(mix(shade,light,.76),horizon,.34);
        vec3 farHaze=mix(horizon,shade,.23);
        vec3 haze=mix(cloudMist,farHaze,smoothstep(veilBase+4.,veilBase+26.,above));
        gl_FragColor=sRGBTransferEOTF(vec4(mix(haze,cliff,clarity),alpha));
        #include <colorspace_fragment>
      }`,
  })
  const group = new T.Group()
  group.name = 'alpine-ridges'
  // Render concentric ranges back-to-front so translucent cloud-submerged
  // bases blend cleanly over the cloud sea and farther peaks without seams.
  for (let layer = 2; layer >= 0; layer--) {
    const positions: number[] = [],
      indices: number[] = []
    const columns = [840, 1216, 1056][layer],
      rows = [24, 26, 20][layer]
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      for (let i = 0; i < columns; i++) {
        const a = (i * Math.PI * 2) / columns
        const u =
          a +
          layer * 2.173 +
          0.093 * (1 - t) * Math.sin(8 * a + 2 * t) +
          0.008 * Math.sin(45 * a + 11 * t) +
          0.002 * Math.cos(139 * a - 25 * t)
        const wave = (k: number, f: number) => Math.sin(k * u + f)
        const peak = Math.exp(17 * (Math.cos(a + 0.07) - 1))
        const tall = Math.exp(43 * (Math.cos(a - 0.042) - 1))
        const outline =
          12 * wave(5, 1.52) +
          6.1 * wave(11, 2.8) +
          4.7 * wave(22, 1.3) +
          3.1 * wave(49, 4.2) +
          1.54 * wave(101, 1) +
          0.87 * wave(194, 2.37) +
          0.51 * wave(319, 3.1)
        const summit =
          [35, 56, 78][layer] +
          outline * (layer === 0 ? 0.51 : 1) +
          (layer === 1 ? 14 * peak + 10 * tall : layer === 2 ? 16 * peak : 0)
        const g = u + 0.075 * (1 - t) * wave(10, 1.4) + 0.011 * Math.sin(39 * u + 9 * t)
        const crease = (k: number, offset: number) => Math.abs(Math.sin(g * k + offset)) - 0.61
        const rib =
          11 * crease(19, 1.56) + 5.1 * crease(47, 1.92) + 1.82 * crease(99, 0.49) + 0.82 * crease(177, 1)
        const radius = [87, 152, 258][layer] + t * [55, 79, 114][layer] + 9 * wave(8, 1.2) + 2.5 * wave(21, t)
        const cut = 4 * t * (1 - t) * rib + 2.16 * wave(68, t * 11) * wave(37, 13 * t) + 1.04 * wave(173, t * 21)
        positions.push(Math.sin(a) * radius, 5 + (summit - 5) * t + cut, -Math.cos(a) * radius)
      }
    }
    for (let j = rows - 1; j >= 0; j--) {
      for (let i = 0; i < columns; i++) {
        const p = j * columns + i,
          q = j * columns + ((i + 1) % columns)
        indices.push(p, q, p + columns, q, q + columns, p + columns)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, material)
    mesh.renderOrder = -3 - layer
    group.add(mesh)
  }
  scene.add(group)
}

export function createCloudSeaAndPeaks(scene: T.Scene, sky: SkyController) {
  const rnd = random(977)
  const topVals = [0xfffdf5, 0xffcea6, 0x627ba6].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const shadeVals = [0xb6d2e6, 0xa86f7c, 0x243354].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const topColor = new T.Color()
  const shadeColor = new T.Color()

  const cloudGeo = new T.PlaneGeometry(1020, 1020, 108, 108)
  cloudGeo.rotateX(-Math.PI / 2)
  const cloudSea = new T.Mesh(
    cloudGeo,
    new T.ShaderMaterial({
      uniforms: {
        tex: { value: sky.tex },
        sun: { value: sky.keyDir },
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

  distantPeaks(scene, sky, topColor, shadeColor)

  const puffMat = new T.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  })
  puffMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      diffuseColor.a *= smoothstep(.03, .87, dot(normal, normalize(vViewPosition)));
      #include <opaque_fragment>
    `,
    )
  }
  const puffs = Array.from({ length: 34 }, (_, i) => {
    const b = new Batch(true)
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
        2,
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
      const a = time * 0.011 * p.speed
      p.mesh.position.x = p.baseX * Math.cos(a) - p.baseZ * Math.sin(a)
      p.mesh.position.z = p.baseZ * Math.cos(a) + p.baseX * Math.sin(a)
      p.mesh.position.y = p.baseY + 0.76 * Math.sin(time * 0.136 + p.phase)
    }
  }
}
