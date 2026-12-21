import * as T from 'three'
import { random } from '../../core/shapes'
import { RockBatch } from '../../core/outcrop'
import { haloDots } from '../../core/halo'

// A spring emerging halfway down the basalt face. The UV along each
// ribbon measures flight time, so the strands accelerate as they fall.
export function seaSpring(scene: T.Scene, material: T.Material) {
  const rng = random(497)
  const stone = new RockBatch()
  const drop = new T.Vector3(-10.9, 0, -35.85)
  // Overlapping outcrops, rooted below the tide and sloping into the cliff.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const a = i % 7,
        lower = i >= 7
      const z = drop.z + side * (2.4 + a * 1.38 + 0.65 * rng())
      const h = (lower ? 8.6 : 18.2) - a * 1.17 + rng() * 3.1
      const x = (lower ? -7.6 : -4.7) + 0.38 * a + rng()
      const r = 1.05 + rng() * 0.57
      const foot = x - (lower ? 1.8 : 2.7)
      const shade = [0x586065, 0x646865, 0x55585b, 0x626263][i % 4]
      // Erosion leaves seams across neighbouring columns at similar heights.
      let prev: [number, number, number] = [foot, -1, z + 0.35]
      let radius = r * 1.52
      for (let j = 1; j <= 10; j++) {
        const t = j * 0.1
        const y = -1 + (h + 1) * t
        const layer = Math.sin(y * 1.82 + z * 0.17)
        const next: [number, number, number] = [
          foot + (x - foot) * t + 0.3 * layer * (1 - t),
          y,
          z + 0.35 * (1 - t) + 0.23 * Math.sin(y * 0.57 + z * 0.73),
        ]
        const width = r * (1.52 - 0.52 * t + 0.12 * layer)
        const tint = new T.Color(shade).multiplyScalar(0.94 + 0.14 * layer + 0.08 * t)
        stone.rod(tint, [prev[0], prev[1] - 0.26, prev[2]], next, radius, width, 9)
        prev = next
        radius = width
      }
      stone.lump(shade, [x, h - 0.31, z], [r * 1.07, 0.71, r * 1.06], [0, 0.2, 0.16], 2, 0.32)
      if (rng() > 0.24) stone.lump(0x74894f, [x, h + 0.08, z], [r, 0.41, r * 0.92], [0.05, 0.2, 0.12], 2, 0.29)
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4
    const radius = 0.47 + rng()
    stone.lump(
      0x4b6164,
      [drop.x + 1.36 + Math.cos(a) * 2, 0.05, drop.z + Math.sin(a) * 2.5],
      [radius, radius * 0.53, radius * 0.78],
      [0.21, a, 0.12],
      2,
      0.28,
    )
  }
  stone.build(scene, true, material)

  const uv: number[] = [],
    positions: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 19; i++) {
    const offset = (i - 9) * 0.133
    const x = -3.52 + rng() * 0.22,
      z = drop.z + offset
    const speed = 3.85 + rng() * 0.33
    const width = 0.132 + 0.17 * rng()
    const height = 17.8 - Math.abs(offset) * 0.8
    for (let j = 0; j <= 24; j++) {
      const t = j / 12
      const k = positions.length / 3
      for (const side of [-1, 1]) {
        positions.push(
          x - speed * t,
          height - 4.9 * t * t,
          z + offset * 0.24 * t + side * width * (0.65 + 0.22 * t),
        )
        uv.push(side, t + i * 4.31)
      }
      if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const water = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, night: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 stream;
      varying float height;
      void main(){
        stream=uv;
        height=position.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 stream;
      varying float height;
      uniform float time, night;
      void main(){
        float t=stream.y-time;
        float foam=.5+.28*sin(t*19.)+.22*sin(48.*t+stream.x*.9);
        float spray=1.-smoothstep(.1,9.,height);
        vec3 fresh=mix(vec3(.46,.72,.75),vec3(.97,1.,.98),foam*.62+spray*.37);
        fresh*=mix(vec3(1.),vec3(.52,.53,.66),night);
        float edge=1.-smoothstep(.45,1.,abs(stream.x));
        gl_FragColor=sRGBTransferEOTF(vec4(fresh,edge*(.48+.43*foam)*(1.-.32*spray)));
        #include <colorspace_fragment>
      }
    `,
  })
  const stream = new T.Mesh(g, water)
  stream.renderOrder = 1
  scene.add(stream)
  const mist = haloDots(
    Array.from({ length: 30 }, () => [
      drop.x + (rng() - 0.5) * 2.8,
      rng() ** 2 * 2.75,
      drop.z + (rng() - 0.5) * 4.7,
    ]).flat(),
    5.6,
    0xb9f1ea,
  )
  mist.renderOrder = 2
  scene.add(mist)
  return (time: number, night: number, eye: T.Vector3) => {
    water.uniforms.time.value = time
    water.uniforms.night.value = night
    mist.material.opacity = (0.1 - 0.065 * night) * (0.92 + 0.08 * Math.sin(time * 1.6))
    mist.position.y = 0.22 * Math.sin(time * 1.65)
    mist.position.x = 0.31 * Math.sin(time)
    return drop.distanceTo(eye)
  }
}
