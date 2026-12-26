import * as T from 'three'
import type { SkyController } from '../../core/atmosphere'
import type { ColliderSet } from '../../core/craft'
import { haloDots } from '../../core/halo'
import { eyeHeight } from '../../core/scene'
import { windField } from '../../core/skyShader'
import type { InteractionList } from '../../core/interact'
import { Model, brass, iron, oak, pine, type Point } from '../../core/model'

export const starPos: Point = [-1.1, 4.78, -20.8]
export const starSeat: Point = [-1.2, 2.85, -17.3]

// Restrict the veil to the northern sky. The mountains and trees still mask it
// through the depth buffer, even when seen through the waiting room windows.
function aurora(scene: T.Scene, sky: SkyController) {
  const strength = { value: 0 }
  const veil = new T.Mesh(
    new T.SphereGeometry(420, 40, 16, Math.PI, Math.PI, 0.34, 1.23),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      uniforms: { airMap: { value: sky.tex }, moon: { value: sky.moonDir }, time: sky.timeUniform, strength },
      vertexShader: `
        varying vec3 direction;
        void main(){
          direction = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D airMap;
        uniform vec3 moon;
        uniform float time, strength;
        varying vec3 direction;
        ${windField}
        // The lower fringe bends in broad folds. Fine, near-vertical rays
        // taper into violet at different heights instead of a second stripe.
        vec3 curtain(float x, float altitude, float t) {
          float fold = x + .072*sin(5.*x-t) + .041*sin(11.*x+1.3*t);
          float h = .35 + .064*sin(4.1*fold+t+.4) + .035*sin(9.6*fold-.7*t-.9)
                  + .016*sin(18.*fold+.73*t);
          float above = altitude - h;
          float reach = .12 + .19*airNoise(vec2(7.*fold, .32*t));
          float u = x + .065*above + .02*sin(13.*x+.7*t);
          float rays = .36 + .43*airNoise(vec2(62.*u+t,t)) + .21*airNoise(vec2(230.*u,2.*t));
          float height = max(0.,above)/reach;
          float column = smoothstep(-.045,.014,above)*exp(-height*1.65)*rays;
          vec3 color = mix(vec3(.075,.69,.39),vec3(.2,.106,.5),smoothstep(.08,.96,height));
          return color*column;
        }
        void main() {
          vec3 d = normalize(direction);
          float arc = smoothstep(.08,.65,-d.z)*smoothstep(.14,.29,d.y)*(1.-smoothstep(.74,.92,d.y));
          if(arc<.001) discard;
          float bearing = atan(d.x,-d.z);
          vec3 light = curtain(bearing,d.y,time*.04);
          light += .47*curtain(bearing*.88+2.3,d.y-.146,time*.027+.9);
          // The moon and wind-blown clouds both sit in front of the glow.
          float cover = mass(cloudPoint(cameraPosition,d,time),time)-.14*d.y;
          arc *= smoothstep(.033,.124,length(d-moon))*(1.-.75*smoothstep(.47,.59,cover));
          gl_FragColor = vec4(light,arc*strength);
          #include <colorspace_fragment>
        }`,
    }),
  )
  veil.name = 'station-aurora'
  veil.renderOrder = -10
  veil.visible = false
  scene.add(veil)
  return (eye: T.Vector3, amount: number) => {
    veil.position.copy(eye)
    strength.value = amount
    veil.visible = amount > 0.003
  }
}

