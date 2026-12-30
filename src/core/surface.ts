import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { brass, Model, type Point } from './model'

// Piece-local coordinates keep the grain attached to rotated frames.
// finish 0: matte / painted metal (no grain)
// finish 1..3: wood grain rings + pores oriented along piece's longest axis (X/Y/Z)
// finish 4: mineral stone speckle & mottling
// finish 5: woven tatami / fabric
// finish 6: warm hand-troweled lime plaster / stucco
// finish 7: brushed brass, 8: glazed ware, 9: old painted iron
const craftSurfaceShader = `
varying vec3 vPiece;
varying float vFinish;
float grainHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float grainNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(grainHash(i), grainHash(i + vec2(1,0)), f.x),
             mix(grainHash(i + vec2(0,1)), grainHash(i + 1.), f.x), f.y) - .5;
}
float finishTone() {
  vec3 p = vPiece;
  float px = length(fwidth(p));
  float fine = 1. - smoothstep(.003, .028, px);
  if (vFinish < .5) return 1.;
  if (vFinish > 7.5) {
    vec2 uv = p.xy + p.z * vec2(.19,.77);
    return 1. + .16 * grainNoise(uv * 27.) + fine*.16 * grainNoise(uv * 228.);
  }
  if (vFinish > 6.5) {
    return .96 + .09*grainNoise(p.xz*17. + p.y*5.) + .06*fine*grainNoise(p.xy*vec2(35.,390.));
  }
  if (vFinish > 5.5) {
    vec2 uv = p.xy + p.z * vec2(.71, .53);
    float wash = grainNoise(uv * 2.3) + .55*grainNoise(uv*7.2);
    return 1. + .112*wash + .145*fine*grainNoise(uv * 67.);
  }
  if (vFinish > 4.5) {
    vec2 thread = vec2(p.x + .67*p.y,p.z + .87*p.y);
    vec2 weave = 1. - smoothstep(vec2(.001), vec2(.005), fwidth(thread));
    return 1. + .09*grainNoise(thread*6.) + dot(weave, sin(thread*vec2(642., 562.)) * vec2(.05,.075));
  }
  if (vFinish > 3.5) {
    vec2 uv = p.xz + p.y * vec2(.63, -.8);
    float crag = grainNoise(uv*4.7) + .62*grainNoise(uv*14.);
    float pit = grainNoise(uv*115.);
    return 1. + .29*crag + .16*grainNoise(uv*39.) + fine*(.31*pit - .23*smoothstep(.29,.47,pit));
  }
  vec3 q = vFinish < 1.5 ? p.xzy : (vFinish < 2.5 ? p.yxz : p.zxy);
  vec2 uv = vec2(q.x, q.y + q.z * .74);
  uv.y += .032 * grainNoise(uv * vec2(1.2, 5.)) + .01 * grainNoise(uv * vec2(3., 12.));
  float broad = grainNoise(uv * vec2(.61,7.7));
  float ripple = grainNoise(uv * vec2(.81, 36.));
  float band = sin(uv.y*316. + ripple*2.8 + broad*3.);
  float pores = grainNoise(uv * vec2(5.3, 185.));
  float latewood = smoothstep(.56,1.,band);
  float wear = 1. - smoothstep(.035,.14,px);
  return 1.02 + wear*(.17*broad + .26*ripple)
    + fine*(.23*pores - .119*latewood + .047*band);

}
`

export interface SurfacePalette {
  woods: Set<number>
  stones?: Set<number>
  plasters?: Set<number>
  weaves?: Set<number>
  glaze?: Set<number>
}

