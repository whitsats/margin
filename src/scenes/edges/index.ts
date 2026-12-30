import type * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { ContactShadows } from '../../core/shade'
import { buildPastime } from './pastimes'
import { buildShelter } from './shelter'
import { buildStones } from './stones'
import { buildWind } from './wind'
import { stops, type Place } from './routes'
import { Site, type Block, type Ground, type Tick } from './site'
import { margins, trail } from './verge'

const builders = { craft: buildPastime, shelter: buildShelter, wind: buildWind, stones: buildStones }

export function* buildEdges(
  scene: T.Scene,
  place: Place,
  ground: Ground,
  interactions: InteractionList,
  block: Block,
) {
  const shade = new ContactShadows()
  const updates: Tick[] = []
  const clock = { value: 0 }
  for (const kind of stops) {
    const site = new Site(scene, place, kind, ground, interactions, block, shade)
    trail(scene, site)
    yield
    updates.push(builders[kind](site))
    yield
    if (kind === 'craft') updates.push(yield* margins(scene, site, clock))
  }
  shade.mount(scene, 'edge-contact')
  const update: Tick = (dt, t, night, eye) => {
    clock.value = t
    for (const tick of updates) tick(dt, t, night, eye)
  }
  return update
}
