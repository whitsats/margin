import * as T from 'three'
import { Model, brass, iron, bark, oak, type Point } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { random, smooth } from '../../core/shapes'
import type { Tabletop } from './pastimes'
import type { Site } from './site'

const snow = 0xf3f9ff
const center = 1.19,
  radius = 0.414

function pedestal(site: Site) {
  const stand = new CraftModel({ woods: new Set([oak, bark, 0x8a4730]) })
  site.foot(0, 0, 0.719, 0.58)
  stand.lathe(
    bark,
    [0, 0, 0],
    [
      [0.365, -0.27],
      [0.34, 0.62],
      [0.418, 0.672],
      [0.418, 0.734],
      [0, 0.734],
    ],
    28,
  )
  for (const y of [0.34, 0.626, 0.724])
    stand.tube(
      brass,
      [0, y, 0],
      y < 0.4 ? 0.36 : y < 0.7 ? 0.367 : 0.424,
      y < 0.4 ? 0.36 : y < 0.7 ? 0.367 : 0.424,
      0.019,
      32,
    )
  stand.lathe(
    0x8a4730,
    [0, 0.734, 0],
    [
      [0.324, 0],
      [0.352, 0.024],
      [0.35, 0.053],
      [0.311, 0.083],
      [0.291, 0.18],
      [0, 0.18],
    ],
    48,
  )
  stand.tube(0x225257, [0, 0.848, 0], 0.307, 0.324, 0.077, 48)
  for (const y of [0.809, 0.888, 0.914])
    stand.tube(brass, [0, y, 0], y < 0.85 ? 0.331 : 0.322, y < 0.85 ? 0.331 : 0.322, 0.013, 48)
  for (let j = 0; j < 32; j++) {
    const a = (j * Math.PI) / 16
    stand.at([0.318 * Math.sin(a), 0.847, 0.318 * Math.cos(a)], a, () => {
      for (let k = 0; k < 3; k++) {
        const dx = 0.022 * Math.sin((k * Math.PI) / 3),
          dy = 0.022 * Math.cos((k * Math.PI) / 3)
        stand.rod(brass, [-dx, -dy, 0.002], [dx, dy, 0.002], 0.0024)
      }
    })
  }
  stand.mount(site.frame)
}

function chalet(diorama: T.Group) {
  // The timber, frames and lit glass share one local origin and rotation.
  const house = new T.Group()
  house.name = 'globe-chalet'
  house.position.set(-0.028, -0.19, -0.064)
  house.rotation.y = -0.28
  diorama.add(house)
  const model = new Model(true),
    light = new Model(true)
  for (let i = 0; i < 9; i++)
    model.box(i % 2 ? 0xaa472f : 0xcb6243, [0, 0.009 + 0.018 * i, 0], [0.204, 0.019, 0.156])
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) model.box(0x60332b, [side * 0.095, 0.072, end * 0.077], [0.016, 0.177, 0.016])
    for (const x of [-0.062, 0.062]) {
      model.box(bark, [x, 0.086, side * 0.079], [0.059, 0.067, 0.013])
      for (const s of [-1, 1])
        for (const v of [-1, 1])
          light.box(0xffcf68, [x + s * 0.011, 0.086 + 0.014 * v, side * 0.087], [0.019, 0.024, 0.004])
      model.box(snow, [x, 0.051, side * 0.084], [0.065, 0.008, 0.019])
    }
    const roof: Point = [side * 0.64, 0, 0]
    model.box(iron, [0, 0.194, 0.057 * side], [0.257, 0.019, 0.152], roof)
    model.box(snow, [0, 0.208, 0.057 * side], [0.261, 0.02, 0.154], roof)
    for (let i = 0; i < 11; i++)
      model.lump(
        snow,
        [0.023 * i - 0.115, 0.163, 0.117 * side],
        [0.016, 0.011 + 0.005 * Math.sin(i * 3), 0.014],
        undefined,
        1,
      )
    for (let i = 0; i < 5; i++)
      model.box(bark, [side * 0.1, 0.154 + 0.016 * i, 0], [0.008, 0.016, 0.161 - 0.032 * i])
  }
  model.box(bark, [0.067, 0.234, -0.04], [0.038, 0.093, 0.043])
  model.box(snow, [0.067, 0.281, -0.04], [0.045, 0.012, 0.052])
  // Ridge beam & scalloped timber fascia trim under the snowy eaves.
  model.box(bark, [0, 0.251, 0], [0.264, 0.014, 0.016])
  model.box(snow, [0, 0.262, 0], [0.262, 0.011, 0.022])
  // Front door with tiny winter evergreen wreath & red bow.
  model.box(0x204f52, [0, 0.053, 0.08], [0.049, 0.112, 0.011])
  model.bead(brass, [0.013, 0.064, 0.089], [0.004, 0.004, 0.004], undefined, 0, 0.08)
  model.curve(
    0x275d49,
    Array.from({ length: 10 }, (_, k) => {
      const a = (k * Math.PI) / 5
      return [Math.sin(a) * 0.013, 0.082 + Math.cos(a) * 0.013, 0.088]
    }),
    0.0038,
    14,
    true,
  )
  model.bead(0xc83226, [0, 0.095, 0.091], [0.0045, 0.0035, 0.0035], undefined, 0, 0.08)
  model.box(snow, [0, 0.008, 0.097], [0.069, 0.017, 0.046])
  const wood = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x482311, emissiveIntensity: 0 })
  model.build(house, false, wood).name = 'chalet-timber'
  const material = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffac3c })
  light.build(house, false, material).name = 'chalet-windows'
  return { material, wood }
}

