import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import type { InteractionList } from '../../core/interact'
import { Model, bark, brass, iron, oak, type Point } from '../../core/model'
import { random, smooth } from '../../core/shapes'
import { ground, snowmanPos, snowmanYaw } from './terrain'

export { snowmanPos }
const snow = 0xf2f8ff,
  coal = 0x2a2430,
  wool = 0xc1353f,
  berry = 0xa12232,
  cream = 0xffe5b5
const ball = new T.SphereGeometry(1, 18, 12)
const tau = 2 * Math.PI

class SnowModel extends Model {
  orb(color: number, p: Point, r: Point, tilt = 0) {
    this.put(ball, color, p, r, [0, 0, tilt], 0.08)
  }

  // Flatten the contact between two packed snowballs and tint the sheltered seams.
  packed(center: Point, radii: Point, face = false) {
    const shade = new T.Color(),
      blush = new T.Color(0xff9984)
    this.patch(
      face ? 88 : 48,
      face ? 48 : 28,
      (u, v) => {
        const a = tau * u,
          b = Math.PI * (v - 0.5)
        const lump = 0.014 * Math.sin(5 * a + 2 * b) + 0.008 * Math.cos(9 * a - 7 * b)
        const w = Math.cos(b) * (1 + lump * Math.cos(b))
        const x = radii[0] * w * Math.sin(a),
          z = radii[2] * w * Math.cos(a)
        const y = radii[1] * Math.sin(b) * (1 + 0.067 * w * w)
        const ao = 1 - 0.23 * smooth(0.5, 0.89, Math.abs(y / radii[1]))
        shade.set(snow).multiplyScalar(ao + 2.5 * lump * w)
        if (face && z > 0) {
          const d = ((Math.abs(x) - 0.179) / 0.072) ** 2 + ((y + 0.016) / 0.036) ** 2
          shade.lerp(blush, 0.85 * Math.exp(-d))
        }
        return [[center[0] + x, center[1] + y, center[2] + z], shade]
      },
      true,
    )
  }
}

function head() {
  const m = new SnowModel(true)
  m.packed([0, 1.475, 0.012], [0.355, 0.321, 0.343], true)
  for (const s of [-1, 1]) {
    const x = s * 0.115,
      y = 1.531 + s * 0.005
    m.orb(coal, [x, y, 0.331], [0.03, 0.035, 0.022], s * 0.13)
    m.orb(0xfffcf0, [x - 0.005, y + 0.01, 0.352], [0.008, 0.009, 0.004])
    m.orb(0xe2c596, [x + 0.01, y - 0.009, 0.35], [0.0035, 0.0035, 0.003])
  }
  // A small crescent of uneven pebbles, following the curve of the cheeks.
  for (let i = -3; i <= 3; i++) {
    const x = 0.038 * i,
      y = 1.377 + i * i * 0.005 + i * 0.0015
    const z = 0.012 + 0.342 * Math.sqrt(1 - (x / 0.355) ** 2 - ((1.475 - y) / 0.34) ** 2)
    const w = 0.0118 + 0.0018 * Math.cos(i * 4)
    m.lump(0x43303a, [x, y, z], [w, w * 1.08, 0.011], [0, i, 0.4], 1)
  }
  const carrot = (t: number): Point => [-0.108 * t, 1.464 + 0.028 * t * t, 0.337 + 0.196 * t]
  for (let i = 0; i < 6; i++) {
    const r = 0.05 - 0.0078 * i
    m.rod(i % 2 ? 0xff902e : 0xf78424, carrot(i / 6), carrot((i + 1) / 6), r, r - 0.006, 14)
  }
  return m
}

