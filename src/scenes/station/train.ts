import { staged } from '../../core/scene'
import { ContactShadows } from '../../core/shade'
import * as T from 'three'
import { haloDots } from '../../core/halo'
import { Model } from '../../core/model'
import { Coach, Glazing, shell, passengerWall, pitch, frontZ } from './coach'
import { cab, gangway, plates } from './cab'
import { saloon, warmPanels } from './saloon'
import { bogies, collector, darkDepth, portalZ, railAxis, railTop } from './runningGear'
import { random } from '../../core/shapes'

export interface NightTrainState {
  proximity: number
  centerZ: number
  speed: number
  warning: number
  justArrived: boolean
  moving: boolean
}

// Each end can be in a different light. Fade at the actual world position of
// the fragment, including the instanced wheels and the illuminated windows.
function tunnelShade(mat: T.Material) {
  const compile = mat.onBeforeCompile
  const key = mat.customProgramCacheKey()
  mat.customProgramCacheKey = () => key + '-tunnel'
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    const varying = 'varying float railZ;\n'
    shader.vertexShader =
      varying +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
       railZ = dot(viewMatrix[2].xyz, mvPosition.xyz) + cameraPosition.z;`,
      )
    shader.fragmentShader =
      varying +
      shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
       float depthInBore = abs(railZ) - ${portalZ.toFixed(1)};
       gl_FragColor.rgb *= 1. - .65 * smoothstep(0., 10., depthInBore);
       gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.002,.003,.006), smoothstep(8., ${darkDepth.toFixed(1)}, depthInBore));`,
      )
  }
}

export const createNightTrain = staged(assembleTrain)

