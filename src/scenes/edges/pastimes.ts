import * as T from 'three'
import type { Point } from '../../core/model'
import type { Pastime, RestSpot } from '../../core/scene'
import { clearing } from './clearing'
import { sailing } from './sailing'
import { snowGlobe } from './globe'
import { sandGarden } from './sand'
import { paperFlight } from './planes'
import type { Site, Tick } from './site'

// A table has its own object-space gesture handler. Moving a trail or
// turning a viewpoint therefore keeps the hit test aligned with the prop.
export interface Tabletop extends Pastime {
  label: string
  focus: number
  eye: Point
  pitch: number
  exit: string
  extra: NonNullable<RestSpot['extra']>
  enter?(): void
  leave?(): void
  update(dt: number, time: number, night: number): void
}

export function buildPastime(site: Site): Tick {
  const decorate = clearing(site)
  const make = { island: sailing, station: snowGlobe, courtyard: sandGarden, highland: paperFlight }[
    site.place
  ]
  const table = make(site)
  site.frame.updateWorldMatrix(true, false)
  const inverse = site.frame.matrixWorld.clone().invert()
  const local = new T.Ray()
  const pastime: Pastime = {
    hint: table.hint,
    minAspect: table.minAspect,
    cancel: () => table.cancel(),
    gesture: (phase, ray) => table.gesture(phase, local.copy(ray).applyMatrix4(inverse)),
  }
  const point = site.point(0, table.focus, 0)
  site.interactions.add({
    label: () => table.label,
    point,
    radius: 0.86,
    range: 3.84,
    use: () => {
      table.enter?.()
      return {
        kind: 'sit',
        eye: site.point(...table.eye),
        yaw: site.yaw,
        pitch: table.pitch,
        rest: { posture: 'standing', exitLabel: table.exit, pastime, extra: table.extra, leave: table.leave },
      }
    },
  })
  table.update(0, 0, 0)
  return (dt, t, night, eye) => {
    decorate(night)
    if (eye.distanceToSquared(point) < 50 ** 2) table.update(dt, t, night)
  }
}
