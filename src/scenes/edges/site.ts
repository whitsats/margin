import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import type { Point } from '../../core/model'
import { ContactShadows, offsetPoint } from '../../core/shade'
import { routes, type Place, type Stop } from './routes'

export type Ground = (x: number, z: number) => number
export type Block = (x: number, z: number, radius: number) => void
export type Tick = (dt: number, time: number, night: number, eye: T.Vector3) => void

export class Site {
  readonly frame = new T.Group()
  readonly position: Point
  readonly yaw: number
  readonly path

  constructor(
    scene: T.Scene,
    readonly place: Place,
    readonly kind: Stop,
    readonly ground: Ground,
    readonly interactions: InteractionList,
    private block: Block,
    readonly shade: ContactShadows,
  ) {
    this.path = routes[place][kind]
    const { x, z, yaw } = this.path.at(this.path.length)
    this.position = [x, ground(x, z), z]
    this.yaw = yaw + Math.PI
    this.frame.position.set(...this.position)
    this.frame.rotation.y = this.yaw
    this.frame.name = 'edge-' + kind
    scene.add(this.frame)
  }

  point(x: number, y: number, z: number) {
    return new T.Vector3(...offsetPoint(this.position, this.yaw, x, z, y))
  }

  floor(u: number, v: number) {
    const { x, z } = this.point(u, 0, v)
    return this.ground(x, z) - this.position[1]
  }

  foot(u: number, v: number, radius: number, collision = 0) {
    const { x, z } = this.point(u, 0, v)
    this.shade.add([x, this.ground(x, z), z], radius, radius, 0.52, this.yaw, true, this.ground)
    if (collision) this.block(x, z, collision)
    return this.ground(x, z) - this.position[1]
  }
}
