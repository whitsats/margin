import { flights } from '../../core/birds'
import { withinTerrain } from '../../core/extent'
import { buildBubbles } from './bubbles'
import { buildEdges } from '../edges'
import * as T from 'three'
import { createAtmosphere } from '../../core/atmosphere'
import { ColliderSet } from '../../core/craft'
import { disposeScene } from '../../core/dispose'
import { InteractionList } from '../../core/interact'
import { deskActions } from '../../core/desk'
import { eyeHeight, staged, silentAudioFrame, type Action, type SceneDescriptor, type SceneInstance } from '../../core/scene'
import { createCloudSeaAndPeaks } from './clouds'
import { buildPicnic, kiteTarget } from './picnic'
import { buildPinwheels, pinwheelPoint } from './pinwheels'
import { buildMarimba, marimbaPoint } from './marimba'
import { buildHighlandDandelions } from './dandelions'
import { buildSilverGrass } from './silverGrass'
import { pinwheelWalk, westRidgeWalk } from '../walks'
import { balloonFlight } from './balloons'
import {
  beaconSwitchPos,
  bellPos,
  buildHighlandStructures,
  cabinDoorHinge,
  highlandScopePos,
  highlandScopeYaw,
  highlandSeats,
  logbookPos,
  weatherDesk,
} from './structures'
import { floor, ground, inObservatory, makeHighlandTerrain, onOverlook, pathX, surface } from './terrain'

export { pathX, floor, bellPos, highlandScopePos, cabinDoorHinge, logbookPos, beaconSwitchPos }
export { kiteTarget, picnicTarget } from './picnic'

const weatherLogs = [
  '海拔 2480 米，微风二级。\n云海在脚下缓慢翻涌，\n远方的雪峰只露出银白色的尖顶。',
  '风车转得很慢，\n把一整个下午切成了均匀的影子。',
  '黄昏前云层染成淡橘色，\n站在观景台敲一下铜钟，\n回声会从山谷另一边飘回来。',
  '入夜后云面泛着月光，\n星星近得好像伸手就能碰到。',
]

export const createHighlandScene = staged(buildHighlandScene)

