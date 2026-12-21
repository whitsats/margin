import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { Model, bark, brass, iron, oak, type Point } from '../../core/model'
import { random } from '../../core/shapes'
import { ground, snowmanPos, snowmanYaw } from './terrain'

export { snowmanPos }
const snow = 0xf3f8ff,
  coal = 0x2c2730,
  wool = 0xb52939,
  cream = 0xffdfa4
const ball = new T.SphereGeometry(1, 26, 16)
const ring = new T.TorusGeometry(0.295, 0.078, 10, 32)

class SnowModel extends Model {
  orb(color: number, p: Point, r: Point, tilt = 0) {
    this.put(ball, color, p, r, [0, 0, tilt], 0.12)
  }
  scarf() {
    this.put(ring, wool, [0, 1.27, 0], [1, 1, 1.1], [Math.PI / 2, 0, -0.08], 0.09)
    for (const [x, length] of [
      [0.09, 0.5],
      [0.21, 0.39],
    ]) {
      const z = x < 0.15 ? 0.41 : 0.36
      this.box(wool, [x, 1.28 - length / 2, z], [0.126, length, 0.057], [-0.13, 0, 0.06])
      for (const d of [0.045, 0.096]) {
        this.box(cream, [x + 0.009, 1.28 - length + d, z + 0.015], [0.13, 0.025, 0.08], [-0.13, 0, 0.06])
      }
      for (let i = -2; i <= 2; i++) {
        this.tube(wool, [x + 0.014 + i * 0.024, 1.25 - length, z + 0.03], 0.009, 0.007, 0.075)
      }
    }
  }
}

function head() {
  const m = new SnowModel(true)
  m.orb(snow, [0, 1.51, 0], [0.327, 0.313, 0.32])
  for (const s of [-1, 1]) {
    m.orb(coal, [s * 0.112, 1.56, 0.297], [0.027, 0.037, 0.022])
    m.orb(cream, [s * 0.112 - 0.006, 1.571, 0.316], [0.006, 0.007, 0.005])
    m.orb(0xee9085, [s * 0.17, 1.476, 0.266], [0.046, 0.024, 0.014])
  }
  for (let i = -2; i <= 2; i++) {
    m.orb(coal, [0.045 * i, 1.402 + i * i * 0.008, 0.298 - i * i * 0.002], [0.011, 0.012, 0.01])
  }
  m.rod(0xf1812c, [0, 1.5, 0.294], [-0.055, 1.52, 0.535], 0.048, 0.006, 14)
  return m
}

function addSnowEdges(m: SnowModel, group: T.Group) {
  const rnd = random(233)
  const onSnow = (x: number, z: number): Point => {
    const p = group.localToWorld(new T.Vector3(x, 0, z))
    return [x, ground(p.x, p.z) - snowmanPos[1], z]
  }
  // Leftover clumps of packed snow around the shovel and log.
  for (const [x, z, r] of [
    [0, 0, 0.445],
    [-0.58, 0.32, 0.248],
    [0.81, 0.46, 0.205],
  ]) {
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + rnd() * 0.4
      const d = r + rnd() * 0.12
      const w = 0.025 + rnd() * 0.078
      const p = onSnow(x + d * Math.sin(a), z + d * Math.cos(a))
      p[1] -= 0.2 * w
      m.lump(0xcedff1, p, [w * 1.36, w * 0.65, w], [0, a, 0], 2, 0.31)
    }
  }

  // A few berries still clinging to the twig tips, with little pads of snow.
  for (const [x, z, height] of [
    [-1.37, -0.26, 0.55],
    [1.26, 0.04, 0.34],
    [-1.88, 0.02, 0.25],
  ]) {
    const p = onSnow(x, z)
    m.lump(0xcdddf1, [x, p[1] - 0.05, z], [0.41, 0.103, 0.32], [0, rnd(), 0.085], 2)
    m.at(p, rnd() * 0.55 - 0.25, () => {
      for (const s of [-1, 0, 1]) {
        const y = height * (1 - rnd() * 0.37)
        const stem: Point = [s * 0.065, y * 0.55, s * 0.04]
        const tip: Point = [s * 0.196 - 0.03, y, s * 0.06]
        const side: Point = [s * 0.19 + 0.064, y * 0.72, -0.072]
        m.rod(bark, [s * 0.014, 0, 0], stem, 0.015, 0.01)
        m.rod(bark, stem, tip, 0.01, 0.005)
        m.rod(0x855237, stem, side, 0.008, 0.004)
        if (s === 1) continue
        m.at(tip, rnd(), () => {
          for (const a of [0, 2.2, 4.4]) {
            m.lump(
              0xbc3c32,
              [0.023 * Math.sin(a), -0.015, 0.022 * Math.cos(a)],
              [0.023, 0.028, 0.022],
              undefined,
              2,
            )
          }
          m.lump(snow, [0, 0.008, 0], [0.043, 0.016, 0.038], undefined, 2)
        })
      }
    })
  }
}

