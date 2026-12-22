import * as T from 'three'
import { type Model, type Point, oak, brass, iron, bark } from '../../core/model'

// Split faces, rough bark and the cut ends share the same rim, including
// the slightly uneven lengths. The pile stays in the room's static batch.
function billet(m: Model, seed: number, roll: number) {
  const c = Math.cos(roll),
    s = Math.sin(roll)
  const front = 0.298 + 0.038 * Math.sin(4.2 * seed)
  const point = (x: number, y: number, z: number): Point => [c * x - s * y, s * x + c * y, z]
  const rim = (u: number, v: number, r = 1): Point => {
    const a = -0.56 + (Math.PI + 1.12) * u
    const rough = 1 + 0.031 * Math.sin(13 * a + seed) + 0.017 * Math.sin(28 * a + v * 4)
    const x = 0.093 * Math.cos(a) * rough
    const y = 0.09 * Math.sin(a) * rough - 0.02
    return point(x * r, -0.067 + (y + 0.067) * r, T.MathUtils.lerp(-0.285, front, v))
  }
  const rind = new T.Color([0x724737, 0x855237, 0x573b34][seed % 3])
  m.patch(20, 5, (u, v) => {
    const grain = 0.83 + 0.25 * Math.sin(91 * u + seed + v) + 0.14 * Math.cos(37 * u + v * 7)
    return [rim(u, v), rind.clone().multiplyScalar(grain)]
  })
  m.patch(12, 3, (u, v) => {
    const p = new T.Vector3(...rim(1, v)).lerp(new T.Vector3(...rim(0, v)), u)
    const grain = 0.91 + 0.08 * Math.sin(36 * u + seed + v) + 0.09 * Math.sin(14 * u + seed - v)
    return [p.toArray(), new T.Color(0xd59c63).multiplyScalar(grain)]
  })
  for (const side of [0, 1]) {
    m.patch(20, side ? 14 : 2, (u, v) => {
      const wave = Math.sin(v * 26 + Math.sin(u * 8 + seed) * 0.75)
      const wood = new T.Color(seed % 2 ? 0xf6cb8a : 0xeabb80)
      return [rim(side ? 1 - u : u, side, v), v > 0.92 ? rind : wood.multiplyScalar(0.89 + 0.09 * wave)]
    })
  }
  if (seed % 3 === 1) return
  const split = 0.41 + 0.25 * Math.sin(seed * 3.56)
  const crack = (u: number, r: number) => {
    const p = rim(u, 1, r)
    p[2] += 0.001
    return p
  }
  m.face(bark, crack(split, 0.35), crack(split - 0.008, 0.95), crack(split + 0.006, 0.95))
}

export function woodRack(m: Model) {
  m.box(bark, [0, 0.055, 0], [0.87, 0.099, 0.627])
  for (const side of [-1, 1]) {
    const x = side * 0.406
    for (const z of [-0.22, 0.22]) {
      m.box(iron, [x, 0.239, z], [0.035, 0.427, 0.038])
      m.rod(brass, [x, 0.064, z], [side * 0.44, 0.064, z], 0.013)
    }
    m.rod(oak, [x, 0.452, -0.244], [x, 0.452, 0.244], 0.025, 0.025, 12)
  }
  // Middle pieces nest between the rounded backs. The last two rest
  // on the split faces, which need a full billet's thickness of clearance.
  const heights = [0.172, 0.289, 0.428]
  for (let row = 0; row < heights.length; row++) {
    for (let j = 0; j < 4 - row; j++) {
      const seed = row * 4 + j
      const x = (j - (3 - row) * 0.5) * 0.191
      const roll = row === 0 ? 0 : Math.PI + (row === 1 ? 0.11 : 0.39) * Math.sin(seed * 5)
      m.at([x, heights[row], 0], 0.018 * Math.cos(seed * 2), () => billet(m, seed, roll))
    }
  }
}

