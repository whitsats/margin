import * as T from 'three'
import { Model, type Point } from '../../core/model'

export const carriageLength = 12.8
export const gap = 0.72
export const pitch = carriageLength + gap
export const frontZ = pitch + carriageLength / 2
const wine = 0x992f32,
  claret = 0x571f27,
  ivory = 0xffeac4,
  brass = 0xe4af5b,
  roof = 0x344656,
  rubber = 0x1f2930
const wood = 0x94502d,
  bronze = 0x895235
type Profile = [z: number, width: number, height: number, radius: number]

// Loft matching rounded outlines. The same sections produce a rolled sill,
// the domed roof, and the recessed lip around a real opening.
export class Coach extends Model {
  constructor() {
    super(true)
  }
  profile(color: number, at: Point, levels: Profile[], horizontal = false) {
    const points: number[] = [],
      tri: number[] = []
    const steps = 6,
      stride = (steps + 1) * 4
    levels.forEach(([z, w, h, r], k) => {
      for (let q = 0; q < 4; q++) {
        for (let j = 0; j <= steps; j++) {
          const a = (q + j / steps) * Math.PI * 0.5
          const x = (q === 0 || q === 3 ? 1 : -1) * (w * 0.5 - r) + r * Math.cos(a)
          const y = (q < 2 ? 1 : -1) * (h * 0.5 - r) + r * Math.sin(a)
          points.push(x, y, z)
          if (k === 0) continue
          const i = q * (steps + 1) + j
          const p = stride * k + i,
            n = stride * k + ((i + 1) % stride)
          tri.push(p - stride, n - stride, p, n - stride, n, p)
        }
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex(tri)
    g.computeVertexNormals()
    this.put(g, color, at, [1, 1, 1], [horizontal ? -Math.PI / 2 : 0, 0, 0], 0)
    g.dispose()
  }
  // A wall has two skins. Caps on the hidden ends cause a bright
  // subpixel stripe where the flat part meets the rounded corner.
  wall(left: number, right: number, depth: number) {
    for (const outward of [true, false]) {
      const z = outward ? 0 : -depth
      const x = outward ? left : right,
        end = outward ? right : left
      const a: Point = [x, 1.7175, z],
        b: Point = [end, 1.7175, z],
        c: Point = [end, 2.6585, z],
        d: Point = [x, 2.6585, z]
      this.face(ivory, a, b, c)
      this.face(ivory, a, c, d)
    }
  }
  pillar(x: number, z: number, angle: number) {
    // One smooth quarter cylinder shares the radius of the upper and lower
    // bands. There are no overlapping slats to flicker in grazing light.
    const g = new T.CylinderGeometry(0.32, 0.32, 0.941, 10, 1, true, angle, Math.PI / 2)
    this.put(g, 0xffeac4, [x, 2.188, z], [1, 1, 1], [0, 0, 0], 0)
    g.dispose()
  }
  // Local x/y face with the viewer on the +Z side.
  rim(c: number, w: number, h: number, depth: number, border: number, r: number) {
    this.profile(
      c,
      [0, 0, 0],
      [
        [-0.025, w, h, r],
        [depth - 0.009, w, h, r],
        [depth, w - 0.013, h - 0.013, r - 0.006],
        [depth, w - 2 * border + 0.012, h - 2 * border + 0.012, r * 0.74],
        [depth - 0.009, w - 2 * border, h - 2 * border, r * 0.7],
        [-0.045, w - 2 * border, h - 2 * border, r * 0.7],
      ],
    )
  }
  roundel(color: number, x: number, y: number, z: number, r: number, len: number) {
    this.rod(color, [x, y, z - len / 2], [x, y, z + len / 2], r, r, 28)
  }
}

export function shell(m: Coach, cz: number) {
  const ring = (color: number, levels: Profile[]) => m.profile(color, [0, 0, cz], levels, true)
  const band = (color: number, lo: number, hi: number, w: number, len = 12.8) => {
    ring(color, [
      [lo, w, len, 0.32],
      [hi, w, len, 0.32],
    ])
  }
  ring(wine, [
    [0.665, 2.4, 12.5, 0.21],
    [0.697, 2.59, 12.68, 0.25],
    [0.79, 2.743, 12.79, 0.32],
    [0.88, 2.76, 12.8, 0.32],
    [1.66, 2.76, 12.8, 0.32],
  ])
  band(claret, 0.791, 0.91, 2.765)
  band(brass, 0.887, 0.904, 2.773, 12.815)
  band(brass, 1.544, 1.562, 2.774, 12.814)
  band(ivory, 1.605, 1.686, 2.768, 12.81)
  ring(brass, [
    [1.622, 2.769, 12.81, 0.32],
    [1.633, 2.805, 12.838, 0.325],
    [1.66, 2.805, 12.838, 0.325],
    [1.668, 2.757, 12.8, 0.32],
  ])
  band(ivory, 1.662, 1.735, 2.75)
  band(ivory, 2.64, 2.807, 2.75)
  band(wine, 2.772, 2.834, 2.773, 12.823)
  ring(roof, [
    [2.824, 2.769, 12.82, 0.32],
    [2.85, 2.83, 12.87, 0.355],
    [2.886, 2.828, 12.864, 0.355],
    [2.91, 2.73, 12.8, 0.31],
    [3.026, 2.58, 12.726, 0.33],
    [3.117, 2.182, 12.59, 0.34],
    [3.187, 1.51, 12.48, 0.32],
    [3.213, 0.85, 12.37, 0.32],
    [3.213, 0.006, 12, 0.002],
  ])
  ring(0xf1f6ff, [
    [3.04, 2.49, 12.59, 0.32],
    [3.101, 2.39, 12.55, 0.35],
    [3.168, 2.062, 12.48, 0.38],
    [3.232, 1.53, 12.35, 0.41],
    [3.257, 0.883, 12.16, 0.32],
    [3.258, 0.004, 11.94, 0.001],
  ])
  for (const z of [-4.35, -1.56, 1.56, 4.35]) {
    const p: Point = [0, 0, cz + z]
    m.profile(
      roof,
      p,
      [
        [3.207, 1.04, 0.88, 0.11],
        [3.37, 1.02, 0.87, 0.11],
        [3.39, 0.88, 0.812, 0.11],
      ],
      true,
    )
    m.profile(
      0xe4edf2,
      p,
      [
        [3.36, 1.058, 0.902, 0.128],
        [3.416, 1.053, 0.89, 0.154],
        [3.45, 0.955, 0.776, 0.162],
        [3.451, 0.08, 0.07, 0.03],
      ],
      true,
    )
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        m.box(rubber, [s * 0.519, 3.306, cz + z + (i - 2.5) * 0.093], [0.014, 0.092, 0.052])
  }
  // The corners connect the open sides and the cab windows.
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const start = end === 1 ? (s === 1 ? 0 : -1) : s === 1 ? 1 : 2
      m.pillar(s * 1.055, cz + end * 6.08, (start * Math.PI) / 2)
    }
}

export class Glazing extends Model {
  constructor() {
    super(true)
  }
  pane(at: Point, yaw: number, w: number, h: number) {
    this.at(at, yaw, () => {
      const x = w * 0.5,
        y = h * 0.5
      this.face(0xffffff, [-x, -y, 0], [x, -y, 0], [x, y, 0])
      this.face(0xffffff, [-x, -y, 0], [x, y, 0], [-x, y, 0])
    })
  }
  install(group: T.Group) {
    const night = { value: 1 }
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: T.DoubleSide,
    })
    mat.forceSinglePass = true
    const mesh = this.build(group, false, mat)
    mesh.name = 'carriage-glazing'
    const uv = new Float32Array(mesh.geometry.getAttribute('position').count * 2)
    for (let i = 0; i < uv.length; i += 12) uv.set([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], i)
    mesh.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.night = night
      const varying = 'varying vec2 paneUV; varying vec3 sight;\n'
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        paneUV=uv;
        vec3 ray=normalize(mvPosition.xyz);
        sight=inverseTransformDirection(reflect(ray,normalMatrix*normal),viewMatrix);`,
        )
      shader.fragmentShader =
        `
      uniform float night;
      float paneHash(vec2 p) {
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float frostNoise(vec2 p) {
        vec2 f=fract(p),i=floor(p);
        f=f*f*(3.-2.*f);
        return mix(mix(paneHash(i),paneHash(i+vec2(1,0)),f.x),
          mix(paneHash(i+vec2(0,1)),paneHash(i+vec2(1,1)),f.x),f.y);
      }
      ` +
        varying +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        vec2 q=abs(paneUV*2.-1.);
        float haze=frostNoise(paneUV*vec2(8.,6.))*.12+frostNoise(paneUV*29.)*.055;
        float crystals=paneHash(floor(paneUV*321.))*(1.-smoothstep(.002,.014,fwidth(paneUV.x)));
        float frost=smoothstep(.735,1.18,max(q.x,q.y)+haze+.046*crystals);
        float sky=smoothstep(-.26,.34,normalize(sight).y);
        float sheen=pow(max(0.,sin(14.*sight.x+3.*sight.y+4.*sight.z)),9.);
        vec3 ice=mix(vec3(.085,.168,.217),vec3(.61,.8,.95),sky)*(1.-night*.69);
        diffuseColor.rgb=ice+.075*sheen+frost*vec3(.29,.33,.36);
        diffuseColor.a=.094+.085*sky+sheen*.065+frost*.345;
      `,
        )
    }
    return night
  }
}

