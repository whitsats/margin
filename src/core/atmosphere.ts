import * as T from 'three'
import { mix, random } from './shapes'

export const worldRayVert = `
  varying vec3 worldRay;
  void main(){
    worldRay=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

const skyFragment = `
varying vec3 worldRay;
uniform sampler2D tex;
uniform vec3 zenith, horizon, sun, cloudLight, cloudShade;
uniform float time, night, cloudClear, cloudDensity, starBoost;
float n(vec2 p){
  vec2 f=fract(p);
  return texture2D(tex,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
  float f = .54*n(p);
  mat2 r = mat2(1.76,-1.18,1.18,1.76);
  f += .26*n(r*p);
  f += .13*n(r*r*p);
  f += .07*n(r*r*r*p);
  return f;
}
void main() {
  vec3 d = normalize(worldRay);
  float h = max(0.,d.y);
  float t = pow(smoothstep(-.012,.76,h), .26);
  vec3 sky=mix(horizon,zenith,t);
  float s = max(0., dot(sun,d));
  vec3 warm = mix(vec3(1.,.85,.56),vec3(.53,.79,1.),night);
  sky=mix(sky,warm, pow(s,6.)*.33 + pow(s,80.)*.42);
  sky+=pow(s,380.)*.25;
  sky=mix(sky,mix(vec3(1.,.99,.84),vec3(.97,1.,1.),night),smoothstep(.9988,.9991,s));
  vec2 p=d.xz/(h+.26)*2.2+vec2(.011*time,0.);
  vec2 warp=p+vec2(fbm(p*3.2),fbm(p*3.8+3.2))*.43;
  float clear = cloudClear*(1.-smoothstep(.06,.56,abs(d.x-.09)))*smoothstep(.022,.105,h);
  float f=fbm(warp+1.36)-clear+cloudDensity;
  float mask = smoothstep(.485,.524,f-.18*h);
  float edge = fbm(warp*1.2+1.33);
  vec3 cloud = mix(cloudShade,cloudLight,smoothstep(.32,.59,edge));
  cloud=mix(cloud,cloudLight,.6*(1.-smoothstep(.5,.59,f)));
  sky = mix(sky,cloud, mask * smoothstep(.0,.07,h)*.95);
  float wisps = fbm(p*vec2(1.8,9.)+time*.014);
  sky=mix(sky,cloudLight, .21*smoothstep(.61,.88,wisps)*smoothstep(.0,.15,h));
  vec2 starPos=d.xz/(h+.58)*170.;
  float star=texture2D(tex,(floor(starPos)+.5)/256.).g;
  sky += night * starBoost * smoothstep(.975,1.,star)* (1.-smoothstep(.0,.19,length(fract(starPos)-.5))) * smoothstep(.0,.24,h)*(1.-.8*mask);
  gl_FragColor=vec4(sky,1.);
}`

export function createNoiseTexture(seed = 78) {
  const rnd = random(seed)
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 256
  const tex = new T.DataTexture(data, 256, 256)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export type Triple<V> = [V, V, V]

export interface SkyConfig {
  times: Triple<string>
  defaultIndex?: 0 | 1 | 2
  nightWeights: Triple<number>
  zenith: Triple<number>
  horizon: Triple<number>
  cloudLight: Triple<number>
  cloudShade: Triple<number>
  daylight: Triple<number>
  ambient: Triple<number>
  ground: Triple<number>
  fog: Triple<number>
  sunIntensity: Triple<number>
  ambientIntensity: Triple<number>
  fogDensity: Triple<number>
  directions: Triple<T.Vector3>
  cloudClear?: number
  cloudDensity?: number
  starBoost?: number
  noiseSeed?: number
  shadowSpan?: number
}

export interface SkyController {
  readonly times: Triple<string>
  readonly tex: T.DataTexture
  readonly sunDir: T.Vector3
  readonly horizon: T.Color
  readonly timeUniform: { value: number }
  readonly nightUniform: { value: number }
  readonly amount: Triple<number>
  cycle(): string
  currentName(): string
  update(dt: number, t: number, eye: T.Vector3): number
}

export function createAtmosphere(scene: T.Scene, config: SkyConfig): SkyController {
  const sun = new T.DirectionalLight()
  const hemisphere = new T.HemisphereLight(0xf1f8ff, 0xffd7bb, 1.6)
  sun.castShadow = true
  const shadow = sun.shadow
  shadow.mapSize.set(2048, 2048)
  shadow.bias = -0.00028
  shadow.normalBias = 0.036
  const span = config.shadowSpan ?? 46
  Object.assign(shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 2, far: 210 })
  shadow.camera.updateProjectionMatrix()
  scene.add(sun, sun.target, hemisphere)

  const haze = (scene.fog = new T.FogExp2(config.fog[config.defaultIndex ?? 0], config.fogDensity[config.defaultIndex ?? 0]))
  const tex = createNoiseTexture(config.noiseSeed ?? 78)
  const sunDir = new T.Vector3()
  const timeUniform = { value: 0 }
  const nightUniform = { value: config.nightWeights[config.defaultIndex ?? 0] }

  const makeSRGB = (vals: Triple<number>) => vals.map((c) => new T.Color(c).convertLinearToSRGB()) as Triple<T.Color>
  const makeLinear = (vals: Triple<number>) => vals.map((c) => new T.Color(c)) as Triple<T.Color>

  const zenithVals = makeSRGB(config.zenith)
  const horizonVals = makeSRGB(config.horizon)
  const cloudLightVals = makeSRGB(config.cloudLight)
  const cloudShadeVals = makeSRGB(config.cloudShade)
  const daylightVals = makeLinear(config.daylight)
  const ambientVals = makeLinear(config.ambient)
  const groundVals = makeLinear(config.ground)
  const fogVals = makeLinear(config.fog)

  const zenith = new T.Color()
  const horizon = new T.Color()
  const cloudLight = new T.Color()
  const cloudShade = new T.Color()

  const sky = new T.Mesh(
    new T.SphereGeometry(460, 48, 24),
    new T.ShaderMaterial({
      uniforms: {
        tex: { value: tex },
        sun: { value: sunDir },
        time: timeUniform,
        night: nightUniform,
        zenith: { value: zenith },
        horizon: { value: horizon },
        cloudLight: { value: cloudLight },
        cloudShade: { value: cloudShade },
        cloudClear: { value: config.cloudClear ?? 0.35 },
        cloudDensity: { value: config.cloudDensity ?? 0 },
        starBoost: { value: config.starBoost ?? 1 },
      },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: worldRayVert.replace('gl_Position=', 'worldRay-=cameraPosition; gl_Position='),
      fragmentShader: skyFragment,
    }),
  )
  sky.renderOrder = -100
  scene.add(sky)

  let target: number = config.defaultIndex ?? 0
  const amount: Triple<number> = [0, 0, 0]
  amount[target] = 1

  const blendColor = (out: T.Color, colors: Triple<T.Color>) => {
    out.setRGB(
      amount[0] * colors[0].r + amount[1] * colors[1].r + amount[2] * colors[2].r,
      amount[0] * colors[0].g + amount[1] * colors[1].g + amount[2] * colors[2].g,
      amount[0] * colors[0].b + amount[1] * colors[1].b + amount[2] * colors[2].b,
    )
  }
  const blendNumber = (values: Triple<number>) =>
    amount[0] * values[0] + amount[1] * values[1] + amount[2] * values[2]

  return {
    times: config.times,
    tex,
    sunDir,
    horizon,
    timeUniform,
    nightUniform,
    amount,
    cycle() {
      target = (target + 1) % 3
      return config.times[target]
    },
    currentName() {
      return config.times[target]
    },
    update(dt: number, t: number, eye: T.Vector3) {
      const k = 1 - Math.exp(-dt * 1.38)
      for (let i = 0; i < 3; i++) amount[i] = mix(amount[i], Number(i === target), k)
      timeUniform.value = t
      nightUniform.value = blendNumber(config.nightWeights)
      blendColor(zenith, zenithVals)
      blendColor(horizon, horizonVals)
      blendColor(cloudLight, cloudLightVals)
      blendColor(cloudShade, cloudShadeVals)
      sky.position.copy(eye)
      sunDir.set(0, 0, 0)
      for (let i = 0; i < 3; i++) sunDir.addScaledVector(config.directions[i], amount[i])
      sunDir.normalize()
      sun.target.position.copy(eye).round()
      sun.position.copy(sun.target.position).addScaledVector(sunDir, 98)
      blendColor(sun.color, daylightVals)
      sun.intensity = blendNumber(config.sunIntensity)
      blendColor(hemisphere.color, ambientVals)
      hemisphere.intensity = blendNumber(config.ambientIntensity)
      blendColor(hemisphere.groundColor, groundVals)
      haze.density = blendNumber(config.fogDensity)
      blendColor(haze.color, fogVals)
      return nightUniform.value
    },
  }
}
