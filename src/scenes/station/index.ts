import { inValley } from '../../core/extent'
import * as T from 'three'
import { createAtmosphere } from '../../core/atmosphere'
import { ColliderSet } from '../../core/craft'
import { disposeScene } from '../../core/dispose'
import { poolPointLights } from '../../core/lightPool'
import { InteractionList } from '../../core/interact'
import { deskActions } from '../../core/desk'
import { eyeHeight, staged, silentAudioFrame, type Action, type SceneDescriptor, type SceneInstance } from '../../core/scene'
import { buildStationArchitecture, doorHinge, guestDesk, notebookPos, radioPos, stationSeats, stovePos } from './architecture'
import { buildMistedWindow } from './mist'
import { buildEdges } from '../edges'
import {
  floor,
  ground,
  inWaitingRoom,
  makeStationTerrain,
  onCrossing,
  onNorthDeck,
  onPlatform,
  onSteps,
  pathX,
  surface,
} from './terrain'
import { createNightTrain, createSnowfall } from './train'
import { buildSnowman, snowmanPos } from './snowman'
import { buildStarlight, starPos } from './starlight'
import { buildPost, letterbox } from './post'
import { buildSnowLog } from './snowLog'
import { buildRoast, brazierPoint } from './roast'
import { eastWalk, mailWalk } from '../walks'

export { pathX, floor, stovePos, radioPos, notebookPos, doorHinge }
export { snowmanPos } from './snowman'
export { starPos, starSeat } from './starlight'

const radioChannels = ['收音机已关闭', '山谷寒风与雪声', '深夜 Lo-Fi 和弦', '远方虫鸣记忆']
const guestNotes = [
  '22:40 末班车刚过。\n炉子里的炭还温着，\n下一位进屋的人记得烤烤手。',
  '站台积雪踩上去嘎吱作响，\n车窗里的橘色灯光擦过眼前，\n像一截慢镜头。',
  '等一趟不会停靠的列车，\n反而让人彻底静下来。',
  '天亮前雪大概会停，\n铁轨会重新亮成两条银线。',
]

const toast = (text: string): Action => ({ kind: 'toast', text })

export const createStationScene = staged(buildStationScene)