export function buildSnowman(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const group = new T.Group()
  group.position.set(...snowmanPos)
  group.rotation.y = snowmanYaw
  scene.add(group)
  colliders.circle(snowmanPos[0], snowmanPos[2], 0.79)

  const base = new SnowModel(true)
  base.orb(snow, [0, 0.34, 0], [0.54, 0.48, 0.53])
  base.orb(snow, [-0.44, 0.11, 0.36], [0.17, 0.16, 0.17])
  base.orb(snow, [-0.59, 0.058, 0.52], [0.105, 0.098, 0.104])
  // A red shovel and a storm lamp make the spot easy to find before the first snowfall.
  base.box(wool, [-0.7, 0.052, 0], [0.29, 0.37, 0.046], [0.15, 0, 0.18])
  base.rod(oak, [-0.72, 0.17, 0.022], [-0.838, 0.8, 0.105], 0.024)
  for (const s of [-1, 1]) {
    base.rod(wool, [-0.835, 0.78, 0.105], [-0.862 + 0.089 * s, 0.92, 0.125], 0.016)
  }
  base.rod(wool, [-0.96, 0.92, 0.125], [-0.764, 0.92, 0.125], 0.025)
  const lamp: Point = [0.81, 0.51, 0.46]
  const light = new T.PointLight(0xffbf76, 0, 4.5)
  light.position.set(...lamp)
  const lens = new Model(true)
  lens.tube(cream, lamp, 0.09, 0.092, 0.215, 20)
  lens.build(group, false, new T.MeshBasicMaterial({ color: 0xffe6a3 }))
  const glow = haloDots(lamp, 1.45, 0xffb565)
  group.add(light, glow)
  base.at(lamp, 0, () => {
    base.tube(bark, [0, -0.32, 0], 0.185, 0.21, 0.39, 18)
    base.tube(iron, [0, -0.124, 0], 0.115, 0.13, 0.06, 18)
    base.tube(iron, [0, 0.14, 0], 0.055, 0.136, 0.093, 18)
    base.tube(brass, [0, 0.193, 0], 0.033, 0.033, 0.032)
    for (const s of [-1, 1]) base.tube(iron, [0.093 * s, 0, 0], 0.01, 0.01, 0.23)
  })
  for (const dx of [-0.8, lamp[0]]) {
    const p = group.localToWorld(new T.Vector3(dx, 0, dx < 0 ? 0 : lamp[2]))
    colliders.circle(p.x, p.z, 0.36)
  }
  addSnowEdges(base, group)
  base.build(group)
  const body = new SnowModel(true)
  body.orb(snow, [0, 0.97, 0], [0.417, 0.392, 0.402])
  for (const s of [-1, 1]) {
    const fork: Point = [s * 0.625, 1.092, 0.02]
    body.rod(bark, [s * 0.326, 0.97, 0], fork, 0.026, 0.02)
    body.rod(bark, fork, [s * 0.81, 1.32, 0.088], 0.02, 0.012)
    body.rod(bark, fork, [s * 0.832, 1.156, 0.026], 0.018, 0.009)
  }
  for (const y of [0.9, 1.07]) body.orb(coal, [0, y, 0.391], [0.037, 0.037, 0.025])
  const coat = new SnowModel(true)
  coat.scarf()
  coat.orb(wool, [-0.034, 1.767, 0], [0.302, 0.239, 0.306], 0.15)
  coat.tube(wool, [0, 1.709, 0], 0.325, 0.325, 0.115, 32, [0, 0, 0.12])
  coat.tube(cream, [0, 1.722, 0], 0.328, 0.328, 0.026, 32, [0, 0, 0.12])
  coat.orb(cream, [-0.107, 2.026, 0], [0.092, 0.09, 0.092])
  const pieces = [body.build(group), head().build(group), coat.build(group)]
  pieces.forEach((piece) => (piece.visible = false))

  const labels = ['堆个雪人', '给雪人做张笑脸', '围上围巾，戴好绒帽', '重新滚个雪球']
  const captions = ['雪球滚得圆滚滚的', '胡萝卜鼻子，石子儿的笑脸', '这下耳朵也暖和了', '又有一捧新雪']
  let stage = 0
  const progress = [0, 0, 0]
  interactions.add({
    point: group.position.clone().add(new T.Vector3(0, 0.84, 0)),
    radius: 0.85,
    range: 3.25,
    label: () => labels[stage],
    use: () => {
      const text = captions[stage]
      stage = (stage + 1) % labels.length
      return { kind: 'toast', text, sound: { kind: 'snow' } }
    },
  })
  return (dt: number, night: number) => {
    light.intensity = 0.24 + night * 1.56
    glow.material.opacity = 0.26 + night * 0.49
    // Each new layer settles in place. The reverse motion folds it back into the drift.
    pieces.forEach((piece, i) => {
      const adding = i < stage
      const p = (progress[i] = T.MathUtils.clamp(progress[i] + dt * (adding ? 2.2 : -2.7), 0, 1))
      piece.visible = p > 0
      if (!piece.visible) return
      const t = T.MathUtils.smootherstep(p, 0, 1)
      piece.scale.setScalar(0.001 + t * 0.999)
      piece.position.y = (1 - t) * (0.8 + i * 0.54) + Math.sin(t * Math.PI) * 0.21
    })
  }
}
