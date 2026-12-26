import * as T from 'three'
import type { SkyController, Triple } from '../../core/atmosphere'
import { ridgeProfile } from '../../core/mountains'
import { billows, cloudField, type CloudField } from './bank'

const cloudSeaVert = `
varying vec3 worldPos;
${cloudField}
void main(){
  worldPos = vec3(position.x,bankAt(position.xz).x,position.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos,1.);
}`

const cloudSeaFrag = `
varying vec3 worldPos;
uniform vec3 sun, horizon, topColor, shadeColor;
uniform float night;
${cloudField}
void main(){
  vec2 p=worldPos.xz;
  vec4 cloud=bankAt(p);
  vec3 ray=worldPos-cameraPosition;
  float dist=length(ray);
  vec3 viewDir=ray/dist;

  // Broad daylight from above, a cool underside and soft shadows cast by
  // the next crest. Fine wisps advect a little faster than the body.
  vec2 q=roll*(p+vec2(1.02,-.43)*bankClock)/27.;
  vec3 curl=texture2D(bankMap,q+cloud.x*.006).rgb;
  vec2 slope=cloud.yz+.21*((curl.gb-.502)*roll);
  vec3 normal=normalize(vec3(slope.x*1.53,1.,slope.y*1.53));
  float rim=bankAt(p+sun.xz*8.).x-cloud.x;
  float occlusion=smoothstep(-1.,3.6,rim-sun.y*2.);
  float soft=smoothstep(3.6,8.9,cloud.w+.8*(curl.r-.44));
  float light=dot(normal,sun)-.56*sun.y;
  float amount=clamp(.11+.61*soft+.4*light-.24*occlusion,0.,1.);
  vec3 col=mix(shadeColor,topColor,amount);
  float glow=pow(max(0.,dot(viewDir,sun)),5.)*(1.-.68*night);
  col=mix(col,topColor,(.12+.51*soft)*glow);
  col=mix(col,horizon,.86*smoothstep(94.,380.,dist));
  gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
  #include <colorspace_fragment>
}`

const rockFrag = `
uniform vec3 horizon, light, shade, sun;
uniform float night;
uniform sampler2D tex;
varying vec3 p, n;
${cloudField}
float grain(vec2 q) {
  vec2 s=fract(q);
  return texture2D(tex,(floor(q)+s*s*(3.-2.*s)+.5)/256.).r;
}
void main() {
  float d=length(p.xz);
  float depth=smoothstep(140.,357.,d);
  float above=p.y-bankAt(p.xz).x;
  float mist=grain(p.xz*.031+vec2(.024,-.009)*bankClock);
  float base=above-4.8*mist;
  float alpha=smoothstep(.9,17.,base);
  if(alpha<.002) discard;

  // Tilt the strata through world space so snow can catch on individual
  // shelves, run into shaded gullies and leave exposed rock on steep faces.
  vec2 uv=p.xz+vec2(.27,-.36)*p.y;
  float seams=grain(uv*.081);
  float vein=grain(vec2(.18*p.x+.12*p.z,.31*p.y+.052*p.x-.056*p.z+seams));
  float grit=grain(uv*1.12+vein*2.)-.5;
  // Gouges run downhill across the snow line. An exposed rib can be
  // followed from the summit into the mist through the long lens.
  float ridge=grain(vec2(.23*p.x-.14*p.z-.036*p.y,.095*p.y+.047*p.z)+seams*.89);
  float rib=(1.-smoothstep(.01,.28,abs(ridge-.48)))*smoothstep(.12,.84,vein);
  float relief=(seams-.5)*.62+(vein-.5)*.68+.48*grit-.18*rib;
  vec3 N=normalize(n+vec3(.29*relief,.19*(vein-.5),-.14*grit));
  float exposure=dot(N,sun);
  float sunlit=smoothstep(-.27,.87,exposure+.3*relief);
  float freeze=p.y-54.-19.*depth+6.*relief+1.65*grit-4.*exposure;
  float snow=smoothstep(-8.,5.,freeze)*smoothstep(.42,.68,N.y+.23*relief+.003*freeze-.082*rib);
  vec3 rock=shade*mix(vec3(.33,.4,.54),vec3(.83,.78,.78),sunlit);
  float dusk=1.-smoothstep(.03,.34,abs(night-.45));
  float crest=smoothstep(54.,92.,p.y);
  float alpenglow=dusk*crest*smoothstep(-.42,.54,exposure+.26*N.y);
  vec3 ice=mix(shade*vec3(.66,.76,.95),light,.22+.74*sunlit);
  ice=mix(ice,light,.68*alpenglow);
  vec3 cliff=mix(rock,ice,snow)*(.99+.16*relief-.08*rib);
  float clarity=smoothstep(.3,33.,base+4.*vein)*mix(.96,.62,depth);
  float vapour=grain(p.xz*.012+vec2(-.015,.004)*bankClock);
  clarity*=1.-.44*(1.-smoothstep(0.,6.5,abs(above-19.+9.*(vapour-.5))))*smoothstep(.22,.83,vapour);
  vec3 haze=mix(mix(shade,light,.6),mix(horizon,shade,.4),smoothstep(5.,45.,base));
  gl_FragColor=sRGBTransferEOTF(vec4(mix(haze,cliff,clarity),alpha));
  #include <colorspace_fragment>
}`

