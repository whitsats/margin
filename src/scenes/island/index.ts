import { withinTerrain } from '../../core/extent'
import { buildEdges } from '../edges'
import * as T from 'three'
import { disposeScene } from '../../core/dispose'
import { staged, silentAudioFrame, type SceneDescriptor, type SceneInstance } from '../../core/scene'
import { seascape } from './coast'
import { seaSpring } from './cascade'
import { Facilities } from './facilities'
import { makeLandmarks, type Obstacle } from './landmarks'
import { addSeaTrip } from './launch'
import { makeSeaArch } from './reef'
import { stoneMaterial } from '../../core/outcrop'
import { deck, floor, ground, makeTerrain, surface } from './terrain'
import { plant } from './vegetation'
import { islandAtmosphere } from './weather'
import { buildEasel, canvasPoint } from './easel'
import { buildHammock, hammockPoint } from './hammock'
import { buildIslandDriftBottle } from './bottle'
import { buildShellHollow } from './shells'
import { buildSkipping } from './skipping'
import { easelWalk, hammockWalk } from '../walks'

export { Facilities } from './facilities'
export { floor, pathX } from './terrain'

export const createIslandScene = staged(buildIslandScene)

function* buildIslandScene(scene: T.Scene): Generator<void, SceneInstance & {
  worldBlocked(x: number, z: number): boolean
  items: Facilities
}> {
  const obstacles: Obstacle[] = []
  const sky = islandAtmosphere(scene)
  yield
  const stone = stoneMaterial()
  yield
  const land = yield* makeTerrain(scene, stone.map!)
  yield
  const landmarks = yield* makeLandmarks(scene, obstacles)
  yield
  const cascade = seaSpring(scene, stone)
  makeSeaArch(scene, stone)
  yield
  const plants = yield* plant(scene, obstacles, land, stone)
  yield
  const coast = yield* seascape(scene, plants.canopyMat, stone)
  yield
  yield* sky.addSea(stone, coast.moorings)
  yield
  const items = yield* Facilities.build(scene)
  yield
  const trip = addSeaTrip(scene, items.interactions, sky.wake)
  yield
  const flutter = buildEasel(scene, obstacles, items.interactions)
  yield
  const swayHammock = buildHammock(scene, obstacles, items.interactions)
  const updateBottle = buildIslandDriftBottle(scene, items.interactions)
  yield
  const openShell = buildShellHollow(scene, items.interactions)
  const skip = buildSkipping(scene, items.interactions)
  const edges = yield* buildEdges(scene, 'island', ground, items.interactions, (x, z, r) =>
    obstacles.push([x, z, r]),
  )

  const worldBlocked = (x: number, z: number) => {
    for (const [cx, cz, r] of obstacles) if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true
    return false
  }

  return {
    worldBlocked,
    items,
    ambient: 'ocean',
    scopeViews: [
      { name: '海风里的鸥', point: coast.gull, span: 2.78 },
      { name: '白帆与海浪', point: coast.boatTarget, span: 15.4 },
      { name: '海岬群岛', point: new T.Vector3(-103, 14, -119), span: 55 },
      { name: '小屋与营地', point: new T.Vector3(-9, 13.6, 3), span: 17 },
    ],
    terrain: {
      spawn: { x: -39, y: 3.2, z: 53, yaw: 0, pitch: 0 },
      ground,
      floor,
      surface,
      canWalk(x: number, z: number) {
        if (!withinTerrain(x, z)) return false
        if (worldBlocked(x, z) || items.collides(x, z)) return false
        if (deck(x, z)) return Math.abs(x + 39) <= 2.14 && z < 59.6
        if (ground(x, z) < 0.65) return false
        if (surface(x, z) === 'stone') return true
        const gx = ground(x + 0.5, z) - ground(x - 0.5, z)
        const gz = ground(x, z + 0.5) - ground(x, z - 0.5)
        return Math.hypot(gx, gz) < 1.1
      },
    },
    introCamera(camera: T.PerspectiveCamera, clock: number, reduced: boolean) {
      const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.58, 1.4)
      camera.position.set(-12.5 - 3.5 * narrow, 23, -10 + 7 * narrow)
      const pitch = 0.074 + 0.16 * narrow
      camera.fov = 65 + 18 * narrow
      const offset =
        Math.min(1.1, (0.59 + 0.055 * narrow) * camera.aspect) * Math.tan((camera.fov * Math.PI) / 360)
      const yaw = -Math.atan2(10 - camera.position.x, camera.position.z + 39) + Math.atan(offset)
      camera.rotation.set(pitch, yaw + (reduced ? 0 : 0.008 * Math.sin(clock * 0.17)), 0, 'YXZ')
      // Back away by the depth of the lantern to keep the flag in the wide crop.
      camera.translateZ(31 * (camera.zoom - 1))
    },
    cycleWeather: () => sky.cycle(),
    setTimeFlow: sky.setTimeFlow,
    target: (eye, dir) => items.target(eye, dir),
    update(dt, clock, eye) {
      const night = sky.update(dt, clock, eye)
      plants.update(clock, eye)
      landmarks(clock, night)
      coast.update(clock)
      flutter(clock, eye)
      swayHammock(dt, clock, night)
      updateBottle(dt)
      openShell(dt)
      const tap = skip(dt, clock)
      edges(dt, clock, night, eye)
      const springDistance = cascade(clock, night, eye)
      items.update(dt, clock, night)
      const splash = trip(clock, night)
      return {
        night,
        event: tap !== undefined ? { kind: 'skip', note: tap } : splash ? { kind: 'water' } : undefined,
        audio: {
          ...silentAudioFrame(night),
          fireDistance: eye.distanceTo(items.fire),
          fireLit: items.lit,
          radioDistance: eye.distanceTo(items.radio),
          radioChannel: items.channel,
          waterDistance: Math.min(eye.y < 2 ? 6 : 999, springDistance * 0.23),
          windStrength: 0.45,
        },
      }
    },
    dispose() {
      disposeScene(scene, plants.extras)
    },
  }
}

export const islandScene: SceneDescriptor = {
  id: 'island',
  name: '海岬灯塔',
  english: 'Cape Lighthouse',
  subtitle: '在栈道救生圈旁乘船出海，或登上灯塔等一场日落',
  stops: [
    { name: '乘船处', x: -40.88, z: 49.1, lookAt: [-43.65, 0.85, 49] },
    { name: '篝火旁', x: -15.1, z: 7.8, lookAt: [-12.75, 11.92, 7.15] },
    { name: '灯塔下', x: 8.9, z: -33.27, lookAt: [10, 27.45, -36.1] },
    { name: '写生坡', ...easelWalk.end, lookAt: canvasPoint },
    { name: '南湾吊床', ...hammockWalk.end, lookAt: hammockPoint },
  ],
  returnLabel: '回到栈道',
  themeColor: '#749f9a',
  background: 'linear-gradient(#78afca, #c2d4cd 52%, #5e9b92)',
  create: createIslandScene,
}
