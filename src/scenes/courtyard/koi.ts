import * as T from 'three'
import { Model, type Point } from '../../core/model'
import { mix, smooth } from '../../core/shapes'

// The pearl ground, two pigments and the fin tips belong to each fish.
const coats = [
  [0xfff0ce, 0xe23816, 0xf34714, 0xffdaa1],
  [0xfff6dd, 0xe5330d, 0xff511b, 0xffdfb9],
  [0xffc341, 0xed7211, 0xffdc43, 0xffdf8e],
  [0xffedd0, 0xed310c, 0x222438, 0xffc784],
  [0x343139, 0xe6a436, 0x161822, 0xffbc62],
  [0xffe88b, 0xf38509, 0xd45406, 0xffdc7a],
  [0xfff3df, 0xde300b, 0x33343d, 0xffeed6],
  [0xf0430c, 0xfff3d9, 0xffdfa3, 0xffac6a],
]
export const shoalSize = coats.length

// Distance behind the nose, half-width, half-height, centre of the spine.
const outline = [
  [0, 0.012, 0.012, -0.014],
  [0.019, 0.041, 0.029, -0.009],
  [0.069, 0.074, 0.056, 0.001],
  [0.146, 0.096, 0.081, 0.011],
  [0.245, 0.107, 0.094, 0.012],
  [0.354, 0.094, 0.091, 0.006],
  [0.458, 0.07, 0.073, 0.002],
  [0.546, 0.044, 0.049, -0.001],
  [0.612, 0.024, 0.031, 0.002],
  [0.655, 0.016, 0.024, 0.004],
]

