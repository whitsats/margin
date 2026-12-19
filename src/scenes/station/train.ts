import * as T from 'three'
import { haloDots } from '../../core/halo'
import { Model, brass, iron } from '../../core/model'
import { random } from '../../core/shapes'

export interface NightTrainState {
  proximity: number
  warning: number
  justArrived: boolean
}

export function createNightTrain(scene: T.Scene) {
  const group = new T.Group()
  const body = new Model()
  const windows = new Model()
  const carLength = 12.8
  const gap = 0.72
  const count = 3
  const cream = 0xf2e7ce
  const burgundy = 0x7b2c30
  const trimGold = 0xd6a656
  const roof = 0x3b4856
  const doorSilver = 0xa9b3bd
  const warmGlass = 0xffda8c
  const windowFrame = 0x4b352c

  for (let c = 0; c < count; c++) {
    const cz = (c - 1) * (carLength + gap)
    // Undercarriage, equipment boxes & bogie wheelsets.
    body.box(0x262e36, [0, 0.42, cz], [2.42, 0.52, carLength - 0.4])
    body.box(0x1f262c, [0, 0.48, cz], [2.56, 0.36, 4.4])
    for (const wz of [-4.4, -3.5, 3.5, 4.4]) {
      for (const wx of [-0.74, 0.74]) {
        body.tube(iron, [wx, 0.3, cz + wz], 0.31, 0.31, 0.15, 10, [0, 0, Math.PI * 0.5])
      }
    }
    // Lower burgundy body, gold beltline stripe, upper cream wall, stepped roof & snow dusting.
    body.box(burgundy, [0, 1.16, cz], [2.76, 0.96, carLength])
    body.box(trimGold, [0, 1.66, cz], [2.8, 0.06, carLength + 0.04])
    body.box(cream, [0, 2.2, cz], [2.74, 1.04, carLength])
    body.box(burgundy, [0, 2.74, cz], [2.76, 0.09, carLength + 0.02])
    body.box(roof, [0, 2.94, cz], [2.52, 0.34, carLength + 0.16])
    body.box(0xe7f0f9, [0, 3.13, cz], [2.1, 0.07, carLength - 0.25])

    // Rooftop ventilation boxes & rounded cowls.
    for (const vz of [-4.2, -1.6, 1.6, 4.2]) {
      body.box(0x4b5866, [0, 3.22, cz + vz], [0.85, 0.18, 0.95])
      body.box(0xe9f2fb, [0, 3.33, cz + vz], [0.76, 0.05, 0.86])
    }

    // Articulated corrugated gangway bellows between carriages.
    if (c < count - 1) {
      for (let g = 0; g < 3; g++) {
        body.box(g % 2 ? 0x262d34 : 0x333c44, [0, 1.78, cz + carLength * 0.5 + 0.14 + g * 0.22], [1.72, 2.15, 0.18])
      }
    }

    // Detailed side doors (two pairs per side) & framed multi-pane passenger windows.
    for (const side of [-1, 1]) {
      // Sliding doors near both ends of each carriage.
      for (const dz of [-4.65, 4.65]) {
        body.box(doorSilver, [side * 1.38, 1.72, cz + dz], [0.05, 1.98, 1.24])
        body.box(0x2d353c, [side * 1.4, 1.72, cz + dz], [0.03, 1.98, 0.03])
        for (const pane of [-0.28, 0.28]) {
          windows.box(warmGlass, [side * 1.408, 2.14, cz + dz + pane], [0.02, 0.68, 0.36])
        }
      }
      // Four framed multi-pane windows along the center bay.
      for (let w = 0; w < 4; w++) {
        const wz = cz - 2.64 + w * 1.76
        body.box(windowFrame, [side * 1.375, 2.18, wz], [0.06, 0.88, 1.42])
        windows.box(warmGlass, [side * 1.392, 2.18, wz], [0.03, 0.76, 1.28])
        // Horizontal transom & vertical mullion bars inside each window.
        body.box(windowFrame, [side * 1.408, 2.34, wz], [0.025, 0.04, 1.3])
        body.box(windowFrame, [side * 1.408, 2.18, wz], [0.025, 0.78, 0.04])
        // Subtle interior seat-back silhouette bars at lower edge of window.
        body.box(0x694235, [side * 1.404, 1.88, wz - 0.35], [0.015, 0.16, 0.35])
        body.box(0x694235, [side * 1.404, 1.88, wz + 0.35], [0.015, 0.16, 0.35])
      }
    }

    // Diamond pantograph on middle carriage.
    if (c === 1) {
      body.box(iron, [0, 3.18, cz], [1.2, 0.08, 1.4])
      body.rod(iron, [-0.45, 3.22, cz - 0.65], [0, 3.88, cz], 0.028)
      body.rod(iron, [0.45, 3.22, cz - 0.65], [0, 3.88, cz], 0.028)
      body.rod(iron, [-0.45, 3.22, cz + 0.65], [0, 3.88, cz], 0.028)
      body.rod(iron, [0.45, 3.22, cz + 0.65], [0, 3.88, cz], 0.028)
      body.box(iron, [0, 3.92, cz], [1.45, 0.05, 0.14])
      body.box(brass, [0, 3.96, cz], [1.35, 0.025, 0.08])
    }
  }

  // Detailed front & rear cabs (leading nose at +Z).
  const frontZ = ((count - 1) * (carLength + gap)) / 2 + carLength * 0.5
  for (const dir of [-1, 1]) {
    const fz = dir * frontZ
    // Split cab windshields + central pillar.
    body.box(windowFrame, [0, 2.22, fz + dir * 0.02], [2.1, 0.86, 0.06])
    windows.box(warmGlass, [-0.52, 2.22, fz + dir * 0.04], [0.84, 0.72, 0.03])
    windows.box(warmGlass, [0.52, 2.22, fz + dir * 0.04], [0.84, 0.72, 0.03])
    // Illuminated destination sign box above cab windshield.
    body.box(0x283038, [0, 2.86, fz + dir * 0.04], [1.1, 0.28, 0.08])
    windows.box(0xfff1c9, [0, 2.86, fz + dir * 0.085], [0.92, 0.16, 0.02])
    // Snowplow cowcatcher & central coupler below bumper.
    body.box(0x232a30, [0, 0.42, fz + dir * 0.18], [2.35, 0.36, 0.28], [dir * 0.22, 0, 0])
    body.box(iron, [0, 0.74, fz + dir * 0.24], [0.32, 0.2, 0.42])
    // Brass-rimmed headlight housings.
    for (const hx of [-0.76, 0.76]) {
      body.tube(iron, [hx, 1.24, fz + dir * 0.06], 0.18, 0.19, 0.12, 10, [Math.PI * 0.5, 0, 0])
      body.tube(brass, [hx, 1.24, fz + dir * 0.11], 0.16, 0.16, 0.03, 10, [Math.PI * 0.5, 0, 0])
      windows.lump(dir > 0 ? 0xfff5cb : 0xff5a48, [hx, 1.24, fz + dir * 0.12], [0.13, 0.13, 0.05], [0, 0, 0], 1, 0)
    }
  }

  body.build(group)
  const windowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  windows.build(group, false, windowMat)

  const headHalos = haloDots([-0.76, 1.24, frontZ + 0.32, 0.76, 1.24, frontZ + 0.32], 3.0, 0xffe4a0)
  const tailHalos = haloDots([-0.76, 1.24, -frontZ - 0.25, 0.76, 1.24, -frontZ - 0.25], 1.6, 0xff3b30)
  const cabinGlow = new T.PointLight(0xffb85c, 9.5, 22, 1.3)
  cabinGlow.position.set(-2.4, 2.3, 0)
  const headBeam = new T.PointLight(0xfff0c2, 11.5, 28, 1.35)
  headBeam.position.set(0, 2.2, frontZ + 4.5)
  group.add(headHalos, tailHalos, cabinGlow, headBeam)

  group.position.set(4.6, 2.22, -20)
  scene.add(group)

  const period = 38
  let lastPhase = -1
  let currentZ = -20
  const halfTrainLen = frontZ + 0.55

  return {
    /** Exact moving hull collision so player can cross the empty railway freely. */
    blocksPoint(x: number, z: number) {
      return Math.abs(x - 4.6) < 1.72 && Math.abs(z - currentZ) < halfTrainLen
    },
    update(time: number, night: number): NightTrainState {
      const phase = ((time + 8.5) % period) / period
      let z: number
      if (phase < 0.34) {
        const u = phase / 0.34
        const ease = 1 - (1 - u) * (1 - u) * (1 - u)
        z = -135 + ease * 132
      } else if (phase < 0.54) {
        z = -3
      } else if (phase < 0.88) {
        const u = (phase - 0.54) / 0.34
        const ease = u * u * u
        z = -3 + ease * 148
      } else {
        z = 160
      }

      currentZ = z
      group.position.z = z
      const dist = Math.abs(z + 3)
      const moving = phase < 0.33 || (phase > 0.55 && phase < 0.87)
      const proximity = moving ? Math.max(0, 1 - dist / 65) : 0.08 * Math.max(0, 1 - dist / 40)
      const warning = dist < 58 ? 1 : 0

      const justArrived = lastPhase >= 0 && lastPhase < 0.14 && phase >= 0.14
      lastPhase = phase

      const glowScale = 0.45 + 0.85 * night
      cabinGlow.intensity = 9.5 * glowScale
      headBeam.intensity = 11.0 * glowScale
      headHalos.material.opacity = 0.45 + 0.5 * night
      tailHalos.material.opacity = 0.5 + 0.45 * night
      return { proximity, warning, justArrived }
    },
  }
}

