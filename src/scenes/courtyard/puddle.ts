import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { leaf } from '../../core/props'
import { ContactShadows } from '../../core/shade'
import { random, smooth } from '../../core/shapes'
import { buildMapleLeafGeo } from './maple'
import { ground, rainBasin } from './terrain'
import { GardenModel, stone, stoneLight } from './timber'

const { x, z } = rainBasin
const y = ground(x, z)
const waterY = y + 0.232
export const puddlePoint: [number, number, number] = [x, waterY, z]

const puddleLines = ['一圈水纹，推开一片枫叶', '叶尖又转回来了', '石头里还留着昨夜的雨']

// Shade the crests on the water itself so even an off-centre drop stops at the inner wall.
function rainwater() {
  const age = { value: 9 }
  const drop = { value: new T.Vector2() }
  const mat = new T.MeshPhongMaterial({
    color: 0x54807e,
    specular: 0xffedcc,
    shininess: 70,
    transparent: true,
    opacity: 0.62,
  })
  mat.onBeforeCompile = (shader) => {
    shader.defines = { ...shader.defines, USE_UV: '' }
    shader.uniforms.age = age
    shader.uniforms.drop = drop
    shader.fragmentShader =
      `
      uniform float age;
      uniform vec2 drop;
      float crest(float d, float t) {
        float k = clamp(t / 1.85, 0., 1.);
        float r = .43 * (1. - (1. - k) * (1. - k));
        float w = .003 + min(.007, fwidth(d));
        return (1. - smoothstep(0., w, abs(d-r))) * smoothstep(0., .12, t) * (1. - k);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 p = (vUv-.5)*vec2(.64,-.64);
      float d = length(p - drop);
      float wave = crest(d,age) + .66*crest(d,age-.27) + .42*crest(d,age-.56);
      float edge = smoothstep(.22,.31,length(p));
      float fresnel = 1.-max(0.,dot(normal,normalize(vViewPosition)));
      float light = clamp(dot(outgoingLight, vec3(1.1,1.9,.7)),.08,1.);
      outgoingLight += light * (vec3(.14,.24,.32)*(.34+fresnel) + vec3(.51,.67,.72)*wave);
      outgoingLight *= 1.-.58*edge;
      diffuseColor.a += .24*wave;
      #include <opaque_fragment>
    `,
      )
  }
  const mesh = new T.Mesh(new T.CircleGeometry(0.32, 48), mat)
  mesh.name = 'rain-basin-water'
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(...puddlePoint)
  return { mesh, age, drop }
}