let sharedCraftMat: T.MeshLambertMaterial | undefined
let sharedCraftDoubleMat: T.MeshLambertMaterial | undefined
function getCraftMaterial(doubleSide = false) {
  if (!doubleSide && sharedCraftMat) return sharedCraftMat
  if (doubleSide && sharedCraftDoubleMat) return sharedCraftDoubleMat
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: doubleSide ? T.DoubleSide : T.FrontSide,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 pieceSpace; attribute float pieceKind; varying float vFinish; varying vec3 vPiece;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPiece=pieceSpace;vFinish=pieceKind;',
      )
    shader.fragmentShader =
      craftSurfaceShader +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb *= finishTone();',
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `vec3 eyeDir = normalize(vViewPosition);
        vec3 refl = inverseTransformDirection(reflect(-eyeDir, normal),viewMatrix);
        float edge = 1. - clamp(dot(normal,eyeDir),0.,1.);
        float gleam = pow(max(0.,dot(refl, normalize(vec3(-.56,.68,.46)))),28.);
        float skyHue = smoothstep(-.2,.8,refl.y);
        float energy = clamp(.19 + dot(outgoingLight,vec3(.38,.74,.32)),.22,1.);
        if(vFinish > 6.5){
          float horizon = smoothstep(-.15,.11,refl.y);
          float strip = 1.-smoothstep(.015,.126,abs(refl.y-.23));
          vec3 sky = mix(vec3(.13,.095,.052),vec3(.48,.68,.87),horizon);
          vec3 reflection = sky*(.41+.32*skyHue) + vec3(1.,.88,.67)*(.36*strip+gleam*1.4);
          if(vFinish < 7.5){
            outgoingLight *= .68 + .34*horizon;
            outgoingLight += energy*vec3(1.,.68,.31)*reflection*(.53+.44*edge);
          }else if(vFinish < 8.5){
            outgoingLight += energy*(.13+.33*edge*edge)*reflection;
          }else{
            outgoingLight += energy*(.13+.13*edge)*reflection;
          }
        }else if(vFinish > .5 && vFinish < 3.5){
          outgoingLight += energy*vec3(.052,.034,.021)*(edge*edge*skyHue+.62*gleam);
        }
        #include <opaque_fragment>`,
    )
  }
  material.customProgramCacheKey = () => (doubleSide ? 'craft-surface-v3-double' : 'craft-surface-v3')
  material.userData.shared = true
  if (doubleSide) sharedCraftDoubleMat = material
  else sharedCraftMat = material
  return material
}

/**
 * Single-draw architectural batch with chamfered RoundedBoxGeometry bevels,
 * smooth 20-sided columns, and anti-aliased procedural wood / stone / plaster grain.
 */
export class CraftModel extends Model {
  private bevels = new Map<string, RoundedBoxGeometry>()
  private finish: number[] = []
  private grainCoords: number[] = []

  constructor(private readonly palette: SurfacePalette) {
    super(true)
  }

  private mark(first: number, c: T.ColorRepresentation, axis: number) {
    let kind = 0
    if (typeof c === 'number') {
      if (c === brass || c === 0xc98c3e || c === 0xd59a4d) kind = 7
      else if (this.palette.stones?.has(c)) kind = 4
      else if (this.palette.glaze?.has(c) || c === 0xf4debb || c === 0x325b79 || c === 0x5b9389) kind = 8
      else if (c === 0x34474b || c === 0x374044 || c === 0x323f44) kind = 9
      else if (this.palette.weaves?.has(c)) kind = 5
      else if (this.palette.plasters?.has(c)) kind = 6
      else if (this.palette.woods.has(c)) kind = axis
    }
    // Plain curves between finished pieces otherwise turn these into sparse dictionaries.
    while (this.finish.length < first / 3) this.finish.push(0)
    while (this.grainCoords.length < first) this.grainCoords.push(0)
    for (let i = first; i < this.positions.length; i += 3) {
      this.finish[i / 3] = kind
      this.grainCoords[i] = this.positions[i]
      this.grainCoords[i + 1] = this.positions[i + 1]
      this.grainCoords[i + 2] = this.positions[i + 2]
    }
  }

  override face(c: T.ColorRepresentation, a: Point, b: Point, d: Point) {
    const first = this.positions.length
    super.face(c, a, b, d)
    this.mark(first, c, 0)
  }

