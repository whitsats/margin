import * as T from 'three'

/** Seeded, so the footpath and the grove always line up across visits. */
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export const mix = T.MathUtils.lerp
export const clamp = (v: number) => T.MathUtils.clamp(v, 0, 1)
export const smooth = (a: number, b: number, x: number) => {
  const v = clamp((x - a) / (b - a))
  return v * v * (3 - 2 * v)
}
export type XYZ = [number, number, number]

const cube = new T.BoxGeometry()
const poly = new T.DodecahedronGeometry(1)
const rock = new T.IcosahedronGeometry(1, 0)
const rounded = new T.IcosahedronGeometry(1, 1)
const berrySphere = new T.SphereGeometry(1, 7, 4)
const smoothSphere = new T.SphereGeometry(1, 9, 6)
const cyl = new Map<string, T.CylinderGeometry>()
const point = new T.Vector3(),
  mat = new T.Matrix4(),
  rotation = new T.Quaternion()
const scale = new T.Vector3(),
  euler = new T.Euler(),
  color = new T.Color()
const up = new T.Vector3(0, 1, 0),
  axis = new T.Vector3()
const normalMatrix = new T.Matrix3(),
  normal = new T.Vector3(),
  edge = new T.Vector3()

let sharedSmoothMat: T.MeshLambertMaterial | undefined
let sharedFlatMat: T.MeshLambertMaterial | undefined
function defaultBatchMaterial(smooth: boolean) {
  if (smooth) {
    if (!sharedSmoothMat) {
      sharedSmoothMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: false })
      sharedSmoothMat.userData.shared = true
    }
    return sharedSmoothMat
  }
  if (!sharedFlatMat) {
    sharedFlatMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
    sharedFlatMat.userData.shared = true
  }
  return sharedFlatMat
}

/** Static low-poly primitives baked into one vertex-coloured draw per batch. */
export class Batch {
  positions: number[] = []
  colors: number[] = []
  protected readonly normals: number[] = []

  // Keep the source normals before expanding indexed geometry. Recomputing them
  // afterwards would give every triangle an independent lighting direction.
  constructor(
    readonly smoothNormals = false,
    private readonly openTwigs = false,
  ) {}

  protected put(
    geometry: T.BufferGeometry,
    rgb: T.ColorRepresentation,
    p: XYZ,
    size: XYZ,
    r: XYZ | T.Quaternion,
    variation: number,
  ) {
    const q = r instanceof T.Quaternion ? r : rotation.setFromEuler(euler.set(...r, 'YXZ'))
    mat.compose(point.set(...p), q, scale.set(...size))
    const pos = geometry.getAttribute('position'),
      index = geometry.index
    const source = geometry === rock || geometry === poly ? pos : geometry.getAttribute('normal')
    if (this.smoothNormals) normalMatrix.getNormalMatrix(mat)
    color.set(rgb)
    const n = index?.count ?? pos.count
    for (let i = 0; i < n; i++) {
      const j = index ? index.getX(i) : i
      point.fromBufferAttribute(pos, j).applyMatrix4(mat)
      if (this.smoothNormals) {
        normal.fromBufferAttribute(source, j).applyNormalMatrix(normalMatrix)
        this.normals.push(normal.x, normal.y, normal.z)
      }
      const a = 1 + (variation * (point.y - p[1])) / Math.max(...size)
      this.positions.push(point.x, point.y, point.z)
      this.colors.push(color.r * a, color.g * a, color.b * a)
    }
  }
  box(c: T.ColorRepresentation, p: XYZ, s: XYZ, r: XYZ = [0, 0, 0]) {
    this.put(cube, c, p, s, r, 0)
  }
  lump(c: T.ColorRepresentation, p: XYZ, s: XYZ, r: XYZ = [0, 0, 0], detail = 0, shade = 0.24) {
    this.put([rock, poly, rounded][detail], c, p, s, r, shade)
  }
  bead(c: T.ColorRepresentation, p: XYZ, s: XYZ, r: XYZ = [0, 0, 0], detail = 0, shade = 0.14) {
    this.put(detail ? smoothSphere : berrySphere, c, p, s, r, shade)
  }
  tube(
    c: T.ColorRepresentation,
    p: XYZ,
    top: number,
    base: number,
    length: number,
    sides = 8,
    r: XYZ | T.Quaternion = [0, 0, 0],
  ) {
    // Thin branches start inside the parent bough and end in a leaf cluster.
    const open = this.openTwigs && top < 0.08
    const key = sides + ':' + (top / base).toFixed(3) + (open ? ':open' : '')
    if (!cyl.has(key)) cyl.set(key, new T.CylinderGeometry(top / base, 1, 1, sides, 1, open))
    this.put(cyl.get(key)!, c, p, [base, length, base], r, 0.08)
  }
  rod(c: T.ColorRepresentation, a: XYZ, b: XYZ, radius: number, tip = radius, sides = 6) {
    axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const len = axis.length()
    if (len < 1e-6) return
    this.tube(
      c,
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      tip,
      radius,
      len,
      sides,
      rotation.setFromUnitVectors(up, axis.normalize()),
    )
  }
  /** One corner of a smooth triangle in a precomputed surface. */
  vertex(p: T.Vector3, n: T.Vector3, c: T.Color) {
    this.positions.push(p.x, p.y, p.z)
    if (this.smoothNormals) this.normals.push(n.x, n.y, n.z)
    this.colors.push(c.r, c.g, c.b)
  }
  face(c: T.ColorRepresentation, a: XYZ, b: XYZ, d: XYZ) {
    this.positions.push(...a, ...b, ...d)
    if (this.smoothNormals) {
      normal
        .set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        .cross(edge.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]))
        .normalize()
      for (let i = 0; i < 3; i++) this.normals.push(normal.x, normal.y, normal.z)
    }
    color.set(c)
    for (let i = 0; i < 3; i++) this.colors.push(color.r, color.g, color.b)
  }
  /** Bake once, including for models that will be instanced. */
  toGeometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    if (this.smoothNormals) g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    else g.computeVertexNormals()
    this.positions.length = this.colors.length = this.normals.length = 0
    return g
  }

  build(
    parent: T.Object3D,
    cast = true,
    material: T.Material = defaultBatchMaterial(this.smoothNormals),
  ) {
    const mesh = new T.Mesh(this.toGeometry(), material)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}
