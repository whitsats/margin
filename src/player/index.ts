import * as T from 'three'
import { eyeHeight, type RestSpot, type ScenicStop, type Surface, type TerrainQuery } from '../core/scene'
import type { ViewMotion } from './viewMotion'

type Mode = 'walk' | 'sit' | 'telescope'

export class Walker {
  readonly keys = new Set<string>()
  moveX = 0
  moveY = 0
  stickRunning = false
  yaw = 0
  pitch = 0
  mode: Mode = 'walk'

  private feet = new T.Vector3()
  private velocity = new T.Vector3()
  private inAir = false
  private stride = 0
  private sway = 0
  private stepOffset = 0
  private fixedEye = new T.Vector3()
  private rest?: RestSpot
  private savedYaw = 0
  private savedPitch = 0

  constructor(
    private camera: T.PerspectiveCamera,
    private terrain: TerrainQuery,
    private step: (material: Surface, running: boolean) => void,
    private motion?: ViewMotion,
  ) {
    this.reset()
  }

  setTerrain(terrain: TerrainQuery) {
    this.terrain = terrain
    this.reset()
  }

  private get seated() {
    return this.mode === 'sit' && !this.rest?.posture
  }

  look(dx: number, dy: number) {
    if (this.pastime) return
    const sensitivity = this.mode === 'telescope' ? 0.00069 : 0.0021
    this.yaw -= dx * sensitivity
    this.pitch = T.MathUtils.clamp(this.pitch - dy * sensitivity, this.seated ? -0.68 : -1.49, 1.49)
  }

  track(point: T.Vector3) {
    if (this.mode !== 'telescope') return
    const dx = point.x - this.fixedEye.x,
      dz = point.z - this.fixedEye.z
    this.yaw = Math.atan2(-dx, -dz)
    this.pitch = Math.atan2(point.y - this.fixedEye.y, Math.hypot(dx, dz))
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
  }

  jump() {
    if (this.mode !== 'walk' || this.inAir) return
    this.velocity.y = 3.45
    this.inAir = true
  }

  reset() {
    this.arrive(this.terrain.spawn)
  }

  visit(stop: ScenicStop) {
    const { x, z, lookAt } = stop
    if (!this.terrain.canWalk(x, z)) return false
    const y = this.terrain.floor(x, z)
    const dx = x - lookAt[0],
      dz = z - lookAt[2]
    this.arrive({
      x,
      y,
      z,
      yaw: Math.atan2(dx, dz),
      pitch: Math.atan2(lookAt[1] - y - eyeHeight.standing, Math.hypot(dx, dz)),
    })
    return true
  }

  private arrive({ x, y, z, yaw = 0, pitch = 0 }: TerrainQuery['spawn']) {
    this.motion?.cancel()
    this.releaseSpot()
    this.mode = 'walk'
    this.clear()
    this.stepOffset = 0
    this.feet.set(x, y, z)
    this.inAir = false
    this.yaw = yaw
    this.pitch = pitch
    this.savedYaw = yaw
    this.savedPitch = pitch
    this.update(0, 0)
  }

  clear() {
    this.keys.clear()
    this.moveX = this.moveY = 0
    this.stickRunning = false
    this.velocity.set(0, 0, 0)
    this.sway = this.stride = 0
  }

  get exitLabel() {
    return this.rest?.exitLabel ?? (this.mode === 'telescope' ? '离开望远镜' : '起身')
  }

  get reading() {
    return this.rest?.reading
  }

  get extra() {
    return this.rest?.extra
  }

  get pastime() {
    return this.rest?.pastime
  }

  private releaseSpot() {
    this.pastime?.cancel()
    this.rest?.leave?.()
    this.rest = undefined
  }

  pose(mode: Exclude<Mode, 'walk'>, eye: T.Vector3, yaw: number, pitch: number, rest?: RestSpot) {
    if (this.mode === 'walk') {
      this.savedYaw = this.yaw
      this.savedPitch = this.pitch
    }
    this.motion?.begin(
      mode === 'telescope' ? 'dissolve' : rest?.boarding ? 'board' : 'sit',
      eye,
      yaw,
      pitch,
      rest?.boarding,
    )
    this.releaseSpot()
    this.rest = rest
    this.clear()
    this.mode = mode
    this.fixedEye.copy(eye)
    this.yaw = yaw
    this.pitch = pitch
    this.update(0, 0)
  }