function* assembleTrain(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'snow-train'
  const body = new Coach(),
    glass = new Glazing(),
    inside = new Coach(),
    lights = new Model(true)
  const wheels = bogies(group, body)
  // The carriages move over a level bed. Keep the broad undercarriage
  // shadow on the snow, below the rails, sleepers and crossing planks.
  const bed = 2 - railTop
  const shade = new ContactShadows()
  for (let i = -1; i <= 1; i++) {
    yield
    const cz = i * pitch
    shade.add([0, bed, cz], 1.76, 7.9, 0.49)
    for (const sign of [-1, 1]) shade.add([0, bed, cz + sign * 3.954], 1.44, 1.56, 0.57)
    shell(body, cz)
    passengerWall(body, glass, cz, i + 1)
    yield
    saloon(inside, lights, cz, i + 1)
    if (i < 1) gangway(body, cz + pitch / 2)
    for (const s of [-1, 1]) body.box(0xe4af5b, [s * 1.389, 1.283, cz], [0.033, 0.23, 0.836])
  }
  yield
  for (const end of [-1, 1]) cab(body, glass, inside, lights, end)
  shade.mount(group, 'train-shadows')
  collector(body)
  plates(group)
  yield
  body.build(group).name = 'carriage-shell'
  const warmth = warmPanels(inside, group)
  const nightGlass = glass.install(group)
  const lit = lights.build(group, false, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
  lit.name = 'carriage-lamps'
  const surfaces = new Set<T.Material>()
  const cloned = new Map<T.Material, T.Material>()
  group.traverse((obj) => {
    if (obj instanceof T.Mesh && !obj.material.isShaderMaterial) {
      let mat = obj.material as T.Material
      if (mat.userData?.shared) {
        let copy = cloned.get(mat)
        if (!copy) {
          copy = mat.clone()
          copy.userData = { ...copy.userData, shared: false }
          cloned.set(mat, copy)
        }
        obj.material = mat = copy
      }
      surfaces.add(mat)
    }
  })
  surfaces.forEach(tunnelShade)
  const headHalos = haloDots([-0.804, 1.252, frontZ + 0.207, 0.804, 1.252, frontZ + 0.207], 2.25, 0xffe4a0)
  const tailHalos = haloDots([-0.804, 1.252, -frontZ - 0.21, 0.804, 1.252, -frontZ - 0.21], 1.48, 0xff4d32)
  const cabinGlow = new T.PointLight(0xffb85c, 9.5, 22, 1.3)
  cabinGlow.position.set(-2.4, 2.3, 0)
  const headBeam = new T.PointLight(0xfff0c2, 11.5, 28, 1.35)
  headBeam.position.set(0, 2.2, frontZ + 4.5)
  group.add(headHalos, tailHalos, cabinGlow, headBeam)

  group.position.set(railAxis, railTop, -20)
  scene.add(group)

  const period = 38
  let lastPhase = -1
  const halfTrainLen = frontZ + 0.55
  const approachDistance = 132,
    departureDistance = 148
  const run = period * 0.34
  const departure = period * 0.54
  const track = group.position.x
  const clearance = 1.72
  let elapsed = -1

  // One timetable drives both the render and the collision test before movement.
  function sync(time: number) {
    elapsed = (time + 8.5) % period
    group.position.z =
      elapsed < run
        ? -3 - approachDistance * (1 - elapsed / run) ** 3
        : elapsed < departure
          ? -3
          : elapsed < departure + run
            ? -3 + departureDistance * ((elapsed - departure) / run) ** 3
            : 160
  }

  function halfWidth(z: number) {
    if (elapsed < 0 || z < group.position.z - halfTrainLen) return 0
    const noseAt = z - halfTrainLen
    if (noseAt <= group.position.z) return clearance
    // Invert the two cubic easing curves. A stopped train must leave the
    // crossing in front of it open right up until its actual departure.
    const arrival =
      noseAt <= -3
        ? run * (1 - Math.cbrt((-3 - noseAt) / approachDistance))
        : departure + run * Math.cbrt((noseAt + 3) / departureDistance)
    return clearance * T.MathUtils.smoothstep(elapsed - arrival, -1.55, -0.1)
  }

  return {
    prepareStep(feet: T.Vector3, time: number) {
      sync(time)
      const width = halfWidth(feet.z)
      if (Math.abs(feet.x - track) < width) {
        feet.x = track + (feet.x < track ? -1 : 1) * (width + 0.002)
      }
    },
    blocksPoint(x: number, z: number) {
      return Math.abs(x - track) < halfWidth(z)
    },
    update(time: number, night: number, eye: T.Vector3): NightTrainState {
      sync(time)
      const z = group.position.z
      const visible = Math.abs(z) - halfTrainLen < portalZ + darkDepth
      // Keep the light count stable when the train leaves the visible line.
      for (const child of group.children) if (!(child instanceof T.Light)) child.visible = visible
      const lightAt = (p: number) => 1 - T.MathUtils.smoothstep(Math.abs(p) - portalZ, 0, darkDepth)
      const phase = elapsed / period
      const moving = elapsed < run || (elapsed > departure && elapsed < departure + run)
      wheels(z + 3)
      warmth.value = nightGlass.value = night
      const listenerDistance = Math.hypot(eye.x - track, Math.max(0, Math.abs(eye.z - z) - halfTrainLen))
      const speed =
        elapsed < run
          ? ((3 * approachDistance) / run) * (1 - elapsed / run) ** 2
          : moving
            ? ((3 * departureDistance) / run) * ((elapsed - departure) / run) ** 2
            : 0
      const proximity =
        (0.06 + 0.94 * T.MathUtils.smoothstep(speed, 0, 6)) *
        (1 - T.MathUtils.smoothstep(listenerDistance, 5, 50)) *
        lightAt(Math.max(0, Math.abs(z) - halfTrainLen))
      const warning = Math.abs(z + 3) < 58 ? 1 : 0

      const justArrived = lastPhase >= 0 && lastPhase < 0.14 && phase >= 0.14
      lastPhase = phase

      const glowScale = 0.45 + 0.85 * night
      cabinGlow.intensity = 9.5 * glowScale * lightAt(z)
      headBeam.intensity = 11.0 * glowScale * lightAt(z + frontZ)
      headHalos.material.opacity = (0.45 + 0.5 * night) * lightAt(z + frontZ)
      tailHalos.material.opacity = (0.5 + 0.45 * night) * lightAt(z - frontZ)
      return { proximity, centerZ: z, speed, warning, justArrived, moving }
    },
  }
}

export function createSnowfall(scene: T.Scene) {
  const count = 1080
  const spanX = 48
  const spanY = 24
  const spanZ = 48
  const rnd = random(707)
  const base = new Float32Array(count * 3)
  const speeds = new Float32Array(count)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    base[i * 3] = rnd() * spanX
    base[i * 3 + 1] = rnd() * spanY
    base[i * 3 + 2] = rnd() * spanZ
    speeds[i] = 0.59 + rnd() * 0.8
    phases[i] = rnd() * Math.PI * 2
  }
  const snow = haloDots(new Array(count * 3).fill(0), 0.115, 0xf2f8ff, true)
  snow.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <logdepthbuf_vertex>',
      'gl_PointSize=clamp(gl_PointSize,1.65,9.);\n#include <logdepthbuf_vertex>',
    )
  }
  snow.frustumCulled = false
  snow.material.opacity = 0.78
  scene.add(snow)
  const attr = snow.geometry.getAttribute('position') as T.BufferAttribute
  const mod = (a: number, b: number) => ((a % b) + b) % b

  return (time: number, eye: T.Vector3, night: number, trainZ: number) => {
    snow.material.opacity = 0.56 + 0.26 * night
    for (let i = 0; i < count; i++) {
      const bx = base[i * 3] + Math.sin(time * 0.55 + phases[i]) * 1.06 + time * 0.24
      const by = base[i * 3 + 1] - time * speeds[i]
      const bz = base[i * 3 + 2] + Math.cos(time * 0.5 + phases[i]) * 1.1
      const x = eye.x + mod(bx - eye.x, spanX) - spanX * 0.5
      const y = eye.y - 3 + mod(by - (eye.y - 3), spanY)
      const z = eye.z + mod(bz - eye.z, spanZ) - spanZ * 0.5
      // Keep snow outside the waiting room and out from under the platform canopy.
      const sheltered =
        y < 6.1 && ((x > -7.6 && x < -2.35 && z > -6.7 && z < -0.3) || (x >= -2.35 && x < 1.98 && z > -9 && z < 3))
      // Glass reveals the saloon. Mask falling snow inside each moving coach.
      const localZ = Math.abs(z - trainZ)
      const inCoach =
        y > railTop + 0.75 &&
        y < railTop + 3.22 &&
        Math.abs(x - 4.6) < 1.375 &&
        (localZ < 6.23 || Math.abs(localZ - pitch) < 6.23)
      const inBore = Math.abs(z) > portalZ && Math.abs(x - railAxis) < 2.2 && y < 7.6
      attr.setXYZ(i, x, sheltered || inCoach || inBore ? -10 : y, z)
    }
    attr.needsUpdate = true
  }
}
