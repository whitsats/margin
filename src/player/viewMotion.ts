import * as T from 'three'

type Change = 'sit' | 'stand' | 'board' | 'dissolve'
const ease = (t: number) => T.MathUtils.smootherstep(t, 0, 1)

/** A short offset from the live player pose. The player still owns the
 * destination, so head turns and walking input work throughout a move. */
export class ViewMotion {
  private origin = new T.Vector3()
  private landing = new T.Vector3()
  private yawOffset = 0
  private pitchOffset = 0
  private duration = 0
  private elapsed = 0
  private change: Change = 'sit'

  constructor(
    private camera: T.PerspectiveCamera,
    private dissolve: () => void,
  ) {}

  get active() {
    return this.elapsed < this.duration
  }

  cancel() {
    this.duration = 0
  }

  begin(change: Change, to: T.Vector3, yaw: number, pitch: number, landing?: T.Vector3) {
    const { position, rotation } = this.camera
    const turn = rotation.y - yaw
    this.origin.copy(position)
    this.yawOffset = Math.atan2(Math.sin(turn), Math.cos(turn))
    this.pitchOffset = rotation.x - pitch
    this.elapsed = 0
    // Never fly across the bay, pass through the tower, or force a half-turn.
    if (Math.abs(this.yawOffset) > 1.98 || (!landing && position.distanceTo(to) > 3.45)) change = 'dissolve'
    this.change = change
    if (change === 'dissolve') {
      this.cancel()
      this.dissolve()
      return
    }
    if (landing) this.landing.copy(landing)
    const turnTime = 0.46 + 0.54 * Math.hypot(this.yawOffset, this.pitchOffset)
    this.duration = change === 'board' ? 1.82 : Math.max(change === 'stand' ? 0.74 : 1.06, turnTime)
  }

  /** Keep the boat moored until the visitor has finished boarding. */
  travelTime(dt: number) {
    return this.change === 'board' && this.active ? Math.max(0, dt - (this.duration - this.elapsed)) : dt
  }

  apply(dt: number) {
    if (!this.active) return
    this.elapsed = Math.min(this.elapsed + dt, this.duration)
    const t = this.elapsed / this.duration
    const { position, rotation } = this.camera
    const progress = ease(t)
    let tilt = 0
    if (this.change === 'board') {
      // Pass above the gap in the rope, then lower the eye over the stern.
      const step = ease(t / 0.67)
      const settle = ease((t - 0.32) / 0.68)
      const drop = ease((t - 0.39) / 0.61)
      position.x = T.MathUtils.lerp(T.MathUtils.lerp(this.origin.x, this.landing.x, step), position.x, settle)
      position.z = T.MathUtils.lerp(T.MathUtils.lerp(this.origin.z, this.landing.z, step), position.z, settle)
      position.y = T.MathUtils.lerp(T.MathUtils.lerp(this.origin.y, this.landing.y, step), position.y, drop)
      tilt = -0.46 * Math.sin(Math.PI * t) ** 2
    } else {
      // Cross the seat before settling down and lift before moving away.
      const sit = this.change === 'sit'
      const height = ease(sit ? (t - 0.21) / 0.79 : t / 0.79)
      const y = T.MathUtils.lerp(this.origin.y, position.y, height)
      position.lerp(this.origin, 1 - progress)
      position.y = y
      tilt = -0.045 * Math.sin(Math.PI * t) ** 2
    }
    rotation.set(
      T.MathUtils.clamp(rotation.x + this.pitchOffset * (1 - progress) + tilt, -1.49, 1.49),
      rotation.y + this.yawOffset * (1 - progress),
      0,
      'YXZ',
    )
  }
}