/** Miniature handcrafted spruce with drooping radial bough fronds & soft snow tufts (no geometric cones). */
function miniSpruce(model: Model, x: number, z: number, h: number, seed: number) {
  const rng = random(seed)
  model.rod(bark, [x, -0.236, z], [x, -0.23 + h * 0.88, z], h * 0.046, h * 0.01, 7)
  const whorls = 5
  const a0 = rng() * Math.PI * 2
  const greens = [0x1c4b44, 0x245c52, 0x2d6859]
  for (let w = 0; w < whorls; w++) {
    const f = w / (whorls - 1)
    const wy = -0.228 + h * (0.24 + f * 0.6)
    const spread = h * (0.285 * (1 - f * 0.68) + 0.035)
    const droop = spread * (0.28 + (1 - f) * 0.14)
    const boughs = w === whorls - 1 ? 5 : 7
    model.bead(greens[0], [x, wy - droop * 0.12, z], [spread * 0.48, h * 0.075, spread * 0.48], undefined, 0, 0.22)
    for (let j = 0; j < boughs; j++) {
      const a = a0 + (j * Math.PI * 2) / boughs + w * 0.72 + (rng() - 0.5) * 0.22
      const len = spread * (0.86 + rng() * 0.26)
      const width = len * 0.44
      const cos = Math.cos(a),
        sin = Math.sin(a)
      const px = -sin,
        pz = cos
      const root: Point = [x, wy + h * 0.025, z]
      const mid: Point = [x + cos * len * 0.54, wy - droop * 0.24, z + sin * len * 0.54]
      const tip: Point = [x + cos * len, wy - droop * (0.84 + rng() * 0.25), z + sin * len]
      const left: Point = [mid[0] + px * width, mid[1] - droop * 0.18, mid[2] + pz * width]
      const right: Point = [mid[0] - px * width, mid[1] - droop * 0.18, mid[2] - pz * width]
      const ridge: Point = [mid[0], mid[1] + h * (0.042 - f * 0.012), mid[2]]
      const belly: Point = [mid[0], mid[1] - h * 0.026, mid[2]]
      const topC = greens[(w + j) % greens.length]
      const botC = greens[0]
      model.face(topC, root, left, ridge)
      model.face(topC, root, ridge, right)
      model.face(topC, ridge, left, tip)
      model.face(topC, ridge, tip, right)
      model.face(botC, root, belly, left)
      model.face(botC, root, right, belly)
      model.face(botC, belly, tip, left)
      model.face(botC, belly, right, tip)
      // Soft rounded snow tuft clinging along each drooping bough.
      const lift = h * (0.026 + (1 - f) * 0.012)
      model.bead(
        snow,
        [mid[0] + cos * len * 0.08, ridge[1] + lift * 0.45, mid[2] + sin * len * 0.08],
        [width * 0.72, lift * 0.95, len * 0.42],
        [0.24, Math.atan2(cos, sin), 0],
        0,
        0.1,
      )
    }
  }
  // Feathered top leader tuft with a soft snow crown instead of a needle-sharp cone tip.
  model.bead(greens[2], [x, -0.228 + h * 0.92, z], [h * 0.068, h * 0.11, h * 0.068], undefined, 0, 0.2)
  model.bead(snow, [x, -0.228 + h * 0.975, z], [h * 0.056, h * 0.068, h * 0.056], undefined, 0, 0.1)
}

