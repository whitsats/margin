import * as T from 'three'
import { Model, bark, brass, iron, oak, pine, type Point } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { smooth } from '../../core/shapes'
import type { Site } from './site'
import type { Tabletop } from './pastimes'

const surface = 0.627
const radius = 0.754

function tub(site: Site) {
  const wood = new CraftModel({ woods: new Set([bark, oak, pine, 0x965739]) })
  const sides = 36
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2
    const u = Math.sin(a),
      v = Math.cos(a)
    wood.box(i % 2 ? oak : 0x965739, [u * 0.774, 0.331, v * 0.774], [0.137, 0.733, 0.054], [-0.073, a, 0])
    wood.box(pine, [u * 0.8, 0.696, v * 0.8], [0.14, 0.027, 0.067], [0, a, 0])
    if (i % 3 === 0)
      for (const y of [0.106, 0.54]) {
        const d = 0.784 + y * 0.073
        wood.lump(brass, [u * d, y, v * d], [0.013, 0.013, 0.013], undefined, 1)
      }
  }
  for (const y of [0.106, 0.54]) {
    const r = 0.783 + y * 0.073
    wood.lathe(
      iron,
      [0, y, 0],
      [
        [r - 0.008, -0.039],
        [r + 0.003, -0.038],
        [r + 0.007, 0.037],
        [r, 0.04],
      ],
      sides,
    )
  }
  for (const s of [-1, 1]) {
    const handle: Point[] = []
    for (let i = 0; i <= 12; i++) {
      const a = (Math.PI * i) / 12
      handle.push([s * (0.815 + 0.091 * Math.sin(a)), 0.507 - 0.15 * Math.sin(a), 0.13 * Math.cos(a)])
    }
    wood.curve(0xd8ac67, handle, 0.018, 20)
  }
  wood.mount(site.frame)
  site.foot(0, 0, 1.04, 0.94)
}