  stand() {
    if (this.mode === 'walk') return
    this.feet.y = this.terrain.floor(this.feet.x, this.feet.z)
    const standing = this.feet.clone()
    standing.y += eyeHeight.standing
    this.motion?.begin(
      this.rest?.boarding || this.mode === 'telescope' ? 'dissolve' : 'stand',
      standing,
      this.savedYaw,
      this.savedPitch,
    )
    this.releaseSpot()
    this.mode = 'walk'
    this.yaw = this.savedYaw
    this.pitch = this.savedPitch
    this.inAir = false
    this.update(0, 0)
  }

  private clearStep(x: number, z: number) {
    return this.terrain.canWalk(x, z) && this.terrain.floor(x, z) <= this.feet.y + 0.31
  }

  private advance(dt: number, vx: number, vz: number, running: boolean) {
    const v = this.velocity
    v.x = T.MathUtils.damp(v.x, vx, 15, dt)
    v.z = T.MathUtils.damp(v.z, vz, 15, dt)
    const p = this.feet
    const x = p.x,
      z = p.z
    const nx = x + v.x * dt,
      nz = z + v.z * dt
    if (this.clearStep(nx, nz)) {
      p.x = nx
      p.z = nz
    } else if (this.clearStep(nx, z)) {
      p.x = nx
    } else if (this.clearStep(x, nz)) {
      p.z = nz
    }

    const base = this.terrain.floor(p.x, p.z)
    if (this.inAir) {
      p.y += v.y * dt - 5.9 * dt * dt
      v.y -= 11.8 * dt
      if (p.y <= base) {
        this.inAir = false
        v.y = 0
        this.stride = 0
        this.step(this.terrain.surface(p.x, p.z), running)
      }
    }
    if (!this.inAir) {
      // Feet stay on each tread while the head follows the smaller height changes.
      if (Math.abs(p.y - base) > 0.08)
        this.stepOffset = T.MathUtils.clamp(this.stepOffset + p.y - base, -0.19, 0.19)
      p.y = base
    }
    this.stepOffset = T.MathUtils.damp(this.stepOffset, 0, 17, dt)

    const distance = this.inAir ? 0 : Math.hypot(p.x - x, p.z - z)
    this.sway = T.MathUtils.damp(this.sway, Math.min(1.35, distance / dt / 2), 10, dt)
    this.stride += distance / (running ? 1.24 : 0.94)
    if (this.stride >= 1) {
      this.stride -= 1
      this.step(this.terrain.surface(p.x, p.z), running)
    }
  }

  update(dt: number, time: number) {
    const eye = this.camera.position
    if (this.mode === 'walk') {
      if (dt > 0) this.terrain.prepareStep?.(this.feet, time)
      const right = this.moveX + Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'))
      const forward = this.moveY + Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS'))
      const running = this.stickRunning || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
      const speed = (running ? 3.9 : 2.05) / Math.max(1, Math.hypot(right, forward))
      const c = Math.cos(this.yaw),
        s = Math.sin(this.yaw)
      const vx = (right * c - forward * s) * speed
      const vz = (-right * s - forward * c) * speed
      const elapsed = Math.min(dt, 0.25)
      const count = Math.ceil(elapsed * 60)
      for (let i = 0; i < count; i++) this.advance(elapsed / count, vx, vz, running)
      eye.copy(this.feet)
      eye.y += eyeHeight.standing + this.stepOffset - 0.017 * this.sway * Math.cos(this.stride * 2 * Math.PI)
    } else {
      if (this.rest?.advance) this.yaw += this.rest.advance(this.motion?.travelTime(dt) ?? dt, time, this.fixedEye)
      eye.copy(this.fixedEye)
      if (this.mode === 'sit' && !this.pastime) eye.y += Math.sin(time * 1.35) * 0.012
      if (this.seated) {
        // Lean forward as the bottom ray approaches the occupied cushion.
        // Keep the same clearance with a wide film lens and on narrow screens.
        const down = T.MathUtils.degToRad(this.camera.getEffectiveFOV()) * 0.5 - this.pitch
        if (down > 1) {
          const lean = T.MathUtils.clamp(0.41 - 0.73 / Math.tan(down), 0, 0.26)
          eye.x -= Math.sin(this.yaw) * lean
          eye.z -= Math.cos(this.yaw) * lean
        }
      }
    }
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    this.motion?.apply(dt)
  }
}