export function buildCourtyardPuddle(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const group = new T.Group()
  group.name = 'courtyard-rain-basin'
  scene.add(group)
  const m = new GardenModel()
  const shade = new ContactShadows()
  const rng = random(441)
  // The foot is cut into the hill. The waterline and the inside of the rim stay level.
  const profile = [
    [0.54, -0.32],
    [0.57, 0.09],
    [0.51, 0.204],
    [0.438, 0.26],
    [0.366, 0.273],
    [0.306, 0.252],
    [0.28, 0.188],
    [0.225, 0.144],
    [0, 0.135],
  ]
  m.at([x, y, z], 0, () => {
    m.patch(
      44,
      profile.length - 1,
      (u, v) => {
        const a = u * Math.PI * 2
        const [r, h] = profile[Math.round(v * (profile.length - 1))]
        const w = smooth(0.31, 0.53, r)
        const radius = r * (1 + w * (0.07 * Math.cos(3 * a) + 0.046 * Math.sin(7 * a)))
        return [
          [Math.sin(a) * radius, h + 0.022 * w * Math.sin(5 * a), Math.cos(a) * radius],
          r < 0.3 ? 0x475858 : stone,
        ]
      },
      true,
      stone,
    )
    for (const [dx, dz, r] of [
      [-0.53, 0.26, 0.23],
      [0.49, -0.24, 0.19],
      [0.29, 0.48, 0.14],
      [-0.43, -0.4, 0.13],
    ]) {
      m.stone(stoneLight, [dx, ground(x + dx, z + dz) - y, dz], [r, r * 0.64, r * 0.87], rng() * 4)
    }
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = 0.068 * Math.sqrt(i)
      m.stone(i % 2 ? 0x636661 : 0x998978, [r * Math.cos(a), 0.152, r * Math.sin(a)], [0.049, 0.021, 0.033], a)
    }

    for (const centre of [0.22, 2.42, 4.14]) {
      for (let i = 0; i < 14; i++) {
        const a = centre + rng() - 0.5
        const r = 0.361 + 0.057 * rng(),
          s = 0.023 + rng() * 0.054
        m.lump(
          i % 3 ? 0x577439 : 0x849446,
          [Math.sin(a) * r, 0.263, Math.cos(a) * r],
          [s, 0.014 + s * 0.19, s * 0.7],
          [0, a, 0],
          1,
        )
      }
    }
    for (let i = 0; i < 16; i++) {
      const dx = -0.63 + 0.13 * rng(),
        dz = -0.19 + 0.32 * rng()
      leaf(
        m,
        i % 2 ? 0x72853c : 0x5d7631,
        [dx, ground(x + dx, z + dz) - y, dz],
        rng() * 6.28,
        0.11 + rng() * 0.18,
        0.11 + rng() * 0.16,
        0.03,
      )
    }
  })
  m.mount(group)
  colliders.circle(x, z, 0.73)
  shade.foot([x, y, z], 0.57, 0.54, 0.19, 0.44, 0, true, ground)
  shade.mount(group, 'puddle-shadow')

  const water = rainwater()
  const maple = buildMapleLeafGeo()
  const floatLeaf = new T.Mesh(
    maple,
    new T.MeshLambertMaterial({ color: 0xd4481f, side: T.DoubleSide, vertexColors: true }),
  )
  floatLeaf.name = 'rain-basin-leaf'
  floatLeaf.scale.set(1, 0.42, 1)
  const amber = new T.Mesh(
    maple,
    new T.MeshLambertMaterial({ color: 0xeb942c, side: T.DoubleSide, vertexColors: true }),
  )
  amber.position.set(x + 0.378, y + 0.273, z - 0.075)
  amber.rotation.y = 0.15
  amber.scale.setScalar(0.84)
  group.add(water.mesh, floatLeaf, amber)

  let line = 0
  let nextDrop = 4.5
  let strength = 0
  interactions.add({
    point: new T.Vector3(...puddlePoint),
    range: 3.3,
    radius: 0.64,
    when: () => water.age.value > 0.48 || strength < 1,
    label: () => '轻触苔石水洼',
    use: (eye) => {
      water.drop.value
        .set(eye.x - x, eye.z - z)
        .normalize()
        .multiplyScalar(0.085)
      water.age.value = 0
      strength = 1
      nextDrop = 6.5
      return { kind: 'toast', stamp: 'maple', text: puddleLines[line++ % puddleLines.length], sound: { kind: 'water' } }
    },
  })
  return (dt: number, time: number) => {
    nextDrop -= dt
    water.age.value = Math.min(3, water.age.value + dt)
    if (nextDrop <= 0) {
      nextDrop = 7.5 + Math.sin(time * 1.7) * 2
      water.drop.value.set(Math.sin(time * 2.3) * 0.08, Math.cos(time * 1.9) * 0.08)
      water.age.value = 0
      strength = 0.32
    }
    const t = water.age.value
    const push = strength * smooth(0.07, 0.48, t) * smooth(2.85, 0.52, t)
    const wobble = push * Math.sin(t * 8.4)
    floatLeaf.position.set(
      x + Math.cos(time * 0.38) * 0.057 - water.drop.value.x * push * 0.72,
      waterY + 0.005 + Math.sin(time * 2.4) * 0.0012 + wobble * 0.002,
      z + Math.sin(time * 0.31) * 0.047 - water.drop.value.y * push * 0.72,
    )
    floatLeaf.rotation.set(wobble * 0.072, 0.68 + Math.sin(time * 0.22) * 0.38 + push * 0.68, wobble * 0.063)
  }
}