function body() {
  const m = new SnowModel(true)
  m.packed([0, 0.932, 0], [0.449, 0.394, 0.436])
  // One outstretched twig and a mitten raised to the arriving train.
  for (const s of [-1, 1]) {
    const fork: Point = [s * 0.617, 1.057, 0.052]
    m.rod(bark, [s * 0.31, 0.91, 0], fork, 0.032, 0.023, 9)
    m.rod(bark, fork, [s * 0.79, s < 0 ? 1.329 : 1.246, 0.103], 0.024, 0.015, 8)
    m.rod(0x916243, fork, [s * 0.83, 1.096, 0.067], 0.014, 0.006)
    m.rod(bark, [s * 0.69, 1.07, 0.058], [s * 0.754, 1.023, 0.072], 0.013, 0.004)
    m.orb(snow, [s * 0.67, 1.085, 0.051], [0.075, 0.013, 0.02], 0.14 * s)
  }
  m.rod(bark, [0.744, 1.19, 0.09], [0.887, 1.235, 0.084], 0.012, 0.005)
  for (let i = 0; i < 3; i++) {
    m.lump(
      i === 1 ? wool : 0xec4e2b,
      [0.87 + i * 0.017, 1.232 + 0.019 * (i % 2), 0.088],
      [0.014, 0.016, 0.014],
      undefined,
      1,
    )
  }
  m.orb(snow, [0.887, 1.263, 0.086], [0.026, 0.009, 0.017])
  m.orb(wool, [-0.816, 1.369, 0.112], [0.091, 0.128, 0.069], 0.46)
  m.orb(berry, [-0.732, 1.368, 0.13], [0.044, 0.075, 0.047], -0.35)
  m.tube(berry, [-0.765, 1.276, 0.096], 0.082, 0.077, 0.079, 22, [0, 0, 0.52])
  m.tube(cream, [-0.766, 1.276, 0.097], 0.083, 0.083, 0.028, 22, [0, 0, 0.52])
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3
    m.rod(
      cream,
      [-0.816 - 0.038 * Math.sin(a), 1.384 - 0.038 * Math.cos(a), 0.178],
      [-0.816 + 0.038 * Math.sin(a), 1.384 + 0.038 * Math.cos(a), 0.178],
      0.005,
    )
  }
  // Wooden coat buttons with contrasting thread through the holes.
  for (const [x, y, z] of [
    [-0.031, 1.013, 0.428],
    [-0.05, 0.852, 0.431],
  ]) {
    m.orb(0x503130, [x, y, z], [0.043, 0.043, 0.021])
    m.orb(0x976443, [x, y, z + 0.012], [0.034, 0.034, 0.013])
    for (const s of [-1, 1])
      m.rod(cream, [x - 0.012, y - 0.009 * s, z + 0.025], [x + 0.012, y + 0.009 * s, z + 0.025], 0.0035)
  }
  return m
}

function winterClothes() {
  const m = new SnowModel(true),
    rnd = random(758)
  // Rounded ribbing and a folded edge on the slouching cap.
  const cap = (a: number, r: number, h: number): Point => [
    r * Math.sin(a) - 0.126 * h - 0.94 * h * h,
    1.669 + h + 0.128 * r * Math.sin(a),
    r * Math.cos(a) + 0.008,
  ]
  m.patch(
    132,
    25,
    (u, v) => {
      const a = tau * u
      const r = (0.306 + 0.004 * Math.cos(33 * a + v)) * Math.cos(v * 1.57)
      return [cap(a, r, 0.286 * Math.sin(v * 1.57)), 0xd44446]
    },
    true,
  )
  m.patch(
    176,
    16,
    (u, v) => {
      const a = tau * u
      const r = 0.337 + 0.003 * Math.cos(44 * a) - 0.019 * (2 * v - 1) ** 8
      return [cap(a, r, (v - 0.5) * 0.134), berry]
    },
    true,
  )
  for (const sign of [-1, 1]) {
    const row: Point[] = []
    for (let i = 0; i < 88; i++) row.push(cap((tau * i) / 88, 0.338, sign * 0.046))
    m.curve(0xffc87d, row, 0.007, 112, true)
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    const stitch = (da: number, y: number) => cap(a + da, 0.341, y)
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) m.rod(cream, stitch(0, 0.026 * s), stitch(0.084 * k, 0), 0.005)
    }
    m.orb(cream, stitch(0.173, 0), [0.009, 0.009, 0.009])
  }
  const pom: Point = [-0.159, 1.978, 0.014]
  m.orb(cream, pom, [0.093, 0.092, 0.09])
  for (let i = 0; i < 55; i++) {
    const h = 1 - (2 * i) / 55,
      r = 0.082 * Math.sqrt(1 - h * h),
      w = 0.016 + 0.018 * rnd()
    m.lump(
      i % 3 ? 0xffefd2 : cream,
      [pom[0] + r * Math.cos(i * 2.4), pom[1] + h * 0.081, pom[2] + r * Math.sin(i * 2.4)],
      [w, w, w],
      undefined,
      1,
    )
  }

  // Wrap the scarf twice. Each end falls over the belly, clear of the buttons.
  for (const lower of [true, false]) {
    m.patch(
      104,
      20,
      (u, v) => {
        const a = tau * u,
          b = (v - 0.5) * tau
        const r = (lower ? 0.342 : 0.322) + 0.053 * Math.cos(b)
        const y = (lower ? 1.171 : 1.242) + Math.sin(b) * 0.067 + Math.sin(a) * 0.032 * (lower ? -1 : 1)
        return [[r * Math.sin(a), y, r * Math.cos(a)], lower ? berry : wool]
      },
      true,
    )
  }
  for (const long of [false, true]) {
    const end = (a: number, t: number, scale = 1): Point => {
      const w = scale * Math.sin(a) * (long ? 0.079 : 0.066)
      return [
        (long ? 0.117 : 0.206) + (long ? 0.082 : 0.225) * t + w + 0.026 * Math.sin(t * 5),
        1.238 - t * (long ? 0.59 : 0.46) + w * (long ? 0.17 : 0.29),
        (long ? 0.351 : 0.284) +
          (long ? 0.132 : 0.068) * smooth(0, 0.48, t) +
          scale * Math.cos(a) * 0.032 -
          w * 0.44 +
          0.021 * Math.sin(t * t * 8),
      ]
    }
    m.patch(
      24,
      32,
      (u, v) => {
        const i = Math.round(v * 32)
        const tint = i === 24 || i === 25 || i === 28 || i === 29 ? cream : long ? wool : berry
        return [end(-tau * u, v), tint]
      },
      true,
    )
    m.patch(24, 1, (u, v) => [end(-tau * u, 1, 1 - v), berry], true)
    for (let i = -4; i <= 4; i++) {
      const p = end(Math.asin(i * 0.22), 1)
      m.rod(
        i % 3 ? berry : wool,
        p,
        [p[0] + 0.021 + rnd() * 0.021, p[1] - 0.051 - rnd() * 0.026, p[2] + 0.012],
        0.009,
        0.006,
      )
    }
  }
  m.orb(wool, [0.145, 1.205, 0.323], [0.118, 0.089, 0.105], 0.35)
  return m
}