export function passengerWall(m: Coach, glass: Glazing, cz: number, car: number) {
  for (const side of [-1, 1]) {
    const yaw = (side * Math.PI) / 2
    const panel = (start: number, end: number) => {
      const half = (end - start) / 2
      m.at([side * 1.375, 0, cz + (start + end) / 2], yaw, () => m.wall(-half, half, 0.08))
    }
    let from = -6.08
    for (let i = 0; i < 6; i++) {
      const door = i === 0 || i === 5
      const centre = door ? (i === 0 ? -4.606 : 4.606) : (i - 2.5) * 1.763
      const z = cz + centre,
        w = door ? 1.17 : 1.414
      panel(from, centre - w / 2)
      from = centre + w / 2
      if (door) {
        m.at([side * 1.386, 1.723, z], yaw, () => {
          m.box(0x301f23, [0, -0.463, 0.004], [1.288, 1.018, 0.038])
          for (const s of [-1, 1]) {
            m.box(claret, [s * 0.618, 0.01, 0.007], [0.063, 1.977, 0.064])
            m.box(brass, [s * 0.59, 0.01, 0.034], [0.014, 1.911, 0.016])
            const offset = 0.298 * s
            m.box(wine, [offset, -0.473, 0.034], [0.571, 0.989, 0.047])
            m.box(0x622529, [offset, -0.535, 0.064], [0.426, 0.607, 0.018])
            m.box(0x84292d, [offset, -0.535, 0.076], [0.388, 0.565, 0.012])
            m.at([offset, 0.453, 0.03], 0, () => m.rim(wine, 0.582, 1.053, 0.042, 0.098, 0.126))
            m.at([offset, 0.453, 0.032], 0, () => m.rim(brass, 0.403, 0.868, 0.026, 0.019, 0.084))
            m.rod(brass, [s * 0.113, -0.135, 0.128], [s * 0.113, 0.041, 0.128], 0.012, 0.012, 10)
            for (const y of [-0.136, 0.041]) m.roundel(brass, s * 0.113, y, 0.096, 0.019, 0.067)
          }
          m.box(rubber, [0, 0, 0.015], [0.024, 1.97, 0.087])
          m.box(roof, [0, 1.019, 0], [1.364, 0.061, 0.178])
          m.box(rubber, [0, -1.031, 0.003], [1.34, 0.085, 0.238])
          m.box(brass, [0, -1.009, 0.116], [1.34, 0.035, 0.022])
          for (const s of [-1, 1]) {
            m.curve(
              brass,
              [
                [s * 0.716, -0.63, -0.01],
                [s * 0.716, -0.594, 0.059],
                [s * 0.716, 0.072, 0.059],
                [s * 0.716, 0.11, -0.01],
              ],
              0.013,
              12,
            )
          }
        })
        for (const s of [-1, 1]) glass.pane([side * 1.4, 2.176, z + s * 0.298], yaw, 0.399, 0.858)
      } else {
        m.at([side * 1.373, 2.19, z], yaw, () => {
          m.rim(wood, 1.523, 1.025, 0.052, 0.069, 0.126)
          m.rim(rubber, 1.396, 0.91, 0.034, 0.019, 0.084)
          m.box(wood, [0, 0.192, 0.034], [1.372, 0.033, 0.048])
          m.box(bronze, [0, -0.12, 0.034], [0.032, 0.612, 0.046])
          m.box(brass, [0, -0.398, 0.052], [0.116, 0.021, 0.03])
          m.box(wood, [0, -0.506, 0.026], [1.55, 0.048, 0.145])
          if ((i + car * 2) % 4 === 1) m.box(0xe4edf3, [0.14, -0.478, 0.076], [0.8, 0.022, 0.057])
        })
        glass.pane([side * 1.367, 2.19, z], yaw, 1.396, 0.936)
      }
    }
    panel(from, 6.08)
  }
}

export const paint = { wine, claret, ivory, brass, roof, rubber, wood, bronze }