function* buildHighlandScene(scene: T.Scene): Generator<void, SceneInstance & {
  beaconLit: () => boolean
}> {
  const colliders = new ColliderSet()
  const sky = createAtmosphere(scene, {
    times: ['晴空云海', '霞光金顶', '星夜云潮'],
    defaultIndex: 0,
    nightWeights: [0, 0.45, 0.96],
    zenith: [0x478fc3, 0x4b427d, 0x0a1129],
    horizon: [0xe8f4ff, 0xffa76c, 0x3b4e73],
    cloudLight: [0xffffff, 0xffd09c, 0x4b638c],
    cloudShade: [0xb4d0e6, 0xb86f7c, 0x202d4d],
    daylight: [0xfff2d6, 0xff9e5e, 0x9bbcff],
    ambient: [0xdcf0ff, 0xffc8a6, 0x8ba8de],
    ground: [0xcbd5cc, 0xd49d7e, 0x425680],
    fog: [0xd2e8f5, 0xf2a988, 0x2a3b59],
    sunIntensity: [2.32, 2.55, 0.95],
    ambientIntensity: [1.88, 1.5, 0.9],
    fogDensity: [0.0078, 0.0095, 0.0108],
    shadowSpan: 36,
    directions: [
      new T.Vector3(-0.78, 0.88, 0.36),
      new T.Vector3(-0.88, 0.16, -0.45),
      new T.Vector3(-0.26, 0.58, -0.77),
    ],
    starBoost: 1.65,
    noiseSeed: 127,
  })

  yield
  const clouds = yield* createCloudSeaAndPeaks(scene, sky)
  yield
  const meadow = yield* makeHighlandTerrain(scene, colliders, clouds.bank)
  yield
  const arch = yield* buildHighlandStructures(scene, colliders)

  let beaconLit = true
  let doorAngle = 0
  let page = 0

  const bellTarget = new T.Vector3(bellPos[0], bellPos[1] + 1.55, bellPos[2])
  const scopeTarget = new T.Vector3(highlandScopePos[0], highlandScopePos[1] + 1.44, highlandScopePos[2])
  const doorTarget = new T.Vector3(cabinDoorHinge[0], cabinDoorHinge[1] + 1.15, cabinDoorHinge[2] + 0.69)
  const beaconTarget = new T.Vector3(beaconSwitchPos[0], beaconSwitchPos[1] + 1.2, beaconSwitchPos[2])

  const inside = (eye: T.Vector3) => inObservatory(eye.x, eye.z)
  const interactions = new InteractionList()
  yield
  const animatePicnic = yield* buildPicnic(scene, colliders, interactions)
  const driftBubbles = buildBubbles(scene, interactions, sky.sunDir, sky.horizon)
  const edges = yield* buildEdges(scene, 'highland', ground, interactions, (x, z, r) =>
    colliders.circle(x, z, r),
  )
  yield
  const spin = buildPinwheels(scene, colliders, interactions)
  yield
  const playMarimba = buildMarimba(scene, colliders, interactions)
  const updateDandelions = buildHighlandDandelions(scene, interactions)
  yield
  const swayGrass = buildSilverGrass(scene, colliders, interactions)
  yield
  const eagles = flights(scene, false)
  yield
  const balloons = yield* balloonFlight.steps(scene)
  const nearBalloon = balloons.near.position

  interactions.add(
    {
      point: bellTarget,
      range: 3.3,
      radius: 0.78,
      when: (eye) => !inside(eye),
      label: () => '敲响悬崖铜钟',
      use: (): Action => {
        arch.strikeBell()
        return { kind: 'toast', text: '铜钟悠鸣，回声掠过云海', sound: { kind: 'bell' } }
      },
    },
    {
      point: scopeTarget,
      range: 3.0,
      radius: 0.65,
      when: (eye) => !inside(eye),
      label: () => '用望远镜眺望群峰',
      use: () => {
        const eye = new T.Vector3(
          highlandScopePos[0],
          highlandScopePos[1] + 2.1,
          highlandScopePos[2],
        ).addScaledVector(new T.Vector3(-Math.sin(highlandScopeYaw), 0, -Math.cos(highlandScopeYaw)), 1.2)
        // Compose once with the moving balloon, then leave the view under player control.
        const delta = nearBalloon.clone().sub(eye)
        return {
          kind: 'telescope',
          yaw: Math.atan2(-delta.x, -delta.z),
          pitch: Math.atan2(delta.y - 3.6, Math.hypot(delta.x, delta.z)),
          eye,
        }
      },
    },
    {
      point: doorTarget,
      range: 2.9,
      radius: 0.85,
      label: () => (doorAngle ? '关上气象屋木门' : '推开气象屋木门'),
      use: (eye): Action => {
        if (
          doorAngle &&
          Math.abs(eye.x - cabinDoorHinge[0]) < 0.45 &&
          Math.abs(eye.z - (cabinDoorHinge[2] + 0.69)) < 0.8
        ) {
          return { kind: 'toast', text: '离开门槛再关门吧' }
        }
        doorAngle = doorAngle ? 0 : eye.x < cabinDoorHinge[0] ? Math.PI * 0.5 : -Math.PI * 0.5
        return { kind: 'toast', text: doorAngle ? '气象屋木门已打开' : '气象屋木门已关上' }
      },
    },
    ...deskActions(weatherDesk, inside, {
      label: '翻阅气象观测日志',
      read: () => weatherLogs[page++ % weatherLogs.length],
    }),
    {
      point: beaconTarget,
      range: 2.8,
      radius: 0.55,
      when: inside,
      label: () => (beaconLit ? '关闭气象屋暖灯' : '点亮气象屋暖灯'),
      use: (): Action => {
        beaconLit = !beaconLit
        return { kind: 'toast', text: beaconLit ? '气象屋暖灯已点亮' : '气象屋暖灯已关闭' }
      },
    },
  )

  for (const { position, yaw } of highlandSeats) {
    interactions.add({
      point: new T.Vector3(position[0], position[1] + 0.72, position[2]),
      range: 3.0,
      radius: 0.85,
      when: (eye) => !inside(eye),
      label: () => (position[2] > 0 ? '坐下看风车' : '坐下看云海'),
      use: () => ({
        kind: 'sit',
        eye: new T.Vector3(position[0], position[1] + eyeHeight.seated, position[2]),
        yaw,
        pitch: position[2] > 0 ? 0.53 : -0.035,
      }),
    })
  }

  const spawnX = pathX(28.5)
  const spawnZ = 28.5
  const spawnY = floor(spawnX, spawnZ)

  return {
    beaconLit: () => beaconLit,
    ambient: 'highland',
    scopeViews: [
      { name: '吊篮里的旅人', point: balloons.near.point, span: 3.1, closeup: balloons.near.closeup },
      { name: '山谷里的鸢', point: eagles.lead, span: 3.68 },
      { name: '雪线与山脊', point: new T.Vector3(0, 59, -223), span: 63 },
      { name: '远处的蓝气球', point: balloons.far.point, span: 2.76, closeup: balloons.far.closeup },
      { name: '云海全景', point: new T.Vector3(-42, 49, -156), span: 81 },
    ],
    terrain: {
      spawn: { x: spawnX, y: spawnY, z: spawnZ, yaw: 0.04, pitch: 0.21 },
      ground,
      floor,
      surface,
      canWalk(x: number, z: number) {
        if (!withinTerrain(x, z)) return false
        if (colliders.hits(x, z) || arch.collides(x, z, arch.door.rotation.y)) return false
        if (onOverlook(x, z) || inObservatory(x, z)) return true
        if (ground(x, z) < 16.5) return false
        const gx = ground(x + 0.5, z) - ground(x - 0.5, z)
        const gz = ground(x, z + 0.5) - ground(x, z - 0.5)
        return Math.hypot(gx, gz) < 1.1
      },
    },
    introCamera(camera: T.PerspectiveCamera, clock: number, reduced: boolean) {
      const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.58, 1.4)
      camera.position.set(-2 + 1.5 * narrow, 39.8 + 1.4 * narrow, 25.5 + 2.8 * narrow)
      camera.fov = 62 + 16 * narrow
      const yaw = 0.03 - 0.04 * narrow + (reduced ? 0 : 0.008 * Math.sin(clock * 0.16))
      const pitch = -0.112 + 0.03 * narrow
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      // Keep the entire sweep of the near rotor in the landscape cover.
      camera.translateZ(22 * (camera.zoom - 1))
    },
    cycleWeather: () => sky.cycle(),
    setTimeFlow: sky.setTimeFlow,
    target: (eye, dir) => interactions.target(eye, dir),
    update(dt, clock, eye) {
      const night = sky.update(dt, clock, eye)
      arch.door.rotation.y += (doorAngle - arch.door.rotation.y) * (1 - Math.exp(-8 * dt))
      doorTarget.x = cabinDoorHinge[0] + 0.69 * Math.sin(arch.door.rotation.y)
      doorTarget.z = cabinDoorHinge[2] + 0.69 * Math.cos(arch.door.rotation.y)
      meadow.update(clock, eye)
      clouds.update()
      animatePicnic(dt, clock)
      driftBubbles(dt, clock)
      edges(dt, clock, night, eye)
      spin(dt, clock)
      playMarimba(dt, clock, eye)
      updateDandelions(dt, clock, eye)
      swayGrass(dt, clock, eye)
      balloons.update(clock, night)
      eagles.update(clock)
      arch.update(dt, clock, night, beaconLit)
      const nearMills =
        (eye.x + 11.5) ** 2 + (eye.z - 4) ** 2 < 2304 ||
        (eye.x - 17.5) ** 2 + (eye.z + 14) ** 2 < 2304 ||
        (eye.x + 34) ** 2 + (eye.z + 14) ** 2 < 2304
      return {
        night,
        dynamicShadows: nearMills,
        audio: {
          ...silentAudioFrame(night),
          windStrength: 0.65 + 0.25 * Math.sin(clock * 0.2),
        },
      }
    },
    dispose() {
      disposeScene(scene, meadow.extras)
    },
  }
}

export const highlandScene: SceneDescriptor = {
  id: 'highland',
  name: '云海风车',
  english: 'Cloudsea Ridge',
  subtitle: '沿着草坡走向云海，在野餐毯旁放一只纸鸢',
  stops: [
    {
      name: '气象屋',
      x: 2.7,
      z: -3.5,
      lookAt: [cabinDoorHinge[0], cabinDoorHinge[1] + 1.15, cabinDoorHinge[2] + 0.69],
    },
    { name: '野餐毯', x: 0, z: -17.5, lookAt: kiteTarget },
    {
      name: '望远镜',
      x: 1.2,
      z: -27.4,
      lookAt: [highlandScopePos[0], highlandScopePos[1] + 1.44, highlandScopePos[2]],
    },
    { name: '纸风车坡', ...pinwheelWalk.end, lookAt: pinwheelPoint },
    { name: '山风木琴', ...westRidgeWalk.end, lookAt: marimbaPoint },
  ],
  returnLabel: '回到坡口',
  themeColor: '#5694bf',
  background: 'linear-gradient(#2d7ec2, #c7e0ef 54%, #6a9e68)',
  create: createHighlandScene,
}