export function buildStarlight(
  scene: T.Scene,
  sky: SkyController,
  colliders: ColliderSet,
  interactions: InteractionList,
) {
  const skyLights = aurora(scene, sky)
  const stand = new Model(true)
  // A low wooden stool with a quilted cushion on the left of the clear walkway.
  stand.at(starSeat, -0.35, () => {
    for (const x of [-0.24, 0.24]) {
      for (const z of [-0.18, 0.18]) {
        stand.rod(oak, [x * 1.14, 0, z * 1.12], [x, 0.43, z], 0.043, 0.051, 10)
      }
      stand.rod(pine, [x, 0.16, -0.2], [x, 0.16, 0.2], 0.026)
    }
    stand.tube(oak, [0, 0.417, 0], 0.4, 0.38, 0.084, 28)
    stand.tube(0x9d3c38, [0, 0.49, 0], 0.355, 0.36, 0.083, 28)
    stand.tube(0xecbb7c, [0, 0.483, 0], 0.365, 0.365, 0.012, 28)
    stand.lump(0xb24943, [0, 0.529, 0], [0.36, 0.045, 0.36], [0, 0, 0], 2, 0.1)
    for (const x of [-0.112, 0.112])
      for (const z of [-0.112, 0.112]) stand.tube(brass, [x, 0.565, z], 0.012, 0.012, 0.009)
  })
  colliders.circle(starSeat[0], starSeat[2], 0.62)

  // A paper star, folded around eight brass ribs, hangs from the corner post.
  stand.box(oak, [-1.88, 4.61, -20.8], [0.132, 1.46, 0.132])
  stand.box(pine, [-1.4, 5.338, -20.8], [1.13, 0.087, 0.102])
  stand.box(0xe3ecfa, [-1.4, 5.394, -20.8], [1.14, 0.036, 0.118])
  stand.rod(oak, [-1.88, 4.95, -20.8], [-1.53, 5.331, -20.8], 0.039)
  stand.rod(iron, [-1.1, 5.31, -20.8], [-1.1, 5.15, -20.8], 0.011)
  const frame = new Model(true),
    paper = new Model(true)
  const rim = (n: number): Point => {
    const a = (n * Math.PI) / 8
    const r = n % 2 ? 0.151 : n % 4 ? 0.316 : 0.397
    return [Math.sin(a) * r, Math.cos(a) * r, 0]
  }
  for (let i = 0; i < 16; i++) {
    const a = rim(i),
      b = rim(i + 1)
    frame.rod(brass, a, b, 0.006)
    for (const side of [-1, 1]) {
      const tip: Point = [0, 0, 0.125 * side]
      paper.face(i % 2 ? 0xffe9a2 : 0xffbc5e, tip, a, b)
      if (i % 2 === 0) frame.rod(brass, tip, a, 0.005)
    }
  }
  frame.rod(brass, [0, -0.39, 0], [0, -0.47, 0], 0.008)
  frame.lump(brass, [0, -0.51, 0], [0.025, 0.058, 0.025], [0, 0, 0], 2)
  const star = new T.Group()
  star.position.set(...starPos)
  frame.build(star, false)
  const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  paper.build(star, false, glow)
  const starHalo = haloDots([0, 0, 0], 2.6, 0xffce74)
  star.add(starHalo)
  scene.add(star)

  // The garland follows the outside edges of the railing, leaving the deck open.
  const bulbs = new Model(true)
  const points: number[] = []
  const garland = (a: Point, b: Point, count: number) => {
    let prev = a
    for (let i = 1; i <= count; i++) {
      const t = i / count
      const p: Point = [
        T.MathUtils.lerp(a[0], b[0], t),
        a[1] - 0.21 * Math.sin(Math.PI * t),
        T.MathUtils.lerp(a[2], b[2], t),
      ]
      stand.rod(iron, prev, p, 0.009)
      if (i < count) {
        stand.tube(brass, [p[0], p[1] - 0.018, p[2]], 0.023, 0.019, 0.04)
        const bulb: Point = [p[0], p[1] - 0.08, p[2]]
        bulbs.lump(i % 2 ? 0xffd791 : 0xfff2cc, bulb, [0.037, 0.055, 0.037], [0, 0, 0], 2)
        points.push(...bulb)
      }
      prev = p
    }
  }
  garland([-1.86, 3.83, -20.725], [2.06, 3.83, -20.725], 12)
  for (const x of [-1.805, 2.005]) {
    for (const z of [-20.8, -18.5]) garland([x, 3.83, z], [x, 3.83, z + 2.3], 7)
  }
  stand.build(scene)
  bulbs.build(scene, false, glow)
  const glints = haloDots(points, 0.54, 0xffc66d)
  const lamp = new T.PointLight(0xffbd69, 0, 7)
  lamp.position.set(starPos[0], starPos[1], starPos[2] + 0.32)
  scene.add(glints, lamp)

  let on = false,
    power = 0,
    air = 0
  interactions.add(
    {
      point: new T.Vector3(...starPos),
      range: 3.45,
      radius: 0.72,
      label: () => (on ? '熄灭北站台星灯' : '点亮北站台星灯'),
      use: () => {
        on = !on
        return {
          kind: 'toast',
          stamp: on ? 'star' : undefined,
          text: on
            ? sky.nightUniform.value > 0.55
              ? '抬头看，北边的极光更亮了'
              : '星灯亮了，入夜再来看看北边的天空'
            : '星灯慢慢暗了下来',
          sound: { kind: 'chime' },
        }
      },
    },
    {
      point: new T.Vector3(starSeat[0], starSeat[1] + 0.55, starSeat[2]),
      range: 2.65,
      radius: 0.53,
      label: () => (sky.nightUniform.value > 0.55 ? '坐下看极光' : '坐在星灯旁看山谷'),
      use: () => ({
        kind: 'sit',
        eye: new T.Vector3(starSeat[0], starSeat[1] + eyeHeight.seated, starSeat[2]),
        yaw: 0.145,
        pitch: 0.425,
      }),
    },
  )
  return (dt: number, time: number, eye: T.Vector3, night: number) => {
    power = T.MathUtils.damp(power, Number(on), 4, dt)
    // The northern lights are already visible at night. The paper star
    // intensifies them slowly, independent of daybreak or a time jump.
    air = T.MathUtils.damp(air, Number(on), 0.45, dt)
    glow.color.setScalar(0.25 + power * (1.21 + 0.05 * Math.sin(time * 1.61)))
    star.rotation.y = 0.16 * Math.sin(time * 0.64)
    starHalo.material.opacity = 0.16 + power * 0.68
    glints.material.opacity = power * 0.88
    lamp.intensity = (0.33 + power * 6.2) * (0.25 + night)
    skyLights(eye, T.MathUtils.smoothstep(night, 0.5, 0.92) * (0.62 + air * 0.38))
  }
}
