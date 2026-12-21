import * as T from 'three'
import { random } from './shapes'
import { solarClock } from './daylight'
import { skyFragment } from './skyShader'

export const worldRayVert = `
  varying vec3 worldRay;
  void main(){
    worldRay=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`

// The existing lighting pass can use the same wind and light as the sky
// without retaining a reference to the previous biome.
export const atmosphere = new WeakMap<
  T.Scene,
  {
    tex: T.DataTexture
    key: T.Vector3
    clock: { value: number }
    night: { value: number }
    haze: T.Color
    veil: T.Vector3
  }
>()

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
  fullMoon?: boolean
  noiseSeed?: number
  shadowSpan?: number
}

export interface SkyController {
  readonly times: Triple<string>
  readonly tex: T.DataTexture
  readonly hour: number
  readonly keyDir: T.Vector3
  readonly sunDir: T.Vector3
  readonly moonDir: T.Vector3
  readonly horizon: T.Color
  readonly timeUniform: { value: number }
  readonly nightUniform: { value: number }
  readonly amount: Triple<number>
  cycle(): string
  setTimeFlow(enabled: boolean): void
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

  const haze = (scene.fog = new T.FogExp2(
    config.fog[config.defaultIndex ?? 0],
    config.fogDensity[config.defaultIndex ?? 0],
  ))
  const tex = createNoiseTexture(config.noiseSeed ?? 78)
  const orbit = solarClock(config)
  const { amount, key } = orbit
  const turns = { value: orbit.turns },
    twilight = { value: 0 }
  const veil = new T.Vector3()
  const timeUniform = { value: 0 }
  const nightUniform = { value: config.nightWeights[config.defaultIndex ?? 0] }

  atmosphere.set(scene, { tex, key, clock: timeUniform, night: nightUniform, haze: haze.color, veil })
  const makeSRGB = (vals: Triple<number>) =>
    vals.map((c) => new T.Color(c).convertLinearToSRGB()) as Triple<T.Color>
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
        airMap: { value: tex },
        sun: { value: orbit.daylight },
        moon: { value: orbit.moon },
        fullMoon: { value: config.fullMoon ?? false },
        turns,
        twilight,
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
  sky.name = 'sky-dome'
  sky.renderOrder = -100
  scene.add(sky)
  sky.material.addEventListener('dispose', () => {
    if (atmosphere.get(scene)?.tex === tex) atmosphere.delete(scene)
  })

  const morning = {
    top: new T.Color(0x729ac6).convertLinearToSRGB(),
    horizon: new T.Color(0xffd5a5).convertLinearToSRGB(),
    cloud: new T.Color(0xffebca).convertLinearToSRGB(),
    shadow: new T.Color(0xcd9aa5).convertLinearToSRGB(),
    fog: new T.Color(0xf4c7b6),
    glow: new T.Color(0xffd7ab),
  }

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
    get hour() {
      return orbit.hour
    },
    keyDir: key,
    sunDir: orbit.daylight,
    moonDir: orbit.moon,
    horizon,
    timeUniform,
    nightUniform,
    amount,
    cycle: orbit.cycle,
    setTimeFlow: orbit.setTimeFlow,
    currentName: orbit.currentName,
    update(dt: number, t: number, eye: T.Vector3) {
      const { dawn, blush, dark, moonWeight } = orbit.advance(dt)
      turns.value = orbit.turns
      twilight.value = blush
      veil.set(config.cloudDensity ?? 0, config.cloudClear ?? 0.35, blush)
      timeUniform.value = t
      nightUniform.value = blendNumber(config.nightWeights)
      blendColor(zenith, zenithVals)
      blendColor(horizon, horizonVals)
      blendColor(cloudLight, cloudLightVals)
      blendColor(cloudShade, cloudShadeVals)
      sky.position.copy(eye)
      zenith.lerp(morning.top, dawn * 0.8)
      horizon.lerp(morning.horizon, dawn * 0.93)
      cloudLight.lerp(morning.cloud, dawn * 0.91)
      cloudShade.lerp(morning.shadow, dawn * 0.83)
      sun.target.position.copy(eye).round()
      sun.position.copy(sun.target.position).addScaledVector(key, 98)
      blendColor(sun.color, daylightVals)
      sun.color.lerp(morning.glow, dawn * 0.74)
      // As the key crosses the horizon the sky briefly supplies most of
      // the fill light. This softens the handoff to the moon's shadows.
      const exchange = 4 * moonWeight * (1 - moonWeight)
      sun.intensity = blendNumber(config.sunIntensity) * (1 - 0.72 * exchange) * (1 - 0.36 * blush)
      blendColor(hemisphere.color, ambientVals)
      hemisphere.intensity = blendNumber(config.ambientIntensity) * (1 + 0.07 * exchange - 0.056 * (1 - dark))
      blendColor(hemisphere.groundColor, groundVals)
      haze.density = blendNumber(config.fogDensity) * (0.89 + 0.19 * dawn + 0.075 * blush)
      blendColor(haze.color, fogVals)
      haze.color.lerp(morning.fog, dawn * 0.79)
      return nightUniform.value
    },
  }
}