// Local coordinates keep the yarn and the snow grain attached while a layer settles.
function snowMaterial(wind?: { value: number }) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    const common = 'varying vec3 localPoint;\n'
    if (wind) shader.uniforms.breeze = wind
    shader.vertexShader =
      common +
      (wind ? 'uniform float breeze;\n' : '') +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        localPoint = position;
        ${
          wind
            ? `
          float loose = 1. - smoothstep(.56,1.15,position.y);
          transformed.x += .049 * loose * sin(breeze*1.9+position.y*4.);
          transformed.z += .025 * loose * cos(breeze*1.9+position.x*6.);
        `
            : ''
        }
      `,
      )
    shader.fragmentShader =
      common +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float detail=1.-smoothstep(.003,.014,length(fwidth(localPoint)));
      vec3 p=floor(localPoint*460.);
      p = fract(p*vec3(.1031,.1030,.0973));
      p += dot(p,p.yzx+33.33);
      float grain=fract((p.x+p.y)*p.z)-.5;
      float stitch = sin(localPoint.x*580.+localPoint.z*420.+1.3*sin(localPoint.y*380.));
      float yarn=1.-step(diffuseColor.r*.51,diffuseColor.g);
      diffuseColor.rgb *= 1.0+detail*(.14*grain+.09*yarn*stitch);
    `,
      )
  }
  material.customProgramCacheKey = () => (wind ? 'snowman-knit' : 'snowman-packed')
  return material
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
          for (let k = 0; k < 4; k++) {
            const a = k * 2.15 + 0.3
            const pos: Point = [0.015 * Math.sin(a), -0.008 - k * 0.006, 0.015 * Math.cos(a)]
            m.rod(bark, [0, -0.004, 0], pos, 0.0022, 0.0018, 3)
            m.bead(k % 2 ? 0xd93824 : 0xb0211c, pos, [0.012, 0.013, 0.012], undefined, 0, 0.14)
          }
          m.bead(snow, [0, 0.009, 0], [0.032, 0.012, 0.028], undefined, 1, 0.08)
        })
      }
    })
  }
}