function village(diorama: T.Group) {
  const { material, wood } = chalet(diorama)
  const model = new Model(true)
  model.tube(snow, [0, -0.255, 0], 0.336, 0.304, 0.054, 60)
  model.lump(snow, [0, -0.228, -0.047], [0.227, 0.058, 0.19], undefined, 2)
  for (const [idx, [x, z, h]] of (
    [
      [0.184, -0.033, 0.294],
      [-0.19, -0.061, 0.23],
      [0.14, -0.153, 0.18],
      [-0.128, 0.074, 0.148],
      [0.126, 0.107, 0.164],
    ] as const
  ).entries()) {
    miniSpruce(model, x, z, h, 911 + idx * 37)
  }
  for (const r of [0.26, 0.286])
    model.lathe(
      iron,
      [0, -0.226, 0],
      [
        [r, 0],
        [r, 0.005],
        [r + 0.005, 0.005],
        [r + 0.005, 0],
      ],
      72,
    )
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    model.box(bark, [0.274 * Math.sin(a), -0.226, 0.274 * Math.cos(a)], [0.012, 0.003, 0.049], [0, a, 0])
  }
  model.build(diorama, false)
  const train = new T.Group()
  train.name = 'globe-train'
  diorama.add(train)
  const cars = new Model(true),
    lights = new Model(true)
  for (let i = 0; i < 3; i++) {
    const a = -i * 0.416
    const at: Point = [Math.sin(a) * 0.274, -0.211, Math.cos(a) * 0.274]
    cars.at(at, a, () => {
      cars.box(iron, [0, 0.01, 0], [0.108, 0.009, 0.042])
      for (const x of [-0.033, 0.033]) {
        cars.rod(0x402a21, [x, 0, -0.021], [x, 0, 0.021], 0.01, 0.01, 10)
        cars.rod(brass, [x, 0, -0.022], [x, 0, 0.022], 0.004, 0.004, 8)
      }
      if (i) {
        cars.box(0x167978, [0, 0.03, 0], [0.097, 0.037, 0.041])
        cars.box(0xd49641, [0, 0.017, 0], [0.098, 0.004, 0.043])
        cars.box(snow, [0, 0.051, 0], [0.103, 0.009, 0.049])
      } else {
        cars.box(0xb72c23, [-0.025, 0.033, 0], [0.047, 0.046, 0.042])
        cars.box(snow, [-0.025, 0.058, 0], [0.053, 0.008, 0.048])
        cars.rod(0xdf3921, [0, 0.03, 0], [0.048, 0.03, 0], 0.017, 0.017, 12)
        cars.rod(brass, [0.039, 0.03, 0], [0.043, 0.03, 0], 0.018, 0.018, 12)
        cars.tube(iron, [0.025, 0.053, 0], 0.01, 0.006, 0.016, 10)
        cars.tube(brass, [0.025, 0.062, 0], 0.011, 0.011, 0.004, 10)
      }
    })
    lights.at(at, a, () => {
      for (const s of [-1, 1])
        for (let j = 0; j < (i ? 4 : 2); j++)
          lights.box(0xffda84, [0.021 * j - 0.033, i ? 0.034 : 0.04, 0.021 * s], [0.014, 0.016, 0.002])
      if (!i) lights.lump(0xffefb0, [0.049, 0.03, 0], [0.006, 0.007, 0.007], undefined, 2)
    })
  }
  cars.build(train, false)
  lights.build(train, false, new T.MeshBasicMaterial({ vertexColors: true })).name = 'globe-train-lights'
  return { material, wood, train }
}

