import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import { brass, oak } from '../../core/model'
import type { Pastime } from '../../core/scene'
import { random, smooth } from '../../core/shapes'
import { CraftModel } from '../../core/surface'

const x = -0.88,
  y = 33.28,
  z = -30.3
export const bottlePoint = new T.Vector3(x, y + 0.2, z)

function bubbleKit(scene: T.Scene) {
  const m = new CraftModel({
    woods: new Set([oak]),
    stones: new Set([0x4f5648]),
    glaze: new Set([0x289e99, 0x2c989e, 0xe4fffa, 0x183f4a]),
  })
  m.at([x, y, z], 0, () => {
    m.box(oak, [0, -0.002, 0], [0.47, 0.046, 0.32])
    for (const dx of [-0.16, 0.16]) {
      m.box(0x4f5648, [dx, -0.085, 0], [0.037, 0.184, 0.14])
      m.tube(brass, [dx, 0.024, 0], 0.013, 0.013, 0.012, 12)
    }
    m.lathe(
      0x289e99,
      [0, 0.02, 0],
      [
        [0, 0],
        [0.077, 0],
        [0.093, 0.024],
        [0.093, 0.19],
        [0.081, 0.21],
        [0.065, 0.23],
        [0.065, 0.263],
        [0.053, 0.263],
        [0.053, 0.2],
      ],
      32,
    )
    m.tube(0x183f4a, [0, 0.224, 0], 0.055, 0.055, 0.009, 24)
    m.tube(0xffeac3, [0, 0.122, 0], 0.094, 0.094, 0.091, 32)
    for (const h of [0.074, 0.17, 0.275]) {
      const r = h > 0.2 ? 0.072 : 0.095
      m.lathe(
        brass,
        [0, h, 0],
        [
          [r, -0.006],
          [r, 0.006],
          [r - 0.014, 0.006],
        ],
        32,
      )
    }
    for (const [dx, h, r] of [
      [-0.018, 0.117, 0.023],
      [0.024, 0.139, 0.012],
      [0.036, 0.105, 0.01],
    ]) {
      m.bead(0x2c989e, [dx, h, 0.093 - Math.abs(dx) * 0.13], [r, r, 0.006], undefined, 1, 0.1)
      m.bead(
        0xe4fffa,
        [dx - r * 0.35, h + r * 0.36, 0.099 - Math.abs(dx) * 0.13],
        [r * 0.25, r * 0.25, 0.002],
        undefined,
        0,
        0.06,
      )
    }
  })
  m.mount(scene).name = 'bubble-bottle'
  const stick = new CraftModel({ woods: new Set(), glaze: new Set([0xe97444, 0xf89552]) })
  stick.rod(0xe97444, [0, -0.061, 0], [0, -0.37, 0], 0.011, 0.016, 12)
  stick.bead(brass, [0, -0.374, 0], [0.016, 0.013, 0.016], undefined, 0, 0.1)
  for (const h of [-0.085, -0.258, -0.275]) stick.tube(brass, [0, h, 0], 0.017, 0.017, 0.012, 14)
  stick.curve(
    0xf89552,
    Array.from({ length: 24 }, (_, i) => [
      0.066 * Math.sin((i * Math.PI) / 12),
      0.066 * Math.cos((i * Math.PI) / 12),
      0,
    ]),
    0.006,
    48,
    true,
  )
  const wand = stick.mount(scene, false)
  wand.name = 'bubble-wand'
  return wand
}

