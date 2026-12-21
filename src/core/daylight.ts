import * as T from 'three'
import { mix, smooth } from './shapes'
import type { SkyConfig, Triple } from './atmosphere'

// The three anchor points use a 300-unit orbit. Keep the sky slow
// during walks without slowing wind, trains, or the manual T transition.
const period = 300
export const daySeconds = 2 * 60 * 60
const wrap = (v: number) => ((v % period) + period) % period
const tau = 2 * Math.PI

function polar(out: T.Vector3, yaw: number, pitch: number) {
  out.set(Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw))
}

// The presets are three stops on a continuous path. The snowy valley opens
// at midnight and its T key visits the stops in reverse order.
export function solarClock(config: SkyConfig) {
  const nightFirst = config.nightWeights[0] > config.nightWeights[2]
  const day = nightFirst ? 2 : 0,
    night = 2 - day
  const at = (index: number) => (nightFirst ? 2 - index : index) * 100
  const az = config.directions.map((v) => Math.atan2(v.x, v.z))
  const height = config.directions.map((v) => Math.atan2(v.y, Math.hypot(v.x, v.z)))
  const daylight = new T.Vector3(),
    moon = new T.Vector3(),
    key = new T.Vector3()
  const amount: Triple<number> = [0, 0, 0]
  let target: number = config.defaultIndex ?? 0
  let time = at(target),
    start = time,
    end = time
  let flowing = false,
    shift = 0
  const duration = 4.2
  const sample = () => {
    const s = wrap(time)
    // Leave a blue hour between sunset and moonlight. A separate dawn
    // on the eastern side takes us back to the original view without a cut.
    const dawn = smooth(212, 246, s) * (1 - smooth(246, 300, s))
    const evening = smooth(0, 100, s) * (1 - smooth(100, 164, s))
    amount[1] = dawn + evening
    amount[night] = smooth(100, 164, s) * (1 - smooth(212, 246, s))
    amount[day] = Math.max(0, 1 - amount[night] - amount[1])

    const a = height[day],
      b = height[1]
    // The sun keeps travelling under the horizon while the moon rises.
    // Unwrap the azimuth for a full orbit through the north seam.
    const turn =
      s < 100
        ? mix(az[day], az[1], s / 100)
        : s < 240
          ? mix(az[1], -tau - az[1], (s - 100) / 140)
          : mix(-tau - az[1], az[day] - tau, (s - 240) / 60)
    const elevation =
      s < 100
        ? mix(a, b, 1 - Math.cos((s * Math.PI) / 200))
        : s < 240
          ? b - (b + 0.65) * Math.sin(((s - 100) * Math.PI) / 140)
          : mix(b, a, Math.sin(((s - 240) * Math.PI) / 120))
    polar(daylight, turn, elevation)
    // Both directions close on the same point at the end of each day.
    // Moonrise is later than sunset and the low arc stays below the ground.
    const lunar = ((s - 184) * tau) / period
    polar(moon, az[night] - ((s - 200) * tau) / period, (height[night] * (Math.cos(lunar) - 0.4)) / 0.6)
    const moonWeight = smooth(115, 148, s) * (1 - smooth(214, 240, s))
    key.copy(daylight).lerp(moon, moonWeight)
    key.y = Math.max(0.096, key.y)
    key.normalize()
    const dark = amount[night]
    const blush = 1 - smooth(0.0, 0.29, Math.abs(daylight.y))
    return { s, dawn, blush, dark, moonWeight }
  }
  // Preserve the preset order when tapping T repeatedly during a transition.
  const nearest = () => {
    const p = wrap(time)
    return p < 65 || p > 240 ? day : p < 140 ? 1 : night
  }
  sample()
  return {
    amount,
    daylight,
    moon,
    key,
    // Dusk falls at 18:00, midnight at the third stop. The short dawn
    // takes the hands back to noon with the sun.
    get hour() {
      const s = wrap(time)
      return s < 200 ? 12 + s * 0.06 : (s - 200) * 0.12
    },
    get turns() {
      return time / period
    },
    currentName() {
      return config.times[shift ? target : nearest()]
    },
    cycle() {
      if (!shift) target = nearest()
      target = (target + 1) % 3
      start = time
      const delta = wrap(at(target) - wrap(time))
      end = time + (delta > 150 ? delta - period : delta)
      shift = duration
      return config.times[target]
    },
    setTimeFlow(on: boolean) {
      if (flowing === on) return
      flowing = on
      if (!on) shift = 0
    },
    advance(dt: number) {
      if (shift > 0) {
        shift = Math.max(0, shift - dt)
        time = mix(start, end, smooth(duration, 0, shift))
      } else if (flowing) time += dt * (period / daySeconds)
      return sample()
    },
  }
}