export function koiMaterial(clock: { value: number }, waterLevel: number) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.swimTime = clock
    shader.uniforms.waterLevel = { value: waterLevel }
    const header = 'varying vec3 scalePoint; varying vec3 skin;\n'
    shader.vertexShader =
      header +
      `
      uniform float swimTime, waterLevel;
      attribute vec2 carp;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      scalePoint=position;
      float t=swimTime*(4.26+.27*sin(carp.y))+carp.y;
      float rear=clamp(.29-position.z,0.,1.);
      float phase=t-6.6*rear;
      // A travelling bend from the shoulder to the fork. Spread the
      // pectoral fans independently as the body glides between strokes.
      float beat=.88+.16*sin(.27*t);
      transformed.x+=beat*(.012+.133*rear*rear)*sin(phase);
      float bend=rear*cos(phase);
      transformed.z+=.033*bend*bend;
      transformed.y+=.022*rear*rear*sin(phase*.48);
      if(carp.x<-.5){
        float spread=max(0.,abs(position.x)-.071);
        transformed.y+=spread*.28*sin(t*1.35+position.x*5.);
        transformed.z+=spread*.15*cos(t*1.35);
      }
      float depth=waterLevel-(modelMatrix*vec4(transformed,1.)).y;
      skin=vec3(carp,smoothstep(.16,.48,depth));
    `,
      )
    shader.fragmentShader =
      header +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      if(skin.x>.5){
        // Offset rows of overlapping scales follow the girth. Fade before
        // their rims become smaller than a pixel.
        float angle=atan(scalePoint.x,scalePoint.y-.01);
        float row=angle*5.093;
        float col=scalePoint.z*37.+.5*mod(floor(row),2.);
        float offset=fract(row)-.5;
        float arc=fract(col+.56*offset*offset);
        float rim=smoothstep(.69,.92,arc)*(1.-smoothstep(.92,1.,arc));
        float visible=(1.-smoothstep(.32,.85,fwidth(scalePoint.z)*37.))*(1.-smoothstep(.11,.21,scalePoint.z));
        diffuseColor.rgb*=1.+visible*(.21*rim-.084*arc);
        float caustic=sin(61.*scalePoint.x+13.*scalePoint.z+skin.y)*sin(28.*scalePoint.z);
        diffuseColor.rgb+=vec3(.07,.058,.034)*smoothstep(.61,1.,caustic)*visible;
      }
      // At a crossing the lower fish slips into jade shade. The reds
      // attenuate first, while the pale fin edges stay readable.
      diffuseColor.rgb=mix(diffuseColor.rgb,
        diffuseColor.rgb*vec3(.29,.56,.65)+vec3(.007,.042,.044),skin.z);
    `,
      )
  }
  return mat
}

export function makeKoi(scene: T.Scene, mat: T.Material, id: number) {
  const m = new Model(true)
  const [pearl, vermilion, ink, fin] = coats[id].map((c) => new T.Color(c))
  const color = new T.Color(),
    ivory = new T.Color(0xffefcb)
  const phase = id * 2.39996
  const body = new T.CatmullRomCurve3(outline.map(([d, w, h]) => new T.Vector3(d, w, h)))
  const centre = new T.CatmullRomCurve3(outline.map(([d, , , h]) => new T.Vector3(0, h, d)))
  const nose = 0.318
  m.patch(
    36,
    54,
    (u, v) => {
      const a = u * Math.PI * 2
      const girth = body.getPoint(v)
      const x = girth.y * Math.sin(a),
        z = nose - girth.x
      const y = girth.z * Math.cos(a) + centre.getPoint(v).y
      // Asymmetric saddles flow over the spine and down either flank.
      const ragged = 0.012 * Math.sin(83 * z + phase + 32 * x) + 0.007 * Math.cos(122 * x - 56 * z)
      const mark = (at: number, off: number, width: number, length: number) =>
        Math.hypot((x - off) / width, (z - at) / length) + ragged * 9
      const red = Math.min(
        mark(0.211, 0.012 * Math.sin(phase), 0.053, 0.055),
        mark(0.061 + 0.047 * Math.sin(phase), 0.04 * Math.cos(phase), 0.093, 0.09),
        mark(-0.118 + 0.038 * Math.cos(phase), -0.043 * Math.cos(phase), 0.078, 0.072),
        mark(-0.235, 0.016, 0.043, 0.048),
      )
      const black = Math.min(
        mark(0.116, -0.054, 0.048, 0.038),
        mark(-0.046, 0.043, 0.055, 0.064),
        mark(-0.18, -0.04, 0.037, 0.039),
      )
      const back = smooth(-0.04, 0.035, y)
      color.copy(pearl).lerp(vermilion, (1 - smooth(0.9, 1.11, red)) * back)
      if (id === 1) color.copy(pearl).lerp(vermilion, smooth(1.06, 0.81, mark(0.217, 0, 0.053, 0.052)) * back)
      if (id === 3 || id === 4 || id === 6) color.lerp(ink, (1 - smooth(0.86, 1.06, black)) * back)
      color.lerp(ivory, 0.61 * smooth(-0.018, -0.07, y))
      const gill =
        1 - 0.24 * smooth(0.018, 0.002, Math.abs(z - 0.153 + 0.12 * y)) * smooth(0.046, 0.084, Math.abs(x))
      color.multiplyScalar(gill * (0.76 + 0.31 * back))
      return [[x, y, z], color]
    },
    true,
  )
  const bodyEnd = m.positions.length / 3

  // The two lobes share one pleated membrane at the caudal peduncle.
  m.patch(26, 6, (u, t) => {
    const s = u * 2 - 1
    const tip = 0.122 + 0.146 * Math.abs(s) ** 0.91 - 0.039 * s * s * s * s
    const z = -0.303 - t * tip
    const x = (0.008 * Math.sin(u * 19) + 0.034 * s) * t + 0.033 * t * t
    const y = s * (0.022 + t * 0.092) + 0.009 * Math.sin(t * Math.PI)
    color
      .copy(fin)
      .lerp(pearl, 0.68 * t)
      .lerp(vermilion, 0.45 * (1 - t))
    color.multiplyScalar(0.91 + 0.19 * Math.cos(u * 26 * Math.PI))
    return [[x, y, z], color]
  })
  for (const side of [-1, 1]) {
    for (const front of [true, false]) {
      m.patch(16, 6, (u, t) => {
        const span = front ? 0.113 : 0.059
        const a = 0.14 + u * 1.15
        const reach = span * (0.55 + 0.54 * Math.sin(u * Math.PI) ** 0.61) * t
        const x = side * ((front ? 0.076 : 0.041) + Math.cos(a) * reach)
        const z = (front ? 0.107 : -0.105) - 0.051 * u - Math.sin(a) * reach
        const y = -0.008 - 0.024 * t + 0.021 * t * t + 0.01 * Math.sin(u * 8) * t
        color
          .copy(fin)
          .lerp(pearl, 0.52 * t)
          .multiplyScalar(0.91 + 0.16 * Math.cos(u * 16 * Math.PI))
        return [[x, y, z], color]
      })
    }
  }
  const finsEnd = m.positions.length / 3
  // A low scalloped dorsal and a rounded, slightly upturned mouth.
  m.patch(20, 3, (u, t) => {
    const z = 0.064 - 0.279 * u
    const y = 0.083 - 0.052 * u * u + t * (0.053 + 0.008 * Math.cos(u * Math.PI * 12)) * (1 - u ** 4)
    return [[t * (0.021 + 0.006 * Math.sin(7 * u)), y, z], color.copy(fin).lerp(ivory, 0.72 * t)]
  })
  m.lump(0xe89c72, [0, -0.012, 0.312], [0.03, 0.016, 0.014], undefined, 1)
  m.lump(0x853f2c, [0, -0.011, 0.322], [0.019, 0.005, 0.005], undefined, 1)
  for (const s of [-1, 1]) {
    const eye: Point = [s * 0.064, 0.025, 0.235]
    m.lump(0xffca64, eye, [0.015, 0.015, 0.017], undefined, 2)
    m.lump(0x241e23, [s * 0.069, 0.032, 0.239], [0.012, 0.012, 0.014], undefined, 2)
    m.lump(0xfff7e3, [s * 0.071, 0.041, 0.242], [0.003, 0.003, 0.003], undefined, 1)
    m.curve(
      0xe0ac74,
      [
        [s * 0.02, -0.012, 0.314],
        [s * 0.034, -0.021, 0.306],
        [s * 0.047, -0.026, 0.291],
      ],
      0.002,
      4,
    )
  }
  const mesh = m.build(scene, false, mat)
  mesh.name = 'koi'
  const g = mesh.geometry
  const data = new Float32Array(g.attributes.position.count * 2)
  for (let i = 0; i < data.length / 2; i++) {
    data[i * 2] = i < bodyEnd ? 1 : i < finsEnd ? -1 : 0
    data[i * 2 + 1] = phase
  }
  g.setAttribute('carp', new T.BufferAttribute(data, 2))
  mesh.scale.setScalar([0.95, 1.02, 0.88, 0.91, 1, 0.84, 0.95, 0.96][id])
  return mesh
}