// A thin film shifts colour with incidence angle and drainage. Reflect the
// sky, horizon and a turning mill in the curved surface without a cube pass.
function soapFilm(sun: T.Vector3, horizon: T.Color) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sun: { value: sun }, horizon: { value: horizon }, time: { value: 0 } },
    vertexShader: `
      varying vec3 N, V;
      varying float phase;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        N = normalize(mat3(modelMatrix) * normal);
        V = cameraPosition - world.xyz;
        phase = modelMatrix[3].x * 1.7 + modelMatrix[3].z * .7;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 N, V;
      varying float phase;
      uniform float time;
      uniform vec3 sun, horizon;
      void main() {
        vec3 n = normalize(N), v = normalize(V), r = reflect(-v,n);
        float facing = clamp(dot(n, v), 0., 1.);
        float rim = pow(1.-facing, 1.65);
        float t = time * .85 + phase;
        float film = (1.-facing) * 12. + n.y * 4.8 + 1.2*sin(3.*n.x + t + 1.8*n.y)
                   + .65*sin(8.*n.y + 3.*n.z + t) + t;
        vec3 rainbow = .53 + .46*cos(film + vec3(0.,2.1,4.2));
        float cloud = smoothstep(-.09,.04,r.y);
        vec3 gleam = mix(vec3(.07,.23,.22),horizon,cloud)*(1.-.48*abs(r.y));
        vec2 p = r.xy - vec2(-.51,.147);
        float tower = step(-.25,p.y)*step(p.y,0.)*step(abs(p.x),.026-.095*p.y);
        float blades = smoothstep(.85,.96,cos(4.*atan(p.y,p.x)+time*1.5))*step(length(p),.165);
        float silhouette = max(tower,blades)*step(0.,r.z);
        float glint = pow(max(dot(r, normalize(sun)),0.), 38.)
                     + .78*pow(max(dot(n,normalize(vec3(-.43,.57,.73))),0.),110.);
        vec3 color = mix(gleam, rainbow, .6+.25*rim) + .15*rim - .22*silhouette;
        color += vec3(1.,.98,.93) * glint * 1.6;
        float alpha = .13 + .71*rim + .13*rainbow.g + .62*glint + .18*silhouette;
        gl_FragColor = vec4(color, min(.97,alpha));
        #include <colorspace_fragment>
      }`,
  })
}

