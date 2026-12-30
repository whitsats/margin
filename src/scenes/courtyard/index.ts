import { inValley } from '../../core/extent'
import * as T from 'three'
import { createAtmosphere } from '../../core/atmosphere'
import { ColliderSet } from '../../core/craft'
import { disposeScene } from '../../core/dispose'
import { poolPointLights } from '../../core/lightPool'
import { InteractionList } from '../../core/interact'
import { eyeHeight, staged, silentAudioFrame, type Action, type SceneDescriptor, type SceneInstance } from '../../core/scene'
import { feedTrayPos, feedingSpot } from './feeding'
import { windNotesPos } from './windNotes'
import {
  buildCourtyardArchitecture,
  courtyardSeats,
  lanternSwitchPos,
  teaTablePos,
  windChimePos,
} from './pavilion'
import { createPondAndLeaves } from './pond'
import { buildMill, wheelPoint } from './wheel'
import { buildSwing, swingPoint } from './swing'
import { buildCourtyardPuddle } from './puddle'
import { buildLeafHollows } from './hollows'
import { buildSweeping } from './sweep'
import { buildEdges } from '../edges'
import { bambooWalk, westWalk } from '../walks'
import {
  floor,
  ground,
  inPond,
  makeCourtyardTerrain,
  onBridge,
  onPavilion,
  onPavilionSteps,
  pathX,
  surface,
  waterY,
} from './terrain'

export { pathX, floor, lanternSwitchPos, windChimePos, teaTablePos, feedTrayPos, windNotesPos }

const autumnNotes = [
  '红叶落进水里之前，\n会先在水面上停一秒。',
  '石灯笼点亮的时候，\n山里的风一下子就软了下来。',
  '檐下风铃响过三声，\n茶刚凉到正好入口的温度。',
  '不必赶路，\n这一池锦鲤已经游了整个秋天。',
]

export const createCourtyardScene = staged(buildCourtyardScene)

