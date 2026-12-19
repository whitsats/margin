import * as T from 'three'
import { disposeScene } from '../../core/dispose'
import { silentAudioFrame, type SceneDescriptor, type SceneInstance } from '../../core/scene'
import { seascape } from './coast'
import { Facilities } from './facilities'
import { makeLandmarks, type Obstacle } from './landmarks'
import { deck, floor, ground, makeTerrain, surface } from './terrain'
import { plant } from './vegetation'
import { islandAtmosphere } from './weather'

export { Facilities } from './facilities'
export { floor, pathX } from './terrain'

export function createIslandScene(scene: T.Scene): SceneInstance & {
  worldBlocked(x: number, z: number): boolean
  items: Facilities
} {
  const obstacles: Obstacle[] = []
  const sky = islandAtmosphere(scene)
  makeTerrain(scene)
  const landmarks = makeLandmarks(scene, obstacles)
  const coast = seascape(scene)
  const plants = plant(scene, obstacles)
  const items = new Facilities(scene)

  const worldBlocked = (x: number, z: number) => {
    for (const [cx, cz, r] of obstacles) if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true
    return false
  }

  return {
    worldBlocked,
    items,
    ambient: 'ocean',
    terrain: {
      spawn: { x: -39, y: 3.2, z: 53, yaw: 0, pitch: 0 },
      ground,
      floor,
      surface,
      canWalk(x: number, z: number) {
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
    },
    cycleWeather: () => sky.cycle(),
    target: (eye, dir) => items.target(eye, dir),
    update(dt, clock, eye) {
      const night = sky.update(dt, clock, eye)
      plants.update(clock, eye)
      landmarks(clock, night)
      coast(clock)
      items.update(dt, clock, night)
      return {
        night,
        audio: {
          ...silentAudioFrame(night),
          fireDistance: eye.distanceTo(items.fire),
          fireLit: items.lit,
          radioDistance: eye.distanceTo(items.radio),
          radioChannel: items.channel,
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
  subtitle: '沿着海边木栈道穿过野花坡，在山顶灯塔旁等一场日落',
  returnLabel: '回到栈道',
  themeColor: '#749f9a',
  background: 'linear-gradient(#78afca, #c2d4cd 52%, #5e9b92)',
  create: createIslandScene,
}
