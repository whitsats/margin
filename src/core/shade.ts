import * as T from 'three'
import type { Point } from './model'

type Ground = (x: number, z: number) => number

// Broad occlusion and the finer shadow immediately around a support share
// one batch. Local coordinates keep the soft edge the same width on both
// the end of a long sill and the side of a small table leg.
export class ContactShadows {
  private coords: number[] = []
  private colors: number[] = []
  private local: number[] = []
  private indices: number[] = []

  add(p: Point, rx: number, rz: number, opacity = 0.44, yaw = 0, round = false, floor?: Ground) {
    this.project(p, rx, rz, opacity, yaw, round, floor, 0)
  }

  foot(p: Point, rx: number, rz: number, feather = 0.16, opacity = 0.56, yaw = 0, round = false, floor?: Ground) {
    this.project(p, rx, rz, opacity, yaw, round, floor, feather)
  }

  private project(
    [x, y, z]: Point,
    rx: number,
    rz: number,
    opacity: number,
    yaw: number,
    round: boolean,
    floor: Ground | undefined,
    feather: number,
  ) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const halfX = feather ? rx + feather : rx * 1.42
    const halfZ = feather ? rz + feather : rz * 1.42
    const start = this.coords.length / 3
    const vertex = (px: number, py: number, pz: number, u: number, v: number) => {
      this.coords.push(px, py + 0.0014, pz)
      this.colors.push(0, 0, 0, opacity)
      this.local.push(u, v, rx, rz, feather, Number(round))
    }
    let cols = 1,
      rows = 1
    if (floor) {
      // All four terrain grids have a one-metre spacing and the same
      // diagonal. Follow the actual triangles, including across creases.
      const ex = Math.abs(c) * halfX + Math.abs(s) * halfZ
      const ez = Math.abs(c) * halfZ + Math.abs(s) * halfX
      const x0 = Math.floor(x - ex),
        z0 = Math.floor(z - ez)
      cols = Math.ceil(x + ex) - x0
      rows = Math.ceil(z + ez) - z0
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const px = x0 + i,
            pz = z0 + j
          vertex(px, floor(px, pz), pz, c * (px - x) - s * (pz - z), s * (px - x) + c * (pz - z))
        }
    } else {
      for (const v of [-halfZ, halfZ])
        for (const u of [-halfX, halfX]) vertex(x + c * u + s * v, y, z - s * u + c * v, u, v)
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const k = start + j * (cols + 1) + i
        this.indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2)
      }
  }

  mount(scene: T.Object3D, name = 'contact-shadows') {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(this.coords, 3))
    geom.setAttribute('color', new T.Float32BufferAttribute(this.colors, 4))
    const local = new T.InterleavedBuffer(new Float32Array(this.local), 6)
    geom.setAttribute('shadowPatch', new T.InterleavedBufferAttribute(local, 4, 0))
    geom.setAttribute('shadowStyle', new T.InterleavedBufferAttribute(local, 2, 4))
    geom.setIndex(this.indices)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: `
        attribute vec4 color, shadowPatch;
        attribute vec2 shadowStyle;
        varying vec4 vPatch, vStyle;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position,1.);
          gl_Position = projectionMatrix * eye;
          vPatch = shadowPatch;
          vStyle = vec4(shadowStyle, color.a, -eye.z);
        }`,
      fragmentShader: `
        varying vec4 vPatch, vStyle;
        void main() {
          vec2 p = abs(vPatch.xy), r = vPatch.zw;
          float feather = vStyle.x;
          float falloff;
          if(feather > 0.) {
            float radius = min(r.x,r.y);
            float corner = min(.035,radius*.28);
            float d = length(max(p-r+corner,0.))-corner;
            if (vStyle.y > .5) d = (length(p/r)-1.)*radius;
            float t = clamp(d/feather,0.,1.);
            falloff = (1.-smoothstep(.0,1.,t))*(.41+.59*exp(-5.*t));
          } else {
            vec2 q = p/r;
            float t = vStyle.y > .5 ? length(q) : sqrt(length(q*q));
            falloff = 1.-smoothstep(.06,1.4,t);
          }
          float a = falloff * vStyle.z * (1.-smoothstep(18.,52.,vStyle.w));
          gl_FragColor = vec4(0.,0.,0.,a);
        }`,
    })
    const mesh = new T.Mesh(geom, mat)
    mesh.name = name
    mesh.renderOrder = -2
    mesh.raycast = () => {} // A feathered edge is never a physical surface.
    scene.add(mesh)
  }
}

/** Same local-to-world convention as Model.at, for feet and plinths. */
export function offsetPoint([x, y, z]: Point, yaw: number, dx: number, dz: number, dy = 0): Point {
  return [x + Math.cos(yaw) * dx + Math.sin(yaw) * dz, y + dy, z - Math.sin(yaw) * dx + Math.cos(yaw) * dz]
}

export class GroveShadows extends ContactShadows {
  constructor(readonly ground: Ground) {
    super()
  }

  tree(p: Point, r: number) {
    if (Math.abs(this.ground(p[0], p[2]) - p[1]) > 0.18) return
    this.add(p, 3.2 * r, 2.8 * r, 0.31, p[0], true, this.ground)
    this.foot(p, 1.13 * r, 1.13 * r, 1.2 * r, 0.48, 0, true, this.ground)
  }

  shrub(p: Point, size: number, angle: number) {
    this.add(p, 0.94 * size, 0.79 * size, 0.38, angle, true, this.ground)
  }
}