function* buildCourtyardScene(scene: T.Scene): Generator<void, SceneInstance & {
  lanternsLit: () => boolean
}> {
  const colliders = new ColliderSet()
  const sky = createAtmosphere(scene, {
    times: ['朗秋午后', '晚霞染枫', '静夜庭灯'],
    defaultIndex: 0,
    nightWeights: [0, 0.48, 0.96],
    zenith: [0x699fbb, 0x5d4474, 0x0f172e],
    horizon: [0xf7e7c8, 0xf29568, 0x3a4d66],
    cloudLight: [0xfff6e0, 0xffbe86, 0x425673],
    cloudShade: [0xbcc7cf, 0xa86464, 0x222f46],
    daylight: [0xffe7bd, 0xff9d5c, 0x8fb4f0],
    ambient: [0xd6e9ff, 0xf7c3a3, 0x7a92c4],
    ground: [0xefbd95, 0xc28f6e, 0x435275],
    fog: [0xe6dbc9, 0xdaa38d, 0x394961],
    sunIntensity: [2.61, 2.55, 0.85],
    ambientIntensity: [1.82, 1.45, 0.84],
    fogDensity: [0.0148, 0.0165, 0.019],
    shadowSpan: 32,
    directions: [
      new T.Vector3(-0.76, 0.82, 0.44),
      new T.Vector3(-0.88, 0.22, -0.42),
      new T.Vector3(-0.24, 0.62, -0.78),
    ],
    noiseSeed: 109,
  })

  yield
  const flora = yield* makeCourtyardTerrain(scene, colliders)
  yield
  const pond = yield* createPondAndLeaves(scene, sky, flora.stones)
  yield
  const arch = yield* buildCourtyardArchitecture(scene, colliders)

  let lanternsLit = true
  let page = 0

  const chimeTarget = new T.Vector3(windChimePos[0], windChimePos[1] - 0.1, windChimePos[2])
  const teaTarget = new T.Vector3(teaTablePos[0] + 0.36, teaTablePos[1] + 0.55, teaTablePos[2] + 0.05)
  const pondCenter = new T.Vector3(0, 3.6, -2.5)

  const interactions = new InteractionList()
  yield
  const updateMill = buildMill(scene, colliders, interactions)
  yield
  const updateSwing = buildSwing(scene, colliders, interactions)
  const updatePuddle = buildCourtyardPuddle(scene, colliders, interactions)
  yield
  const liftLeaves = buildLeafHollows(scene, colliders, interactions)
  const sweep = buildSweeping(scene, interactions)
  const edges = yield* buildEdges(scene, 'courtyard', ground, interactions, (x, z, r) =>
    colliders.circle(x, z, r),
  )
  const lightPool = poolPointLights(scene, 5)
  for (const [x, z] of arch.pillars) interactions.pillar(x, z, 4.28, 7.58, 0.155)
  for (const [x, z] of arch.lanternPositions) {
    interactions.add({
      point: new T.Vector3(x, ground(x, z) + 1.52, z),
      range: 3.4,
      radius: 0.78,
      label: () => (lanternsLit ? '熄灭庭院石灯笼' : '点亮庭院石灯笼'),
      use: (): Action => {
        lanternsLit = !lanternsLit
        return { kind: 'toast', text: lanternsLit ? '庭院石灯笼已亮起' : '庭院石灯笼已熄灭' }
      },
    })
  }
  // Feed by either looking at the lacquer tray or watching the koi below it.
  const feedTarget = new T.Vector3(...feedTrayPos)
  for (const point of [feedTarget, new T.Vector3(feedingSpot.x, waterY, feedingSpot.y)]) {
    interactions.add({
      point,
      range: 5.4,
      radius: 0.77,
      when: (eye) => onBridge(eye.x, eye.z) && eye.distanceToSquared(feedTarget) < 10 && pond.ready(),
      label: () => '往池里撒鱼食',
      use: () => {
        pond.scatter()
        return { kind: 'toast', stamp: 'koi', text: '撒下一把鱼食', sound: { kind: 'rustle' } }
      },
    })
  }
  interactions.add(
    {
      point: new T.Vector3(...windNotesPos),
      range: 3.6,
      radius: 0.96,
      label: () => '读一张风里的短笺',
      use: () => ({ kind: 'note', text: arch.readWindNote() }),
    },
    {
      point: chimeTarget,
      range: 3.6,
      radius: 0.75,
      label: () => '轻触檐下风铃',
      use: (): Action => {
        arch.ringChime()
        return { kind: 'toast', text: '风铃清响，红叶微动', sound: { kind: 'chime' } }
      },
    },
    {
      point: teaTarget,
      range: 3.0,
      radius: 0.65,
      label: () => '读一读茶案诗笺',
      use: (): Action => ({ kind: 'note', text: autumnNotes[page++ % autumnNotes.length] }),
    },
  )

  for (const { position, yaw, label, height = eyeHeight.seated } of courtyardSeats) {
    interactions.add({
      point: new T.Vector3(position[0], position[1] + 0.5, position[2]),
      range: 3.1,
      radius: 0.85,
      label: () => label,
      use: () => ({
        kind: 'sit',
        eye: new T.Vector3(position[0], position[1] + height, position[2]),
        yaw,
        pitch: position[2] < -40 ? -0.135 : -0.08,
      }),
    })
  }

  const spawnX = 0
  const spawnZ = 25.4
  const spawnY = floor(spawnX, spawnZ)

  return {
    lanternsLit: () => lanternsLit,
    ambient: 'courtyard',
    terrain: {
      spawn: { x: spawnX, y: spawnY, z: spawnZ, yaw: 0, pitch: 0.04 },
      ground,
      floor,
      surface,
      canWalk(x: number, z: number) {
        if (!inValley(x, z)) return false
        if (colliders.hits(x, z)) return false
        if (onBridge(x, z) || onPavilion(x, z) || onPavilionSteps(x, z)) return true
        if (inPond(x, z)) return false
        const gx = ground(x + 0.5, z) - ground(x - 0.5, z)
        const gz = ground(x, z + 0.5) - ground(x, z - 0.5)
        return Math.hypot(gx, gz) < 1.1
      },
    },
    introCamera(camera: T.PerspectiveCamera, clock: number, reduced: boolean) {
      const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.58, 1.4)
      camera.position.set(5.4 + 1.4 * narrow, 6.9 + 0.7 * narrow, 6.8 + 1.8 * narrow)
      camera.fov = 62 + 16 * narrow
      const yaw = 0.27 - 0.03 * narrow + (reduced ? 0 : 0.008 * Math.sin(clock * 0.16))
      const pitch = -0.05 + 0.03 * narrow - 0.14 * (1 - 1 / camera.zoom)
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    },
    cycleWeather: () => sky.cycle(),
    setTimeFlow: sky.setTimeFlow,
    target: (eye, dir) => interactions.target(eye, dir),
    update(dt, clock, eye) {
      const night = sky.update(dt, clock, eye)
      flora.update(clock, eye)
      const splash = pond.update(dt, clock, eye)
      const millDistance = updateMill(dt, clock, eye)
      const swingState = updateSwing(dt, clock, night, lanternsLit, eye)
      updatePuddle(dt, clock)
      liftLeaves(dt)
      sweep(dt)
      edges(dt, clock, night, eye)
      arch.update(dt, clock, night, lanternsLit)
      lightPool.update(eye)
      return {
        night,
        dynamicShadows: millDistance < 28,
        event: splash ? { kind: 'water' } : swingState.clack ? { kind: 'clack' } : undefined,
        audio: {
          ...silentAudioFrame(night),
          waterDistance: Math.min(millDistance, swingState.waterDistance, Math.max(0, eye.distanceTo(pondCenter) - 5.5)),
          chimeDistance: eye.distanceTo(chimeTarget),
          windStrength: 0.35,
        },
      }
    },
    dispose() {
      lightPool.dispose()
      disposeScene(scene, flora.extras)
    },
  }
}

export const courtyardScene: SceneDescriptor = {
  id: 'courtyard',
  name: '秋林庭院',
  english: 'Maple Courtyard',
  subtitle: '在朱桥上喂锦鲤，去茶亭听风铃，沿红叶石阶读一封风笺',
  stops: [
    { name: '锦鲤池', x: 0.5, z: -0.58, lookAt: [feedingSpot.x, waterY, feedingSpot.y] },
    { name: '听风亭', x: 2.2, z: -9.8, lookAt: windChimePos },
    { name: '风笺架', x: -10.6, z: -32.4, lookAt: windNotesPos },
    { name: '竹水车', ...bambooWalk.end, lookAt: wheelPoint },
    { name: '枫下秋千', ...westWalk.end, lookAt: swingPoint },
  ],
  returnLabel: '回到山门',
  themeColor: '#9c5a44',
  background: 'linear-gradient(#5386a6, #d9b08e 55%, #8a5640)',
  create: createCourtyardScene,
}