export function buildBubbles(
  scene: T.Scene,
  interactions: InteractionList,
  sun: T.Vector3,
  horizon: T.Color,
) {
  const wand = bubbleKit(scene)
  const eye = new T.Vector3(x, 33.86, -29.5)
  const rng = random(737)
  const film = soapFilm(sun, horizon)
  const sphere = new T.SphereGeometry(1, 32, 20)
  const cluster = new T.Group()
  cluster.name = 'soap-bubbles'
  scene.add(cluster)
  const bubbles = Array.from({ length: 24 }, () => {
    const mesh = new T.Mesh(sphere, film)
    mesh.visible = false
    mesh.renderOrder = 12
    cluster.add(mesh)
    return { mesh, velocity: new T.Vector3(), radius: 0, age: 0, lifetime: 0, phase: rng() * 6.28 }
  })
  const sparks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xfff8cf,
      transparent: true,
      depthWrite: false,
    }),
    15,
  )
  sparks.name = 'bubble-drops'
  sparks.frustumCulled = false
  sparks.visible = false
  scene.add(sparks)
  const pose = new T.Object3D()
  let burst = 1,
    size = 0,
    next = 0,
    held = 0,
    blowing = false,
    active = false
  const aim = new T.Vector3()

  function putAway() {
    active = false
    wand.position.set(x + 0.016, y + 0.5, z)
    wand.rotation.set(0, 0, -0.07)
  }
  putAway()
  function ready() {
    wand.position.copy(eye)
    wand.position.x += 0.135
    wand.position.y -= 0.155
    wand.position.z -= 0.64
    wand.rotation.set(-0.25, -0.17, 0.42)
  }
  function inflate() {
    const b = bubbles[next]
    b.radius = 0.058 + 0.13 * smooth(0, 1.38, held)
    wand.position.copy(eye).addScaledVector(aim, 0.68)
    wand.position.y -= 0.1
    b.mesh.visible = true
    b.mesh.scale.setScalar(b.radius)
    b.mesh.position.copy(wand.position)
    b.mesh.position.z -= Math.sqrt(Math.max(0.0001, b.radius ** 2 - 0.058 ** 2))
  }

  function pop(b: (typeof bubbles)[number]) {
    b.mesh.visible = false
    burst = 0
    size = b.radius
    sparks.position.copy(b.mesh.position)
  }

  const pastime: Pastime = {
    hint: '按住吹大，松手放飞，轻点戳破',
    cancel() {
      if (blowing) {
        bubbles[next].mesh.visible = false
        blowing = false
      }
      if (active) ready()
    },
    gesture(phase, ray) {
      if (phase === 'start') {
        let closest: (typeof bubbles)[number] | undefined,
          depth = Infinity
        for (const b of bubbles) {
          if (!b.mesh.visible) continue
          const d = b.mesh.position.distanceTo(ray.origin)
          if (d < depth && ray.distanceSqToPoint(b.mesh.position) < (b.radius + d * 0.024) ** 2) {
            closest = b
            depth = d
          }
        }
        if (closest) {
          pop(closest)
          return { sound: { kind: 'pop' } }
        }
        held = 0
        blowing = true
      }
      if (!blowing) return
      aim.set(
        T.MathUtils.clamp(ray.direction.x, -0.41, 0.41),
        T.MathUtils.clamp(ray.direction.y, -0.1, 0.45),
        -1,
      )
      inflate()
      if (phase === 'start') return { sound: { kind: 'blow' } }
      if (phase !== 'end') return
      const b = bubbles[next]
      b.age = 0
      b.lifetime = 9 + rng() * 5
      b.velocity.copy(aim).multiplyScalar(1.15)
      b.velocity.y += 0.18
      next = (next + 1) % bubbles.length
      blowing = false
      ready()
      return { stamp: 'bubbles' }
    },
  }
  interactions.add({
    point: bottlePoint,
    radius: 0.52,
    range: 3.25,
    label: () => '拿起泡泡棒',
    use: () => {
      active = true
      ready()
      return {
        kind: 'sit',
        eye,
        yaw: 0,
        pitch: 0.09,
        rest: { posture: 'standing', exitLabel: '放回泡泡棒', pastime, leave: putAway },
      }
    },
  })

  return (dt: number, clock: number) => {
    film.uniforms.time.value = clock
    if (blowing) {
      held += dt
      inflate()
    } else if (active) {
      wand.position.y = eye.y - 0.155 + 0.009 * Math.sin(2.7 * clock)
      wand.rotation.z = 0.42 + 0.04 * Math.cos(1.9 * clock)
    }
    for (const b of bubbles) {
      if (!b.mesh.visible || (blowing && b === bubbles[next])) continue
      b.age += dt
      if (b.age >= b.lifetime) {
        b.mesh.visible = false
        continue
      }
      const t = clock + b.phase
      const v = b.velocity
      v.x = T.MathUtils.damp(v.x, 0.13 + 0.2 * Math.sin(t * 1.56), 1.7, dt)
      v.y = T.MathUtils.damp(v.y, 0.12 + b.radius * 0.46 + 0.09 * Math.sin(t * 2.4), 2, dt)
      v.z = T.MathUtils.damp(v.z, -0.44 - 0.14 * Math.cos(t), 1.8, dt)
      b.mesh.position.addScaledVector(v, dt)
      const r = b.radius * smooth(0, 0.28, b.lifetime - b.age)
      const wobble = 1 + 0.046 * Math.cos(b.age * 9) * Math.exp(-1.8 * b.age)
      b.mesh.scale.set(r / wobble, r * wobble, r)
    }
    burst += dt
    sparks.visible = burst < 0.38
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const a = 2.4 * i
        const r = size * (0.9 + burst * (2.6 + (i % 4)))
        pose.position.set(r * Math.cos(a), r * Math.sin(a) - burst * burst * 1.42, r * Math.sin(i))
        pose.scale.setScalar(size * 0.072 * (1 - burst / 0.38))
        pose.updateMatrix()
        sparks.setMatrixAt(i, pose.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
  }
}