  override lump(c: T.ColorRepresentation, p: Point, size: Point, r: Point = [0, 0, 0], detail = 0, shade = 0.24) {
    const first = this.positions.length
    super.lump(c, p, size, r, detail, shade)
    this.mark(first, c, 2)
  }

  override bead(c: T.ColorRepresentation, p: Point, size: Point, r: Point = [0, 0, 0], detail = 0, shade = 0.14) {
    const first = this.positions.length
    super.bead(c, p, size, r, detail, shade)
    this.mark(first, c, 2)
  }

  override box(c: T.ColorRepresentation, p: Point, size: Point, rot: Point = [0, 0, 0]) {
    const first = this.positions.length
    const shortest = Math.min(...size)
    if (shortest >= 0.055 && Math.max(...size) > 0.14) {
      const key = size.join()
      let shape = this.bevels.get(key)
      if (!shape) {
        const radius = Math.min(shortest * 0.15, 0.028)
        shape = new RoundedBoxGeometry(...size, 1, radius)
        this.bevels.set(key, shape)
      }
      this.put(shape, c, p, [1, 1, 1], rot, 0)
    } else {
      super.box(c, p, size, rot)
    }
    const grainAxis = size.indexOf(Math.max(...size)) + 1
    this.mark(first, c, grainAxis)
    if (typeof c === 'number' && this.palette.woods.has(c) && rot.some((v) => v !== 0)) {
      // The grain runs along an individual plank, even when its parent and
      // the plank itself have two different construction frames.
      const v = new T.Vector3()
      const inv = new T.Quaternion().setFromEuler(new T.Euler(...rot, 'YXZ')).invert()
      for (let i = first; i < this.positions.length; i += 3) {
        v.set(
          this.positions[i] - p[0],
          this.positions[i + 1] - p[1],
          this.positions[i + 2] - p[2],
        ).applyQuaternion(inv)
        this.grainCoords[i] = v.x + p[0]
        this.grainCoords[i + 1] = v.y + p[1]
        this.grainCoords[i + 2] = v.z + p[2]
      }
    }
  }

  // A painted surface can still use a palette finish (e.g. stone or woven cloth).
  override patch(
    cols: number,
    rows: number,
    sample: Parameters<Model['patch']>[2],
    wrap = false,
    finish?: number,
  ) {
    const first = this.positions.length
    super.patch(cols, rows, sample, wrap)
    if (finish !== undefined) this.mark(first, finish, 2)
  }

  override fabric(shape: T.BufferGeometry, color: number) {
    const first = this.positions.length
    super.fabric(shape, color)
    this.mark(first, color, 0)
    for (let i = first; i < this.positions.length; i += 3) this.finish[i / 3] = 5
  }

  override lathe(color: number, at: Point, profile: [number, number][], sides = 24) {
    const first = this.positions.length
    super.lathe(color, at, profile, sides)
    this.mark(first, color, 2)
  }

  override tube(
    c: T.ColorRepresentation,
    p: Point,
    top: number,
    base: number,
    length: number,
    sides = 8,
    rotation: Point | T.Quaternion = [0, 0, 0],
  ) {
    const first = this.positions.length
    super.tube(c, p, top, base, length, Math.max(sides, base > 0.09 ? 20 : 8), rotation)
    this.mark(first, c, rotation instanceof T.Quaternion ? 3 : 2)
  }

  mount(parent: T.Object3D, cast = true, doubleSide = false) {
    const kinds = new Float32Array(this.positions.length / 3)
    kinds.set(this.finish)
    const mesh = this.build(parent, cast, getCraftMaterial(doubleSide))
    const coords = new Float32Array(kinds.length * 3)
    coords.set(this.grainCoords)
    this.grainCoords.length = 0
    mesh.geometry.setAttribute('pieceSpace', new T.BufferAttribute(coords, 3))
    mesh.geometry.setAttribute('pieceKind', new T.BufferAttribute(kinds, 1))
    for (const geo of this.bevels.values()) geo.dispose()
    this.bevels.clear()
    this.finish.length = 0
    return mesh
  }
}