function* ridgeGeometry(layer: number) {
  const noise = ridgeProfile(23 + layer * 287)
  const positions: number[] = [],
    indices: number[] = []
  const columns = [720, 1248, 1184][layer],
    rows = [19, 28, 24][layer]
  for (let j = 0; j <= rows; j++) {
    if (j % 8 === 0) yield
    const t = j / rows,
      foot = 1 - t
    for (let i = 0; i < columns; i++) {
      const a = (i * Math.PI * 2) / columns
      const u = a + 0.13 * foot * noise(a + 0.43 * t, 7) + 0.027 * foot * noise(a - 0.17 * t, 26)
      const g = u + layer * 1.234 + 0.63
      const crags =
        9.8 * noise(g, 27, 0.71) + 6.2 * noise(g, 63, 0.8) + 3.7 * noise(g, 142, 0.81) + 1.68 * noise(g, 312, 0.94)
      const pass = 13 * noise(g, 7) + 9.2 * noise(g, 15, 0.54)
      // A long west shoulder and a short east face, with a lower notch
      // towards the sunrise. Spreading the base breaks up parallel fluting.
      const x = Math.atan2(Math.sin(u + 0.214), Math.cos(u + 0.214))
      const slope = x < 0 ? 0.41 : 0.235
      const spire = Math.max(0, 1 - Math.abs(x) / (slope + 0.22 * foot))
      const notch = Math.max(0, 1 - Math.abs(x - 0.36) / 0.32)
      const spur = Math.max(0, 1 - Math.abs(x - 0.52) / 0.14)
      const summit =
        [26, 47, 80][layer] +
        (pass + crags) * [0.86, 1, 1.34][layer] +
        [0, 48, 12][layer] * spire +
        [0, -19, 15][layer] * notch +
        [0, 0, 19][layer] * spur
      const ledges =
        10.2 * noise(g + 0.23 * t, 18, 0.8) +
        6.2 * noise(g - 0.115 * t, 42, 0.83) +
        2.65 * noise(g + 0.1 * t, 94, 0.7)
      const radius = [87, 157, 264][layer] + t * [52, 79, 113][layer] + 10 * noise(g, 11) + 3 * noise(g, 31)
      // Fractures cut across the slope rather than repeating the skyline.
      const v = g + 0.105 * foot * noise(g, 17) + 0.025 * noise(g - 0.2 * t, 23)
      const rib =
        7.8 * (0.36 - Math.abs(noise(v, 52, 0.89))) + 3.7 * (0.37 - Math.abs(noise(v + 0.1 * t, 125, 0.92)))
      const crest = 2.4 * noise(v, 173, 0.94) + 1.08 * noise(v, 361, 0.95)
      const y = 5 + (summit - 5) * t + 4 * foot * t * ledges + rib * t * (1 + 1.6 * foot)
        + (layer === 0 ? 0.42 : 1) * t * crest
      positions.push(Math.sin(a) * radius, y, -Math.cos(a) * radius)
    }
  }
  for (let j = rows - 1; j >= 0; j--)
    for (let i = 0; i < columns; i++) {
      const p = j * columns + i,
        q = j * columns + ((i + 1) % columns)
      indices.push(p, q, p + columns, q, q + columns, p + columns)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function* distantPeaks(scene: T.Scene, sky: SkyController, light: T.Color, shade: T.Color, bank: CloudField) {
  const material = new T.ShaderMaterial({
    uniforms: {
      ...bank,
      tex: { value: sky.tex },
      horizon: { value: sky.horizon },
      light: { value: light },
      shade: { value: shade },
      sun: { value: sky.keyDir },
      night: sky.nightUniform,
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
    fragmentShader: rockFrag,
  })
  const group = new T.Group()
  group.name = 'alpine-ridges'
  // Blend the submerged bases back-to-front over the cloud sea.
  for (let layer = 2; layer >= 0; layer--) {
    const mesh = new T.Mesh(yield* ridgeGeometry(layer), material)
    mesh.renderOrder = -3 - layer
    group.add(mesh)
  }
  scene.add(group)
}

export function* createCloudSeaAndPeaks(scene: T.Scene, sky: SkyController) {
  const bank = { bankMap: { value: yield* billows() }, bankClock: sky.timeUniform }
  const topVals = [0xf6f5ec, 0xffd39f, 0x657fae].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const shadeVals = [0x90b0d2, 0x815f7e, 0x1e2e50].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const topColor = new T.Color()
  const shadeColor = new T.Color()

  // Concentrate vertices in the first 120 metres under the overlooks.
  const cloudGeo = new T.PlaneGeometry(2, 2, 270, 270)
  const pos = cloudGeo.attributes.position
  const spread = (x: number) => 115 * x + 395 * x ** 7
  for (let j = 0; j < pos.count; j++) pos.setXYZ(j, spread(pos.getX(j)), 16, -spread(pos.getY(j)))
  const cloudSea = new T.Mesh(
    cloudGeo,
    new T.ShaderMaterial({
      uniforms: {
        ...bank,
        sun: { value: sky.keyDir },
        horizon: { value: sky.horizon },
        topColor: { value: topColor },
        shadeColor: { value: shadeColor },
        night: sky.nightUniform,
      },
      vertexShader: cloudSeaVert,
      fragmentShader: cloudSeaFrag,
    }),
  )
  cloudSea.name = 'cloud-sea'
  scene.add(cloudSea)

  yield* distantPeaks(scene, sky, topColor, shadeColor, bank)
  return {
    bank,
    update() {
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
    },
  }
}
