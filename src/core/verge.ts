import * as T from 'three'
import { random, smooth, type XYZ } from './shapes'
import type { Biome } from './soil'
import { atmosphere } from './atmosphere'

type Trail = [xAt: (z: number) => number, start: number, end: number]
type Patch = [x: number, z: number, r: number]
interface Edges {
  ground: (x: number, z: number) => number
  paths: Trail[]
  clear?: (x: number, z: number) => boolean
  patches?: Patch[]
}

function leaves(straw: boolean) {
  const rng = random(701)
  const xyz: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  function point(p: XYZ, gain: number) {
    xyz.push(...p)
    colors.push(gain, gain, gain * (straw ? 0.92 : 0.81))
  }
  // Loose seed heads in the snow. Short, curved leaves open out in the
  // summer meadows, with a folded rib catching the light down one side.
  for (let i = 0; i < (straw ? 7 : 5); i++) {
    const a = i * 2.4 + rng() * 0.47,
      s = Math.sin(a),
      c = Math.cos(a)
    const height = straw ? 0.8 + 0.56 * rng() : 0.28 + 0.55 * rng()
    const len = straw ? 0.29 + 0.4 * rng() : 0.43 + 0.64 * rng()
    const width = straw ? 0.023 : 0.11 + 0.118 * rng()
    const base = xyz.length / 3
    const segments = straw ? 3 : 4
    for (let j = 0; j <= segments; j++) {
      const t = j / segments
      const fan = straw ? 0.056 + t * t * len : 0.03 + t * len
      const w = straw ? width * (1.22 - t) : width * (0.06 + Math.sin(t * Math.PI) ** 0.7)
      const rise = straw ? height * t : height * t + 0.27 * Math.sin(t * Math.PI)
      const l = 0.42 + 0.92 * t
      for (const u of [-1, 0, 1])
        point(
          [s * fan + c * u * w, rise - 0.068 - w * 0.27 * Math.abs(u), c * fan - s * u * w],
          l * (u === 0 ? 1.16 : 1 + u * 0.09),
        )
      if (j)
        for (let k = 0; k < 2; k++) {
          const p = base + (j - 1) * 3 + k
          indices.push(p, p + 3, p + 1, p + 1, p + 3, p + 4)
        }
    }
    if (straw && i % 3 === 0) {
      const k = xyz.length / 3,
        f = 0.056 + len
      point([s * f, height - 0.076, c * f], 1.14)
      point([s * (f + 0.045) + c * 0.034, height + 0.015, c * (f + 0.045) - s * 0.034], 1.54)
      point([s * (f + 0.045) - c * 0.034, height + 0.015, c * (f + 0.045) + s * 0.034], 1.42)
      point([s * (f + 0.168), height + 0.126, c * (f + 0.168)], 1.82)
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normals = g.attributes.normal
  const v = new T.Vector3()
  for (let i = 0; i < normals.count; i++) {
    v.fromBufferAttribute(normals, i)
    if (v.y < 0) v.negate()
    v.y += 0.72
    v.normalize()
    normals.setXYZ(i, v.x, v.y, v.z)
  }
  return g
}

function looseStone() {
  const g = new T.IcosahedronGeometry(1, 0)
  const p = g.attributes.position
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setXYZ(i, p.getX(i) + 0.24 * y, y * 0.51, p.getZ(i) * 0.78)
    const l = 0.54 + 0.62 * y
    tint.setXYZ(i, l, l, l)
  }
  g.setAttribute('color', tint)
  g.computeVertexNormals()
  return g
}

// Pick positions from actual grass roots. Seeds drift out in the breeze,
// while the fireflies stay low and brighten at different times after dusk.
function meadowAir(scene: T.Scene, roots: number[], biome: Biome) {
  const sky = atmosphere.get(scene)
  if (!sky || !roots.length) return
  const rng = random(260),
    points: number[] = [],
    phases: number[] = []
  const count = biome === 'courtyard' ? 165 : 115
  for (let i = 0; i < count; i++) {
    const offset = Math.floor((rng() * roots.length) / 6) * 6
    points.push(roots[offset], roots[offset + 1], roots[offset + 2])
    phases.push(rng(), rng(), rng())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('seed', new T.Float32BufferAttribute(phases, 3))
  const air = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { seconds: sky.clock, night: sky.night },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float seconds,night;
      attribute vec3 seed;
      varying float pulse,dark;
      void main(){
        float t=seconds*(.52+.31*seed.x)+seed.y*24.;
        float drift=fract(t*.097);
        vec3 p=position;
        dark=smoothstep(.5,.93,night);
        p.xz+=vec2(sin(.83*t),cos(t*.91+seed.z*7.))*(.34+.52*seed.z);
        p.xz+=vec2(-2.6,1.15)*(drift-.5)*(1.-dark);
        p.y+=.31+.18*sin(t*1.46)+seed.x*mix(1.63,.74,dark);
        vec4 eye=viewMatrix*vec4(p,1.);
        float range=length(eye.xyz);
        float fade=smoothstep(1.,2.2,range)*(1.-smoothstep(7.,21.,range));
        float seedLight=.31*sin(3.14159*drift)*(.7+.3*sin(t*2.3));
        float firefly=smoothstep(.15,.99,sin(t*1.58+seed.z*13.));
        pulse=fade*mix(seedLight,firefly*.84,dark);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(projectionMatrix[1][1]*mix(14.,36.,dark)/max(.4,-eye.z),2.,18.);
      }`,
      fragmentShader: `
      varying float pulse,dark;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float r=dot(v,v);
        float light=exp(-r*34.)+.19*exp(-r*4.);
        gl_FragColor=vec4(mix(vec3(1.,.86,.54),vec3(1.,.71,.19),dark),light*pulse);
        #include <colorspace_fragment>
      }`,
    }),
  )
  air.name = 'meadow-air'
  scene.add(air)
}

export function trailEdges(
  scene: T.Scene,
  biome: Biome,
  clock: { value: number },
  { ground, paths, clear, patches = [] }: Edges,
) {
  const winter = biome === 'station'
  const rand = random(461 + paths.length)
  const plants =
    biome === 'courtyard'
      ? [0x74883b, 0x8e9845, 0x62813f, 0xb59d47]
      : winter
        ? [0x997446, 0xcba66c, 0xb5975b]
        : [0x88a652, 0x608444, 0xb7bc54, 0x789a47]
  const grit = biome === 'island' ? [0xc9b58b, 0xe9d2a2, 0xa49474] : [0xb9b5a1, 0x9e9382, 0xe2cdad]
  const herbs: number[] = [],
    stones: number[] = []
  const n = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const stamp = (x: number, z: number, r: number, plant: boolean) => {
    if (clear && !clear(x, z)) return
    const y = ground(x, z)
    if (y < 1.55) return
    const palette = plant ? plants : grit
    const tone = palette[Math.floor(rand() * palette.length)]
    const list = plant ? herbs : stones
    list.push(x, y, z, r, rand() * 6.283, tone)
  }
  const spray = (x: number, z: number, s: number, plant: boolean) => {
    const count = 1 + Math.floor(rand() * 5)
    for (let i = 0; i < count; i++) {
      const a = rand() * 6.283,
        d = (i === 0 ? 0 : rand()) * (plant ? 0.38 : 0.21)
      stamp(x + Math.sin(a) * d, z + Math.cos(a) * d, s * (1 - (0.61 * i) / count), plant)
    }
  }
  for (const [xAt, start, end] of paths) {
    for (const side of [-1, 1])
      for (let z = start; z < end; z += 0.17 + rand() * 0.23) {
        const slope = xAt(z + 0.5) - xAt(z - 0.5)
        const dx = side / Math.hypot(1, slope)
        const patch = 0.5 + 0.28 * Math.sin(z * 1.5 + side * 1.43) + 0.22 * Math.cos(0.61 * z - side)
        const d = (winter ? 1.78 : 1.16) + rand() * (winter ? 1.4 : 1.18) + 0.21 * Math.sin(z * 3.17)
        const h = winter ? 0.17 + 0.28 * rand() : 0.052 + (0.06 + 0.092 * patch) * smooth(0.98, 1.62, d)
        if (rand() < (winter ? 0.43 : 0.87) * (0.42 + patch)) spray(xAt(z) + dx * d, z - slope * dx * d, h, true)
        if (!winter && rand() < 0.61) {
          const k = 0.68 + rand() * 0.84
          spray(xAt(z) + dx * k, z - slope * dx * k, 0.016 + rand() * 0.036, false)
        }
      }
  }
  for (const [cx, cz, r] of patches)
    for (let i = 0; i < 18 * r; i++) {
      const a = rand() * 6.283,
        d = r * Math.sqrt(rand())
      spray(
        cx + Math.sin(a) * d,
        cz + Math.cos(a) * d,
        winter ? 0.135 + 0.21 * rand() : 0.064 + 0.104 * rand(),
        true,
      )
    }

  if (!winter) meadowAir(scene, herbs, biome)

  // Same two draw calls along the whole trail. Individual roots lean with
  // the slope; only the flexible leaves move, never the gravel.
  for (const list of [herbs, stones]) {
    if (!list.length) continue
    const plant = list === herbs
    const mat = new T.MeshLambertMaterial({ side: plant ? T.DoubleSide : T.FrontSide, vertexColors: true })
    if (plant)
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.breezeTime = clock
        shader.vertexShader =
          'uniform float breezeTime;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        vec3 root=instanceMatrix[3].xyz;
        float w=sin(breezeTime*1.4+dot(root.xz,vec2(.71,-.29)));
        transformed.x+=.13*w*pow(max(position.y,0.),2.);
      `,
          )
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n normal*=faceDirection;',
        )
      }
    const mesh = new T.InstancedMesh(plant ? leaves(winter) : looseStone(), mat, list.length / 6)
    const dummy = new T.Object3D(),
      color = new T.Color()
    for (let i = 0; i < list.length; i += 6) {
      const x = list[i],
        y = list[i + 1],
        z = list[i + 2],
        r = list[i + 3]
      n.set(ground(x - 0.06, z) - ground(x + 0.06, z), 0.12, ground(x, z - 0.06) - ground(x, z + 0.06)).normalize()
      dummy.position.set(x, y, z)
      dummy.quaternion.setFromUnitVectors(up, n)
      dummy.rotateY(list[i + 4])
      dummy.scale.set(r, r * (0.8 + 0.37 * rand()), r)
      dummy.updateMatrix()
      mesh.setMatrixAt(i / 6, dummy.matrix)
      mesh.setColorAt(i / 6, color.setHex(list[i + 5]))
    }
    mesh.name = plant ? 'verge-plants' : 'verge-pebbles'
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}