export function buildSnowman(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const group = new T.Group()
  group.name = 'station-snowman'
  group.position.set(...snowmanPos)
  group.rotation.y = snowmanYaw
  scene.add(group)
  colliders.circle(snowmanPos[0], snowmanPos[2], 0.79)

  const base = new SnowModel(true)
  base.packed([0, 0.329, 0], [0.556, 0.48, 0.552])
  base.orb(snow, [-0.44, 0.11, 0.36], [0.17, 0.16, 0.17])
  base.orb(snow, [-0.59, 0.058, 0.52], [0.105, 0.098, 0.104])
  // A red shovel and a storm lamp make the spot easy to find before the first snowfall.
  base.box(wool, [-0.7, 0.052, 0], [0.29, 0.37, 0.046], [0.15, 0, 0.18])
  base.rod(oak, [-0.72, 0.17, 0.022], [-0.838, 0.8, 0.105], 0.024)
  for (const s of [-1, 1]) {
    base.rod(wool, [-0.835, 0.78, 0.105], [-0.862 + 0.089 * s, 0.92, 0.125], 0.016)
  }
  base.rod(wool, [-0.96, 0.92, 0.125], [-0.764, 0.92, 0.125], 0.025)
  base.rod(iron, [-0.72, 0.17, 0.022], [-0.739, 0.273, 0.035], 0.032, 0.029)
  for (const dx of [-0.09, 0, 0.09]) {
    base.rod(0xe24636, [-0.677 + dx, 0, 0.024], [-0.712 + dx, 0.193, 0.051], 0.009)
  }
  const lamp: Point = [0.81, 0.51, 0.46]
  const light = new T.PointLight(0xffbf76, 0, 4.5)
  light.position.set(lamp[0], lamp[1] + 0.15, lamp[2] + 0.24)
  const lens = new Model(true)
  lens.tube(cream, lamp, 0.09, 0.092, 0.215, 20)
  lens.build(group, false, new T.MeshBasicMaterial({ color: 0xffe6a3 }))
  const glow = haloDots(lamp, 1.45, 0xffb565)
  group.add(light, glow)
  base.at(lamp, 0, () => {
    base.tube(bark, [0, -0.32, 0], 0.185, 0.21, 0.39, 18)
    base.tube(iron, [0, -0.124, 0], 0.115, 0.13, 0.06, 18)
    base.tube(iron, [0, 0.14, 0], 0.055, 0.136, 0.093, 18)
    base.tube(brass, [0, -0.09, 0], 0.11, 0.107, 0.01, 24)
    base.tube(brass, [0, 0.107, 0], 0.137, 0.136, 0.012, 24)
    base.curve(
      iron,
      [
        [-0.1, 0.14, 0],
        [-0.102, 0.235, 0],
        [0, 0.318, 0],
        [0.102, 0.235, 0],
        [0.1, 0.14, 0],
      ],
      0.009,
    )
    base.tube(brass, [0, 0.193, 0], 0.033, 0.033, 0.032)
    for (const s of [-1, 1]) base.tube(iron, [0.093 * s, 0, 0], 0.01, 0.01, 0.23)
  })
  for (const dx of [-0.8, lamp[0]]) {
    const p = group.localToWorld(new T.Vector3(dx, 0, dx < 0 ? 0 : lamp[2]))
    colliders.circle(p.x, p.z, 0.36)
  }
  addSnowEdges(base, group)
  const packed = snowMaterial(),
    wind = { value: 0 }
  base.build(group, true, packed)
  const pieces = [
    body().build(group, true, packed),
    head().build(group, true, packed),
    winterClothes().build(group, true, snowMaterial(wind)),
  ]
  const anchors = [0.73, 1.18, 1.34]
  pieces.forEach((piece, i) => {
    piece.name = ['snowman-coat-buttons', 'snowman-smile', 'snowman-knit'][i]
    piece.visible = false
  })

  const labels = ['堆个雪人', '给雪人做张笑脸', '围上围巾，戴好绒帽', '重新滚个雪球']
  const captions = ['雪球滚得圆滚滚的', '胡萝卜鼻子，石子儿的笑脸', '这下耳朵也暖和了', '又有一捧新雪']
  let stage = 0
  const progress = [0, 0, 0]
  interactions.add({
    point: group.position.clone().add(new T.Vector3(0, 0.84, 0)),
    radius: 0.94,
    range: 3.25,
    label: () => labels[stage],
    use: () => {
      const text = captions[stage]
      stage = (stage + 1) % labels.length
      return { kind: 'toast', stamp: stage === 3 ? 'snowman' : undefined, text, sound: { kind: 'snow' } }
    },
  })
  return (dt: number, night: number) => {
    wind.value += dt
    light.intensity = 0.18 + night * 1.18
    glow.material.opacity = 0.26 + night * 0.49
    // Each new layer settles in place. The reverse motion folds it back into the drift.
    pieces.forEach((piece, i) => {
      const adding = i < stage
      const p = (progress[i] = T.MathUtils.clamp(progress[i] + dt * (adding ? 2.2 : -2.7), 0, 1))
      piece.visible = p > 0
      if (!piece.visible) return
      const t = T.MathUtils.smootherstep(p, 0, 1)
      const bounce = Math.sin(t * Math.PI)
      const scale = 0.001 + t * 0.999
      piece.scale.set(scale * (1 + 0.035 * bounce), scale * (1 - 0.06 * bounce), scale)
      piece.position.y = (1 - piece.scale.y) * anchors[i] + bounce * (i === 2 ? 0.13 : 0.075)
      piece.rotation.z = (i === 1 ? -0.054 : 0) * t + 0.096 * bounce * (i === 1 ? 1 : -1)
      piece.position.x = Math.sin(piece.rotation.z) * piece.scale.y * anchors[i]
    })
  }
}