// Only shade the inside of the opening. The grate, charred wood and frame
// in front of the flame remain dark silhouettes when seen from the side.
export function firebox([x, y, z]: Point) {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 p;
      float flame(float center, float width, float height, float seed) {
        float t = time * 4. + seed;
        float y = p.y / (height * (1. + .12 * sin(t) + .07 * sin(t * 2.17)));
        float sway = y * (.044 * sin(8. * y - t) + .038 * sin(4. * y - t * .7));
        float dx = abs(p.x - center + sway) / width;
        return 1. - smoothstep(.25, 1., dx + y * y);
      }
      void main() {
        float f = flame(.19,.16,.52,1.) + flame(.39,.19,.84,2.6)
                + flame(.56,.13,.57,4.) + flame(.72,.18,.73,5.8) + flame(.84,.11,.36,8.);
        float heat = sin(p.x * 43. + sin(31. * p.y + time) * 2.) * sin(58. * p.y - time * 2.);
        float coals = (1. - smoothstep(.05,.32,p.y)) * (.55 + .42 * heat);
        float edge = smoothstep(.0,.15,min(p.x,1.-p.x)) * (1. - smoothstep(.68,1.,p.y));
        float core = smoothstep(.54,1.16,f + coals) * (1. - smoothstep(.28,.75,p.y));
        vec3 color = vec3(.035,.006,.003) + edge * (
          vec3(.45,.045,.002) * (1. - p.y) + vec3(1.,.24,.008) * f
          + vec3(.6,.58,.14) * core + vec3(1.,.14,.01) * coals);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const fire = new T.Mesh(new T.PlaneGeometry(0.328, 0.27), material)
  fire.name = 'stove-firebox'
  fire.rotation.y = Math.PI / 2
  fire.position.set(x + 0.394, y + 0.54, z)
  return fire
}

// Local +X faces the seating area. Keep both the tea kettle and the flue
// supported by the old stove plate even when viewed from directly above.
export function hearth(m: Model) {
  const enamel = 0x28434a,
    lip = 0x1b2a31,
    bronze = 0xa67a46
  m.box(0x36393e, [0, 0.04, 0], [1.18, 0.08, 1.18])
  m.box(0x535158, [0, 0.087, 0], [1.13, 0.02, 1.13])
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      m.curve(
        lip,
        [
          [0.266 * a, 0.115, 0.254 * b],
          [0.25 * a, 0.158, 0.221 * b],
          [0.201 * a, 0.245, 0.18 * b],
        ],
        0.041,
        9,
      )
      m.tube(iron, [0.266 * a, 0.109, 0.254 * b], 0.054, 0.062, 0.033, 12)
    }
  m.lathe(
    enamel,
    [0, 0, 0],
    [
      [0, 0.206],
      [0.317, 0.206],
      [0.363, 0.222],
      [0.394, 0.261],
      [0.386, 0.315],
      [0.371, 0.333],
      [0.354, 0.438],
      [0.379, 0.656],
      [0.366, 0.852],
      [0.335, 0.93],
      [0.341, 1.034],
      [0, 1.034],
    ],
    40,
  )
  for (const [y, r] of [
    [0.26, 0.399],
    [0.34, 0.382],
    [0.892, 0.375],
    [0.962, 0.369],
    [1.016, 0.403],
  ]) {
    m.lathe(
      lip,
      [0, y, 0],
      [
        [r - 0.053, -0.029],
        [r, -0.014],
        [r, 0.018],
        [r - 0.06, 0.027],
      ],
      40,
    )
    m.lathe(
      bronze,
      [0, y, 0],
      [
        [r + 0.002, -0.012],
        [r + 0.003, -0.008],
        [r + 0.002, -0.004],
      ],
      40,
    )
  }
  for (let i = 0; i < 28; i++) {
    m.at([0, 0, 0], (i * Math.PI) / 14, () => {
      m.rod(iron, [0, 0.74, 0.369], [0, 0.88, 0.354], 0.012, 0.017, 8)
      m.rod(bronze, [0, 0.808, 0.366], [0, 0.808, 0.385], 0.012)
    })
  }
  m.tube(iron, [0, 1.053, 0], 0.415, 0.431, 0.049, 40)
  m.tube(lip, [0, 1.087, 0], 0.434, 0.434, 0.029, 40)
  m.box(lip, [0.313, 0.541, 0], [0.146, 0.402, 0.401])
  for (const s of [-1, 1]) {
    m.box(iron, [0.412, 0.54, s * 0.184], [0.074, 0.367, 0.043])
    m.box(iron, [0.413, 0.54 + s * 0.16, 0], [0.078, 0.053, 0.396])
    m.box(bronze, [0.456, 0.54 + s * 0.134, 0], [0.015, 0.014, 0.334])
    m.tube(bronze, [0.427, 0.551 + s * 0.11, -0.212], 0.027, 0.027, 0.068, 10)
  }
  m.box(0x151315, [0.389, 0.54, 0], [0.008, 0.27, 0.326])
  m.rod(0x291d1c, [0.416, 0.426, -0.152], [0.418, 0.461, 0.151], 0.021, 0.017, 9)
  m.rod(0x211a19, [0.428, 0.476, -0.161], [0.429, 0.446, 0.061], 0.015, 0.018, 9)
  for (let i = -2; i <= 2; i++) {
    m.rod(0x11191b, [0.456, 0.405, i * 0.058], [0.456, 0.675, i * 0.058], 0.006)
    m.rod(bronze, [0.453, 0.443, i * 0.058], [0.475, 0.443, i * 0.058], 0.012)
  }
  m.rod(lip, [0.459, 0.444, -0.17], [0.459, 0.444, 0.17], 0.016)
  m.rod(brass, [0.415, 0.644, 0.186], [0.504, 0.644, 0.216], 0.018)
  m.rod(bark, [0.497, 0.644, 0.211], [0.504, 0.644, 0.302], 0.023)
  for (const y of [1.118, 1.357, 2.22, 2.99, 4.65, 5.62]) {
    m.tube(iron, [-0.147, y, -0.109], 0.145, 0.153, 0.061, 28)
    m.tube(bronze, [-0.147, y + 0.013, -0.109], 0.154, 0.154, 0.011, 28)
  }
  m.at([0.127, 1.105, 0.11], -0.32, () => {
    m.tube(lip, [0, 0.004, 0], 0.173, 0.179, 0.014, 32)
    m.lathe(
      brass,
      [0, 0, 0],
      [
        [0.116, 0.01],
        [0.134, 0.017],
        [0.151, 0.046],
        [0.156, 0.102],
        [0.142, 0.143],
        [0.117, 0.171],
        [0.086, 0.179],
        [0.071, 0.177],
      ],
      36,
    )
    m.lathe(
      bronze,
      [0, 0.041, 0],
      [
        [0.148, -0.005],
        [0.154, 0],
        [0.154, 0.007],
      ],
      36,
    )
    m.tube(lip, [0, 0.181, 0], 0.091, 0.094, 0.019, 28)
    m.tube(brass, [0, 0.195, 0], 0.026, 0.086, 0.016, 30)
    m.lump(bark, [0, 0.217, 0], [0.032, 0.021, 0.032], undefined, 2)
    m.curve(
      iron,
      [
        [0, 0.127, -0.139],
        [0, 0.294, -0.117],
        [0, 0.347, 0],
        [0, 0.298, 0.115],
        [0, 0.127, 0.139],
      ],
      0.011,
      22,
    )
    m.curve(
      bark,
      [
        [0, 0.313, -0.096],
        [0, 0.347, 0],
        [0, 0.313, 0.096],
      ],
      0.02,
      15,
    )
    for (const s of [-1, 1]) m.rod(bronze, [0, 0.136, s * 0.122], [0, 0.136, s * 0.151], 0.024)
    m.curve(
      brass,
      [
        [0.123, 0.076, 0],
        [0.19, 0.11, 0],
        [0.213, 0.175, 0],
        [0.247, 0.19, 0],
      ],
      0.025,
      13,
    )
    m.rod(bronze, [0.229, 0.185, 0], [0.25, 0.193, 0], 0.023, 0.031, 18)
    m.rod(iron, [0.248, 0.192, 0], [0.252, 0.194, 0], 0.021, 0.021, 16)
  })
}
