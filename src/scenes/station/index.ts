import * as T from 'three'
import { createAtmosphere } from '../../core/atmosphere'
import { ColliderSet } from '../../core/craft'
import { disposeScene } from '../../core/dispose'
import { InteractionList } from '../../core/interact'
import { silentAudioFrame, type Action, type SceneDescriptor, type SceneInstance } from '../../core/scene'
import {
  buildStationArchitecture,
  doorHinge,
  notebookPos,
  radioPos,
  stationSeats,
  stovePos,
} from './architecture'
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

export { pathX, floor, stovePos, radioPos, notebookPos, doorHinge }

const radioChannels = ['收音机已关闭', '山谷寒风与雪声', '深夜 Lo-Fi 和弦', '远方虫鸣记忆']
const guestNotes = [
  '22:40 末班车刚过。\n炉子里的炭还温着，\n下一位进屋的人记得烤烤手。',
  '站台积雪踩上去嘎吱作响，\n车窗里的橘色灯光擦过眼前，\n像一截慢镜头。',
  '等一趟不会停靠的列车，\n反而让人彻底静下来。',
  '天亮前雪大概会停，\n铁轨会重新亮成两条银线。',
]

const toast = (text: string): Action => ({ kind: 'toast', text })

export function createStationScene(scene: T.Scene): SceneInstance & {
  stoveLit: () => boolean
  radioChannel: () => number
} {
  const colliders = new ColliderSet()
  const sky = createAtmosphere(scene, {
    times: ['深夜雪霁', '暮蓝微雪', '冬日雪晴'],
    defaultIndex: 0,
    nightWeights: [0.95, 0.45, 0],
    zenith: [0x0c1730, 0x2c4270, 0x3b86c4],
    horizon: [0x2a4060, 0x9b8bb0, 0xe8f3fb],
    cloudLight: [0x3d5575, 0xc9b4c9, 0xffffff],
    cloudShade: [0x1c2b44, 0x5c688a, 0xb8cde0],
    daylight: [0x90b6ea, 0xd4b6dc, 0xfff4e0],
    ambient: [0x6e8ec2, 0x9eb2d8, 0xdcf0ff],
    ground: [0x354a6b, 0x5f7192, 0xd2e4f5],
    fog: [0x1d2e47, 0x6f7c9c, 0xcde0f0],
    sunIntensity: [1.05, 1.55, 2.25],
    ambientIntensity: [0.98, 1.32, 1.85],
    fogDensity: [0.014, 0.0115, 0.0078],
    directions: [
      new T.Vector3(-0.35, 0.56, -0.75),
      new T.Vector3(-0.78, 0.24, -0.58),
      new T.Vector3(-0.62, 0.78, 0.42),
    ],
    starBoost: 1.35,
    noiseSeed: 91,
  })

  const terrainRes = makeStationTerrain(scene, colliders)
  const arch = buildStationArchitecture(scene, colliders)
  const train = createNightTrain(scene)
  const snow = createSnowfall(scene)

  let stoveLit = true
  let channel = 0
  let doorAngle = 0
  let page = 0

  const stoveTarget = new T.Vector3(stovePos[0] + 0.15, stovePos[1] + 0.65, stovePos[2])
  const radioTarget = new T.Vector3(radioPos[0], radioPos[1] + 0.96, radioPos[2])
  const noteTarget = new T.Vector3(notebookPos[0], notebookPos[1] + 0.9, notebookPos[2])
  const doorTarget = new T.Vector3(doorHinge[0], doorHinge[1] + 1.15, doorHinge[2] + 0.7)

  const inside = (eye: T.Vector3) => inWaitingRoom(eye.x, eye.z)
  const interactions = new InteractionList()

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
    {
      point: noteTarget,
      range: 2.6,
      radius: 0.52,
      when: inside,
      label: () => '翻开候车室留言本',
      use: () => ({ kind: 'note', text: guestNotes[page++ % guestNotes.length] }),
    },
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
        eye: new T.Vector3(position[0], position[1] + 1.24, position[2]),
        yaw,
        pitch: -0.04,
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
      spawn: { x: spawnX, y: spawnY, z: spawnZ, yaw: -0.32, pitch: 0.04 },
      ground,
      floor,
      surface,
      canWalk(x: number, z: number) {
        // Zero arbitrary bounding boxes: only physical fences, walls, moving train hull, and real steep slopes!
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
      camera.position.set(1.1 - 1.2 * narrow, 5.4 + 0.7 * narrow, 15.8 + 2.8 * narrow)
      camera.fov = 60 + 16 * narrow
      const yaw = 0.04 + 0.04 * narrow + (reduced ? 0 : 0.009 * Math.sin(clock * 0.16))
      const pitch = -0.05 + 0.03 * narrow
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
    },
    cycleWeather: () => sky.cycle(),
    target: (eye, dir) => interactions.target(eye, dir),
    update(dt, clock, eye) {
      const night = sky.update(dt, clock, eye)
      arch.door.rotation.y += (doorAngle - arch.door.rotation.y) * (1 - Math.exp(-8 * dt))
      doorTarget.x = doorHinge[0] + 0.7 * Math.sin(arch.door.rotation.y)
      doorTarget.z = doorHinge[2] + 0.7 * Math.cos(arch.door.rotation.y)
      const trainState = train.update(clock, night)
      arch.update(dt, clock, night, stoveLit, trainState.warning)
      snow(clock, eye, night)
      return {
        night,
        event: trainState.justArrived ? { kind: 'whistle' } : undefined,
        audio: {
          ...silentAudioFrame(night),
          fireDistance: eye.distanceTo(stoveTarget),
          fireLit: stoveLit,
          radioDistance: eye.distanceTo(radioTarget),
          radioChannel: channel,
          trainProximity: trainState.proximity,
          windStrength: 0.45 + 0.35 * night,
        },
      }
    },
    dispose() {
      disposeScene(scene, terrainRes.extras)
    },
  }
}

export const stationScene: SceneDescriptor = {
  id: 'station',
  name: '雪夜小站',
  english: 'Snowfall Station',
  subtitle: '在山谷无人木月台听雪，等一趟暖光电车缓缓驶过',
  returnLabel: '回到雪道',
  themeColor: '#253956',
  background: 'linear-gradient(#13233d, #2c4364 55%, #1d2d44)',
  create: createStationScene,
}