function* buildStationScene(scene: T.Scene): Generator<void, SceneInstance & {
  stoveLit: () => boolean
  radioChannel: () => number
}> {
  const colliders = new ColliderSet()
  const sky = createAtmosphere(scene, {
    times: ['深夜雪霁', '暮蓝微雪', '冬日雪晴'],
    defaultIndex: 0,
    nightWeights: [0.95, 0.45, 0],
    zenith: [0x101e3b, 0x2c4270, 0x3b86c4],
    horizon: [0x778aa4, 0x9b8bb0, 0xe8f3fb],
    cloudLight: [0x3d5575, 0xc9b4c9, 0xffffff],
    cloudShade: [0x1c2b44, 0x5c688a, 0xb8cde0],
    daylight: [0x90b6ea, 0xd4b6dc, 0xfff4e0],
    ambient: [0x6e8ec2, 0x9eb2d8, 0xdcf0ff],
    ground: [0x354a6b, 0x5f7192, 0xd2e4f5],
    fog: [0x4a6286, 0x9d93ad, 0xcde0f0],
    sunIntensity: [1.18, 1.58, 2.28],
    ambientIntensity: [1.22, 1.35, 1.85],
    fogDensity: [0.0152, 0.014, 0.011],
    shadowSpan: 34,
    directions: [
      new T.Vector3(-0.31, 0.81, -0.85),
      new T.Vector3(-0.78, 0.24, -0.58),
      new T.Vector3(-0.62, 0.78, 0.42),
    ],
    starBoost: 1.35,
    fullMoon: true,
    noiseSeed: 91,
  })

  yield
  const terrainRes = yield* makeStationTerrain(scene, colliders)
  yield
  const arch = yield* buildStationArchitecture(scene, colliders)
  yield
  const train = yield* createNightTrain.steps(scene)
  yield
  const snow = createSnowfall(scene)

  let stoveLit = true
  let channel = 0
  let doorAngle = 0
  let page = 0

  const stoveTarget = new T.Vector3(stovePos[0] + 0.15, stovePos[1] + 0.65, stovePos[2])
  const radioTarget = new T.Vector3(radioPos[0], radioPos[1] + 0.96, radioPos[2])
  const doorTarget = new T.Vector3(doorHinge[0], doorHinge[1] + 1.15, doorHinge[2] + 0.7)

  const inside = (eye: T.Vector3) => inWaitingRoom(eye.x, eye.z)
  const interactions = new InteractionList()
  for (const z of arch.canopyPosts) interactions.pillar(1.55, z, 2.85, 5.75, 0.085)
  yield
  const updateSnowman = buildSnowman(scene, colliders, interactions)
  const updateStarlight = buildStarlight(scene, sky, colliders, interactions)
  const updatePost = buildPost(scene, colliders, interactions)
  yield
  const updateRoast = buildRoast(scene, colliders, interactions)
  yield
  const updateLog = buildSnowLog(scene, colliders, interactions)
  const fogWindow = buildMistedWindow(scene, interactions)
  const edges = yield* buildEdges(scene, 'station', ground, interactions, (x, z, r) =>
    colliders.circle(x, z, r),
  )
  const lightPool = poolPointLights(scene, 6)

  interactions.add(
    {
      point: stoveTarget,
      range: 3.0,
      radius: 0.72,
      when: inside,
      label: () => (stoveLit ? '封上炭火暖炉' : '拨旺炭火暖炉'),
      use: () => {
        stoveLit = !stoveLit
        return toast(stoveLit ? '炭火暖炉重新燃起' : '炭火暖炉已封好')
      },
    },
    ...deskActions(guestDesk, inside, {
      label: '翻开候车室留言本',
      read: () => guestNotes[page++ % guestNotes.length],
    }),
    {
      point: radioTarget,
      range: 2.8,
      radius: 0.52,
      when: inside,
      label: () => (channel ? '切换值班室电台' : '打开值班室电台'),
      use: () => {
        channel = (channel + 1) % radioChannels.length
        return toast(radioChannels[channel])
      },
    },
    {
      point: doorTarget,
      range: 2.9,
      radius: 0.85,
      label: () => (doorAngle ? '关上候车室木门' : '推开候车室木门'),
      use: (eye) => {
        if (doorAngle && Math.abs(eye.x - doorHinge[0]) < 0.45 && Math.abs(eye.z - (doorHinge[2] + 0.7)) < 0.8) {
          return toast('离开门槛再关门吧')
        }
        doorAngle = doorAngle ? 0 : eye.x > doorHinge[0] ? -Math.PI * 0.5 : Math.PI * 0.5
        return toast(doorAngle ? '候车室木门已打开' : '候车室木门已关上')
      },
    },
  )

  for (const { position, yaw } of stationSeats) {
    interactions.add({
      point: new T.Vector3(position[0], position[1] + 0.72, position[2]),
      range: 2.95,
      radius: 0.82,
      when: (eye) => !inside(eye),
      label: () => '在月台长椅坐下',
      use: () => ({
        kind: 'sit',
        eye: new T.Vector3(position[0], position[1] + eyeHeight.seated, position[2]),
        yaw: position[0] > 0 ? yaw : position[2] > 0 ? -1.0 : -2.19,
        pitch: position[0] > 0 ? -0.215 : 0.04,
      }),
    })
  }

  const spawnX = -7.4
  const spawnZ = 24.4
  const spawnY = floor(spawnX, spawnZ)

  return {
    stoveLit: () => stoveLit,
    radioChannel: () => channel,
    ambient: 'snow',
    terrain: {
      spawn: { x: spawnX, y: spawnY, z: spawnZ, yaw: -0.4, pitch: 0.028 },
      ground,
      floor,
      surface,
      prepareStep: train.prepareStep,
      canWalk(x: number, z: number) {
        if (!inValley(x, z)) return false
        if (colliders.hits(x, z) || arch.collides(x, z, arch.door.rotation.y)) return false
        if (train.blocksPoint(x, z)) return false
        if (onPlatform(x, z) || onNorthDeck(x, z) || inWaitingRoom(x, z) || onSteps(x, z) || onCrossing(x, z)) {
          return true
        }
        const gx = ground(x + 0.5, z) - ground(x - 0.5, z)
        const gz = ground(x, z + 0.5) - ground(x, z - 0.5)
        return Math.hypot(gx, gz) < 1.1
      },
    },
    introCamera(camera: T.PerspectiveCamera, clock: number, reduced: boolean) {
      const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.58, 1.4)
      // Reframe the moon and platform together as the top and bottom are cropped.
      const crop = 1 - 1 / camera.zoom
      camera.position.set(1.1 - 1.2 * narrow, 5.4 + 0.7 * narrow - 4 * crop, 15.8 + 2.8 * narrow)
      camera.fov = 68 + 12 * narrow
      const yaw = 0.04 + 0.04 * narrow + (reduced ? 0 : 0.009 * Math.sin(clock * 0.16))
      const pitch = 0.184 - 0.092 * narrow + 0.48 * crop
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    },
    cycleWeather: () => sky.cycle(),
    setTimeFlow: sky.setTimeFlow,
    target: (eye, dir) => interactions.target(eye, dir),
    update(dt, clock, eye) {
      const night = sky.update(dt, clock, eye)
      updateSnowman(dt, night)
      updatePost(night)
      updateLog(dt)
      fogWindow(dt, night, stoveLit)
      edges(dt, clock, night, eye)
      const roastDistance = updateRoast(dt, clock, night, eye)
      updateStarlight(dt, clock, eye, night)
      arch.door.rotation.y += (doorAngle - arch.door.rotation.y) * (1 - Math.exp(-8 * dt))
      doorTarget.x = doorHinge[0] + 0.7 * Math.sin(arch.door.rotation.y)
      doorTarget.z = doorHinge[2] + 0.7 * Math.cos(arch.door.rotation.y)
      const trainState = train.update(clock, night, eye)
      terrainRes.update(clock)
      arch.update(dt, clock, night, stoveLit, trainState.warning, sky.hour)
      snow(clock, eye, night, trainState.centerZ)
      lightPool.update(eye)
      return {
        night,
        dynamicShadows: trainState.moving && trainState.proximity > 0,
        event: trainState.justArrived ? { kind: 'whistle' } : undefined,
        audio: {
          ...silentAudioFrame(night),
          fireDistance: Math.min(stoveLit ? eye.distanceTo(stoveTarget) : 999, roastDistance),
          fireLit: stoveLit || roastDistance < 12,
          radioDistance: eye.distanceTo(radioTarget),
          radioChannel: channel,
          trainProximity: trainState.proximity,
          trainSpeed: trainState.speed,
          windStrength: 0.45 + 0.35 * night,
        },
      }
    },
    dispose() {
      lightPool.dispose()
      delete scene.userData.tunnel
      disposeScene(scene, terrainRes.extras)
    },
  }
}

export const stationScene: SceneDescriptor = {
  id: 'station',
  name: '雪夜小站',
  english: 'Snowfall Station',
  subtitle: '雪道边堆个雪人，去北站台坐下看极光，点亮星灯',
  stops: [
    { name: '小雪堆', x: pathX(18), z: 19, lookAt: [snowmanPos[0], snowmanPos[1] + 0.84, snowmanPos[2]] },
    { name: '长椅旁', x: 0.4, z: 2.6, lookAt: [-1.35, 3.57, 2.6] },
    { name: '北站台', x: 0, z: -18.8, lookAt: starPos },
    { name: '林间邮筒', ...mailWalk.end, lookAt: letterbox },
    { name: '东坡暖亭', ...eastWalk.end, lookAt: brazierPoint },
  ],
  returnLabel: '回到雪道',
  themeColor: '#253956',
  background: 'linear-gradient(#13233d, #2c4364 55%, #1d2d44)',
  create: createStationScene,
}
