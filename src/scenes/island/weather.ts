import * as T from 'three'
import { createAtmosphere, worldRayVert, type Triple } from '../../core/atmosphere'
import { shore } from './terrain'

const waterFragment = `
varying vec3 worldRay;
uniform sampler2D tex, waves;
uniform vec3 sun, horizon, offshore, lagoon;
uniform float time,night;
float n(vec2 p) { return texture2D(tex,p/256.).r; }
void main(){
  vec2 p=worldRay.xz;
  vec3 view=worldRay-cameraPosition;
  float dist=length(view);
  vec3 ray=normalize(view);
  float glide=time*.29;
  float wind=n(p*.25+glide*.17);
  float waterline=texture2D(waves,p/260.+.5).r;
  float reef = smoothstep(.12,.45,waterline + wind*.06);
  vec3 deep=mix(offshore,lagoon,reef*.87+.1*wind);
  float chop=n(vec2(p.x*.68,p.y*3.15+glide)+wind*.89);
  float chop2=n(vec2(p.x*.19+.17*glide,p.y*1.52-glide*.58)+chop*.39);
  deep+=vec3(.025,.053,.047)*(1.-night*.65)*(floor((chop*.57+chop2*.43)*5.)-2.)*.64;
  float ribbon = smoothstep(.78,.81,chop2*.67+chop*.33)*.37;
  float tide=waterline+.021*wind+.007*chop;
  float foam=smoothstep(.48,.505,tide+.018*sin(wind*2.+time))*.7
      +smoothstep(.4,.46,tide)*smoothstep(.7,.8,sin(tide*105.-time*1.7+chop*.69))*.53;
  vec3 white=mix(vec3(.94,1.,.94),vec3(.45,.66,.72),night);
  float fresnel=pow(1.-abs(ray.y),5.);
  float beam=pow(max(0.,dot(normalize(ray.xz),normalize(sun.xz))),14.);
  deep=mix(deep,horizon,.29*fresnel);
  float glitter=smoothstep(.75-beam*.33,.8-beam*.33,chop*chop2);
  deep=mix(deep,white,min(1.,foam+ribbon));
  deep+=mix(vec3(1.,.93,.76),vec3(.34,.57,.7),night)*glitter*(.7+beam*.53);
  deep=mix(deep,horizon,smoothstep(88.,480.,dist)*.66);
  deep=mix(deep,vec3(.32,.41,.52),night*night*smoothstep(31.,132.,dist));
  gl_FragColor=vec4(deep,1.);
}`

function surfMap() {
  const n = 512,
    data = new Uint8Array(n * n)
  for (let i = 0; i < data.length; i++) {
    const x = 260 * ((i % n) / n - 0.5),
      z = 260 * (Math.floor(i / n) / n - 0.5)
    data[i] = T.MathUtils.clamp(128 + shore(x, z) * 6, 0, 255)
  }
  const tex = new T.DataTexture(data, n, n, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function islandAtmosphere(scene: T.Scene) {
  const sky = createAtmosphere(scene, {
    times: ['晴朗午后', '金色黄昏', '微雾夜晚'],
    defaultIndex: 0,
    nightWeights: [0, 0.5, 1],
    zenith: [0x147fba, 0x575b9b, 0x101833],
    horizon: [0xfff1d1, 0xffb476, 0x697d96],
    cloudLight: [0xfff9e5, 0xffd092, 0x506587],
    cloudShade: [0xb3cdda, 0xc27878, 0x283452],
    daylight: [0xffeac2, 0xffab67, 0x90b9ff],
    ambient: [0xe1f5ff, 0xffd3b3, 0x95b0e2],
    ground: [0xffd9b0, 0xffd9b0, 0x5b78ba],
    fog: [0xb1dbe6, 0xfbb692, 0x526985],
    sunIntensity: [2.28, 2.74, 0.91],
    ambientIntensity: [1.82, 1.52, 0.88],
    fogDensity: [0.0069, 0.0084, 0.0148],
    directions: [
      new T.Vector3(-0.92, 0.86, 0.32),
      new T.Vector3(-0.85, 0.19, -0.52),
      new T.Vector3(-0.29, 0.5, -0.84),
    ],
  })

  const lagoonVals = [0x47d5c4, 0xbf966f, 0x245065].map((c) => new T.Color(c).convertLinearToSRGB()) as Triple<T.Color>
  const offshoreVals = [0x0d93b3, 0x576b90, 0x142c4b].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const lagoon = new T.Color()
  const offshore = new T.Color()

  const sea = new T.Mesh(
    new T.PlaneGeometry(940, 940).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: {
        tex: { value: sky.tex },
        waves: { value: surfMap() },
        sun: { value: sky.sunDir },
        horizon: { value: sky.horizon },
        offshore: { value: offshore },
        lagoon: { value: lagoon },
        time: sky.timeUniform,
        night: sky.nightUniform,
      },
      vertexShader: worldRayVert,
      fragmentShader: waterFragment,
    }),
  )
  scene.add(sea)

  return {
    cycle: sky.cycle,
    update(dt: number, t: number, eye: T.Vector3) {
      const night = sky.update(dt, t, eye)
      const [a0, a1, a2] = sky.amount
      lagoon.setRGB(
        a0 * lagoonVals[0].r + a1 * lagoonVals[1].r + a2 * lagoonVals[2].r,
        a0 * lagoonVals[0].g + a1 * lagoonVals[1].g + a2 * lagoonVals[2].g,
        a0 * lagoonVals[0].b + a1 * lagoonVals[1].b + a2 * lagoonVals[2].b,
      )
      offshore.setRGB(
        a0 * offshoreVals[0].r + a1 * offshoreVals[1].r + a2 * offshoreVals[2].r,
        a0 * offshoreVals[0].g + a1 * offshoreVals[1].g + a2 * offshoreVals[2].g,
        a0 * offshoreVals[0].b + a1 * offshoreVals[1].b + a2 * offshoreVals[2].b,
      )
      return night
    },
  }
}