export function snowGlobe(site: Site): Tabletop {
  pedestal(site)
  const mount = new T.Group()
  mount.position.y = center
  site.frame.add(mount)
  const villageGroup = new T.Group()
  mount.add(villageGroup)
  villageGroup.name = 'winter-village'
  const { material, wood, train } = village(villageGroup)
  const lens = new T.Mesh(
    new T.SphereGeometry(radius, 56, 32),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 n,eye;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec3 n,eye;
      void main(){
        vec3 normal=normalize(n);
        float rim=pow(1.-max(0.,dot(normal,normalize(eye))),2.);
        vec2 q=normal.xy;
        float glint=pow(max(dot(normal,normalize(vec3(-.47,.56,.73))),0.),86.);
        float line=smoothstep(.62,.69,length(q))*smoothstep(-.78,-.73,-length(q))*smoothstep(.39,.58,q.y);
        gl_FragColor=vec4(mix(vec3(.37,.69,.9),vec3(.99),glint+line),.059+.59*rim+.73*glint+.27*line);
        #include <colorspace_fragment>
      }`,
    }),
  )
  lens.renderOrder = 8
  mount.add(lens)
  const rng = random(455),
    count = 416
  const flakes = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xf6fcff }),
    count,
  )
  flakes.name = 'globe-snow'
  flakes.boundingSphere = new T.Sphere(new T.Vector3(), radius)
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mount.add(flakes)
  const seeds = Array.from({ length: count }, () => ({
    a: rng() * 6.28,
    r: Math.sqrt(rng()) * 0.302,
    h: rng(),
    speed: 0.7 + rng(),
    size: 0.0022 + 0.003 * rng(),
  }))
  const matrix = new T.Matrix4()
  let age = 9,
    turn = 0,
    previous = 0,
    drag = false,
    windows = true
  const shake = () => {
    age = 0
  }
  return {
    label: '摇一摇雪景球',
    exit: '放回雪景球',
    focus: center,
    eye: [0, 1.35, 0.935],
    pitch: -0.202,
    hint: '轻点飘雪，左右拖动转一转小镇',
    extra: {
      label: '开关窗灯',
      use() {
        windows = !windows
        return { kind: 'toast', text: windows ? '小屋亮起了暖灯' : '窗里的灯熄了', sound: { kind: 'clack' } }
      },
    },
    cancel() {
      drag = false
      turn = 0
    },
    gesture(phase, ray) {
      const x = Math.atan2(ray.direction.x, -ray.direction.z)
      if (phase === 'start') {
        if (ray.distanceSqToPoint(mount.position) > radius ** 2) return
        previous = x
        drag = true
        turn = 0
        shake()
        return { sound: { kind: 'snow' } }
      }
      if (!drag) return
      const delta = T.MathUtils.clamp(x - previous, -0.5, 0.5)
      villageGroup.rotation.y += delta * 2.9
      if (Math.abs(delta) > 0.001) turn = T.MathUtils.clamp(delta * 39, -2, 2)
      previous = x
      if (phase === 'end') drag = false
    },
    update(dt, t, night) {
      age += dt
      if (!drag) {
        villageGroup.rotation.y += turn * dt
        turn *= Math.exp(-dt * 2.75)
      }
      train.rotation.y = t * 0.53 + 3.49
      material.emissiveIntensity = T.MathUtils.damp(
        material.emissiveIntensity,
        windows ? 1.01 + night * 0.74 : 0,
        6,
        dt,
      )
      material.color.setScalar(windows ? 1 : 0.07)
      wood.emissiveIntensity = material.emissiveIntensity * 0.14
      mount.rotation.z = 0.094 * Math.sin(age * 20) * Math.exp(-age * 3.6)
      flakes.visible = age < 7
      if (!flakes.visible) return
      for (let i = 0; i < count; i++) {
        const { r, a, h, speed, size } = seeds[i]
        const swirl = age * speed
        const angle = a + 1.19 * Math.min(1, swirl * 1.3) + 0.113 * Math.sin(4 * swirl + a)
        const rise = smooth(0, 0.45 + h * 0.19, age) * (1 - smooth(0.53, 4.6 / speed, age))
        const top = Math.sqrt(0.403 ** 2 - r * r)
        const y = -0.222 + rise * (0.21 + top) * (0.27 + 0.73 * h)
        const scale = size * (0.68 + 0.31 * Math.cos(4 * t + a))
        matrix.makeScale(scale, scale, scale).setPosition(r * Math.sin(angle), y, r * Math.cos(angle))
        flakes.setMatrixAt(i, matrix)
      }
      flakes.instanceMatrix.needsUpdate = true
    },
  }
}