function sailboat() {
  const m = new Model(true),
    boat = new T.Group()
  boat.name = 'pond-sailer'
  // Port and starboard share the keel. The prow points along local +Z.
  m.patch(
    26,
    10,
    (u, v) => {
      const a = u * Math.PI * 2
      const z = 0.187 * Math.cos(a)
      const w = (0.054 + 0.031 * v) * (1 - 0.46 * Math.cos(a))
      return [
        [w * Math.sin(a), -0.032 + 0.091 * v + 0.013 * Math.cos(a) ** 4, z * (0.78 + 0.22 * v)],
        v > 0.79 ? 0xffecd0 : 0xa12f22,
      ]
    },
    true,
  )
  m.patch(
    26,
    5,
    (u, v) => {
      const a = u * Math.PI * 2
      return [
        [
          0.085 * Math.sin(a) * (1 - 0.46 * Math.cos(a)) * (1 - v),
          0.059 + 0.013 * Math.cos(a) ** 4 * (1 - v),
          0.187 * Math.cos(a) * (1 - v),
        ],
        0xe3a75e,
      ]
    },
    true,
  )
  m.box(0x147778, [0, 0.079, -0.057], [0.096, 0.046, 0.105])
  m.box(0xffe9bb, [0, 0.107, -0.057], [0.112, 0.014, 0.119])
  // Brass handrail on cabin roof, stern rudder & tiller, bowsprit & coiled deck rope.
  for (const s of [-1, 1]) {
    m.rod(brass, [0.04 * s, 0.121, -0.096], [0.04 * s, 0.121, -0.016], 0.0028, 0.0028, 6)
    for (const z of [-0.092, -0.02]) m.rod(brass, [0.04 * s, 0.113, z], [0.04 * s, 0.121, z], 0.0024, 0.0024, 6)
  }
  m.box(bark, [0, 0.02, -0.172], [0.009, 0.078, 0.036])
  m.rod(oak, [0, 0.068, -0.165], [0, 0.079, -0.112], 0.0045, 0.0035, 6)
  m.rod(oak, [0, 0.068, 0.14], [0, 0.078, 0.228], 0.0055, 0.0032, 8)
  m.curve(
    0xd8ac67,
    Array.from({ length: 18 }, (_, i) => {
      const a = i * 0.72,
        r = 0.008 + i * 0.0012
      return [0.034 + Math.cos(a) * r, 0.065, 0.088 + Math.sin(a) * r]
    }),
    0.0026,
    20,
  )
  m.rod(bark, [0, 0.05, 0.02], [0, 0.383, 0.02], 0.007, 0.004, 10)
  m.rod(oak, [0, 0.126, 0.026], [0, 0.126, -0.15], 0.0048, 0.004, 8)
  m.tube(brass, [0, 0.126, 0.02], 0.0085, 0.0085, 0.012, 10)
  m.bead(brass, [0, 0.384, 0.02], [0.009, 0.009, 0.009], undefined, 0, 0.1)
  m.face(0xe13a1c, [0, 0.381, 0.02], [0, 0.36, -0.056], [0, 0.342, 0.02])
  m.face(0xe13a1c, [0, 0.342, 0.02], [0, 0.36, -0.056], [0, 0.381, 0.02])
  for (const s of [-1, 1]) {
    m.rod(0xe8d9b7, [0, 0.34, 0.02], [0, 0.071, 0.168 * s], 0.0014)
    m.rod(0xe8d9b7, [0, 0.33, 0.02], [0.062 * s, 0.066, 0.015], 0.0013)
    for (let i = 0; i < 2; i++) {
      m.rod(brass, [0.047 * s, 0.083, -0.084 + 0.048 * i], [0.051 * s, 0.083, -0.084 + 0.048 * i], 0.01, 0.01, 10)
      m.rod(0x284e58, [0.049 * s, 0.083, -0.084 + 0.048 * i], [0.052 * s, 0.083, -0.084 + 0.048 * i], 0.0068, 0.0068, 10)
    }
  }
  m.build(boat, true, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
  const canvas = new Model(true)
  for (const side of [-1, 1]) {
    canvas.patch(10, 24, (u, v) => {
      const w = (side > 0 ? 0.121 : 0.164) * (1 - v)
      return [
        [
          0.038 * (1 - v) * Math.sin(u * Math.PI),
          0.134 + v * (side > 0 ? 0.177 : 0.209),
          0.02 + side * (0.007 + w * u),
        ],
        side === 1 || (v > 0.16 && v < 0.29) || (v > 0.39 && v < 0.47) ? 0xffffff : 0xfff0cc,
      ]
    })
  }
  const cloth = canvas.build(
    boat,
    false,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
  )
  const colors = cloth.geometry.getAttribute('color')
  const initial = Float32Array.from(colors.array)
  const tints = [0xe44127, 0x167eae, 0xf3ac12]
  let index = 0
  function paint() {
    const color = new T.Color(tints[index])
    for (let i = 0; i < colors.count; i++)
      if (initial[i * 3 + 2] > 0.98) colors.setXYZ(i, color.r, color.g, color.b)
    colors.needsUpdate = true
  }
  paint()
  return {
    boat,
    change() {
      index = (index + 1) % 3
      paint()
      return index
    },
  }
}

export function sailing(site: Site): Tabletop {
  tub(site)
  const { boat, change } = sailboat()
  const pos = new T.Vector2(-0.14, 0.04),
    speed = new T.Vector2(),
    goal = pos.clone()
  const surfaceMap = new T.MeshLambertMaterial({ color: 0xffffff })
  const mark = new T.Vector4(0, 0, 9, 0)
  const clock = { value: 0 },
    vessel = new T.Vector3()
  surfaceMap.onBeforeCompile = (shader) => {
    shader.uniforms.time = clock
    shader.uniforms.wake = { value: mark }
    shader.uniforms.boat = { value: vessel }
    shader.vertexShader =
      'varying vec2 waterPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwaterPoint=position.xy*vec2(1.,-1.);',
      )
    shader.fragmentShader =
      'varying vec2 waterPoint; uniform float time; uniform vec4 wake; uniform vec3 boat;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 p = waterPoint;
      float d=length(p-wake.xy)-wake.z*.64;
      float wave=cos(d*63.)*exp(-55.*d*d)*wake.w;
      vec2 uv=p+.024*sin(10.*p.yx+time)+.013*cos(14.*p+time*.63);
      float f=sin(27.*uv.y+1.7*sin(14.*uv.x+time)+time*1.54)+sin(17.*uv.x+time+sin(uv.y*23.));
      float gleam=smoothstep(1.45,1.98,f);
      vec3 water=mix(vec3(.018,.32,.38),vec3(.092,.67,.65),.54+.22*f+.24*wave);
      float fleck=smoothstep(.89,.99,sin(99.*uv.y+2.*sin(31.*uv.x-time)+time));
      water+=vec3(.42,.48,.42)*((.2+.65*fleck)*gleam+.84*max(0.,wave));
      vec2 q=p-boat.xy;
      vec2 keel=vec2(sin(boat.z),cos(boat.z));
      float hull=length(vec2(dot(q,keel)*.56, dot(q,vec2(keel.y,-keel.x))));
      water*=.6+.4*smoothstep(.048,.143,hull);
      water+=.26*(1.-smoothstep(.0,.008,abs(hull-.097-.006*f)))*(.5+.25*f);
      diffuseColor.rgb=water*(1.-.39*smoothstep(.698,.774,length(p)));
    `,
      )
  }
  const water = new T.Mesh(new T.CircleGeometry(0.775, 80), surfaceMap)
  water.rotation.x = -Math.PI / 2
  water.position.y = surface
  water.name = 'tub-water'
  site.frame.add(water, boat)
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -surface),
    hit = new T.Vector3()
  let dragging = false,
    heading = 1.21,
    tap = 0
  return {
    label: '拨动木桶里的小帆船',
    exit: '离开木桶',
    focus: 0.82,
    eye: [0, 1.84, 1.12],
    pitch: -0.83,
    minAspect: 0.96,
    extra: {
      label: '换一面帆',
      use() {
        const text = ['换上了朱红帆', '换上了海蓝帆', '换上了杏黄帆'][change()]
        return { kind: 'toast', text, sound: { kind: 'rustle' } }
      },
    },
    hint: '轻点水面，或拖动水流带着小船走',
    cancel() {
      dragging = false
    },
    gesture(phase, ray) {
      if (phase === 'start') dragging = false
      if (!ray.intersectPlane(plane, hit) || Math.hypot(hit.x, hit.z) > radius + 0.02) {
        if (phase === 'end') dragging = false
        return
      }
      if (phase === 'start') dragging = true
      if (!dragging) return
      goal.set(hit.x, hit.z).clampLength(0, 0.56)
      if (phase === 'start' || tap <= 0) {
        mark.set(hit.x, hit.z, 0, 1)
        tap = 0.27
      }
      if (phase === 'end') {
        speed.addScaledVector(goal.clone().sub(pos), 1.24).clampLength(0, 0.92)
        dragging = false
      }
      if (phase === 'start') return { sound: { kind: 'water' } }
    },
    update(dt, t) {
      clock.value = t
      tap -= dt
      mark.z += dt
      mark.w = 1 - smooth(0.25, 1.68, mark.z)
      if (dragging) {
        speed.x += (goal.x - pos.x) * dt * 19
        speed.y += (goal.y - pos.y) * dt * 19
      }
      speed.multiplyScalar(Math.exp(-dt * (dragging ? 5.3 : 1.58))).clampLength(0, 1)
      pos.addScaledVector(speed, dt)
      if (pos.lengthSq() > 0.566 ** 2) {
        pos.setLength(0.566)
        speed.addScaledVector(pos, (-1.43 * Math.max(0, speed.dot(pos))) / pos.lengthSq())
      }
      if (speed.lengthSq() > 0.0016) {
        const angle = Math.atan2(speed.x, speed.y) - heading
        heading += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 6))
      }
      boat.position.set(pos.x, surface + 0.007 * Math.sin(3 * t), pos.y)
      boat.rotation.set(0.037 * Math.cos(3 * t), heading, 0.06 * Math.sin(t * 2.3) + speed.x * 0.15, 'YXZ')
      vessel.set(pos.x, pos.y, heading)
    },
  }
}