export function createSnowfall(scene: T.Scene) {
  const count = 680
  const spanX = 48
  const spanY = 24
  const spanZ = 48
  const rnd = random(707)
  const base = new Float32Array(count * 3)
  const speeds = new Float32Array(count)
  const phases = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    base[i * 3] = rnd() * spanX
    base[i * 3 + 1] = rnd() * spanY
    base[i * 3 + 2] = rnd() * spanZ
    speeds[i] = 1.1 + rnd() * 0.9
    phases[i] = rnd() * Math.PI * 2
  }
  const snow = haloDots(new Array(count * 3).fill(0), 0.17, 0xf2f8ff, true)
  snow.frustumCulled = false
  snow.material.opacity = 0.78
  scene.add(snow)
  const attr = snow.geometry.getAttribute('position') as T.BufferAttribute
  const mod = (a: number, b: number) => ((a % b) + b) % b

  return (time: number, eye: T.Vector3, night: number) => {
    snow.material.opacity = 0.56 + 0.26 * night
    for (let i = 0; i < count; i++) {
      const bx = base[i * 3] + Math.sin(time * 0.65 + phases[i]) * 1.4 + time * 0.45
      const by = base[i * 3 + 1] - time * speeds[i]
      const bz = base[i * 3 + 2] + Math.cos(time * 0.5 + phases[i]) * 1.1
      const x = eye.x + mod(bx - eye.x, spanX) - spanX * 0.5
      const y = eye.y - 3 + mod(by - (eye.y - 3), spanY)
      const z = eye.z + mod(bz - eye.z, spanZ) - spanZ * 0.5
      attr.setXYZ(i, x, y, z)
    }
    attr.needsUpdate = true
  }
}
