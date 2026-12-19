import type { SceneDescriptor } from '../core/scene'
import { courtyardScene } from './courtyard'
import { highlandScene } from './highland'
import { islandScene } from './island'
import { stationScene } from './station'

export const scenes: SceneDescriptor[] = [islandScene, stationScene, courtyardScene, highlandScene]

export function findScene(id: string | null | undefined): SceneDescriptor {
  return scenes.find((s) => s.id === id) ?? scenes[0]
}
