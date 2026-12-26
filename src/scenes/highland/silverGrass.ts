import * as T from 'three'
import type { ColliderSet } from '../../core/craft'
import type { InteractionList } from '../../core/interact'
import { Model, type Point } from '../../core/model'
import { random } from '../../core/shapes'
import { ground } from './terrain'

// From the foot of the western mill to the outer meadows. Each clump
// follows its local contour, leaving a gap between successive sweeps.
export const plumeBanks = [
  [-35, 3],
  [-25, -2],
  [-17, 26],
  [14, 30],
  [25, 20],
  [27, -6],
  [38, 4],
] as const

function plume() {
  const m = new Model()
  const spine = (t: number): Point => [0.116 * t * t, t, 0.034 * t * t]
  const tip = (t: number): Point => [0.116 + 0.22 * t, 1 + 0.235 * t - 0.066 * t * t, 0.034 + t * 0.039]
  for (let j = 0; j < 4; j++) m.rod(0xa99350, spine((j - 0.14) / 4), spine((j + 1) / 4), 0.009, 0.006, 3)
  for (let j = 0; j < 5; j++) {
    const a = 2.4 * j,
      c = Math.cos(a),
      s = Math.sin(a)
    const base = spine(j * 0.113)
    const blade = (t: number, side: number): Point => {
      const r = 0.37 * t,
        w = side * 0.015 * (1 - t * t)
      return [base[0] + c * r - s * w, base[1] + t * (0.71 + s * 0.1 - 0.53 * t), base[2] + s * r + c * w]
    }
    for (let k = 0; k < 3; k++) {
      const t = k / 3,
        u = (k + 1) / 3
      m.face(0x9ea957, blade(t, 1), blade(t, -1), blade(u, 1))
      if (k < 2) m.face(0xaab35d, blade(t, -1), blade(u, -1), blade(u, 1))
    }
  }
  // A continuous, curved core keeps the narrow spikelets connected in silhouette.
  for (let j = 0; j < 5; j++)
    m.rod(0xe7cc94, tip(j / 5), tip((j + 1) / 5), 0.009 - j * 0.0014, 0.0076 - j * 0.0014, 3)
  for (let j = 0; j < 34; j++) {
    const t = j / 34,
      a = j * 2.4,
      p = tip(t)
    const r = 0.033 * Math.sin((0.18 + 0.81 * t) * Math.PI)
    const q = tip(t + 0.26 - 0.19 * t)
    const c = Math.cos(a),
      s = Math.sin(a)
    q[1] += c * r
    q[2] += s * r
    const width = 0.008 * (1 - t * 0.62)
    const edge = (d: number): Point => [p[0], p[1] + d * s, p[2] - d * c]
    m.face(j % 2 ? 0xfff2d3 : 0xf5d79b, edge(width), edge(-width), q)
  }
  return m.toGeometry()
}

export function buildSilverGrass(scene: T.Scene, colliders: ColliderSet, interactions: InteractionList) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const wind = { value: 0 }
  const trail = { value: new T.Vector3() }
  const wave = { value: new T.Vector3(0, 10, 0) }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.uniforms.trail = trail
    shader.uniforms.wave = wave
    shader.vertexShader =
      `
      uniform float wind;
      uniform vec3 trail, wave;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float phase = dot(root.xz,vec2(.58,.29)) - wind * 1.37;
      vec2 away = root.xz-trail.xz;
      float brush = 1.-smoothstep(.12,.85,length(away));
      vec2 spread = root.xz-wave.xz;
      float lag = wave.y - length(spread)/3.1;
      float gust = smoothstep(0.,.25,lag)*(1.-smoothstep(.25,1.6,lag));
      vec2 bend = vec2(.16+.125*sin(phase),.09*sin(phase+.78));
      bend += .48*brush*away/max(.18,length(away));
      vec2 axis = spread + vec2(.52,.18);
      bend += .39*gust*axis/max(length(axis),.22);
      float t = max(position.y,0.);
      // Bend in world space; all roots stay fixed, including on slopes.
      vec3 offset = vec3(bend.x, -.42*dot(bend,bend), bend.y)*t*t;
      mat3 axes = mat3(instanceMatrix);
      transformed += offset*axes/length(axes[1]);
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal = normalize(normal*.32 + viewMatrix[1].xyz*.68);
    `,
    )
  }

  const rng = random(1854),
    geo = plume(),
    pose = new T.Object3D(),
    color = new T.Color()
  for (const [idx, [cx, cz]] of plumeBanks.entries()) {
    const ax = ground(cx + 0.5, cz) - ground(cx - 0.5, cz)
    const az = ground(cx, cz + 0.5) - ground(cx, cz - 0.5)
    const yaw = Math.atan2(ax, az)
    const length = idx === 0 ? 6 : 4
    const patch = new T.InstancedMesh(geo, mat, 204)
    patch.name = `silver-grass-${idx}`
    patch.receiveShadow = true
    patch.count = 0
    for (let i = -length; i <= length; i++) {
      if (Math.abs(i) > 1 && rng() < 0.19) continue
      const offset = Math.sin(0.83 * i) * 0.62
      const x = cx + Math.cos(yaw) * i + Math.sin(yaw) * offset
      const z = cz - Math.sin(yaw) * i + Math.cos(yaw) * offset
      const y = ground(x, z)
      if (colliders.hits(x, z) || Math.abs(y - ground(cx, cz)) > 1.6) continue
      const height = 0.81 + 0.13 * Math.cos(i * 1.5) - (0.17 * Math.abs(i)) / length
      const start = patch.count
      for (let j = 0; j < 15; j++) {
        const u = x + (rng() - 0.5) * 1.3,
          v = z + (rng() - 0.5) * 1.63
        const h = ground(u, v)
        if (Math.abs(h - y) > 0.5 || colliders.hits(u, v)) continue
        pose.position.set(u, h, v)
        pose.rotation.set(0, rng() * 2.5 - 1.25, (rng() - 0.5) * 0.33)
        pose.scale.setScalar(height * (0.77 + rng() * 0.46))
        pose.updateMatrix()
        patch.setMatrixAt(patch.count, pose.matrix)
        patch.setColorAt(patch.count++, color.setScalar(0.79 + 0.22 * rng()))
      }
      if (patch.count - start < 5) continue
      interactions.add({
        point: new T.Vector3(x, y + height * 0.87, z),
        range: 2.42,
        radius: 0.53,
        when: () => wave.value.y > 1.8,
        label: () => '拨一拨芒草',
        use: () => {
          wave.value.set(x, 0, z)
          return { kind: 'toast', stamp: 'plume', text: '风从手边跑上了山坡', sound: { kind: 'rustle' } }
        },
      })
    }
    patch.computeBoundingSphere()
    patch.boundingSphere!.radius += 1.8
    scene.add(patch)
  }
  return (dt: number, time: number, eye: T.Vector3) => {
    wind.value = time
    trail.value.copy(eye)
    wave.value.y = Math.min(10, wave.value.y + dt)
  }
}
