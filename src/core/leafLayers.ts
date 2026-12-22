import * as T from 'three'
import type { XYZ } from './shapes'
import { leafInk, type Spray } from './leafInk'
import { makeShoot } from './shoot'

// The underlying canopy is always drawn. Fade only the added fine detail,
// with the same full-size geometry in every frame. Individual leaf tips
// arrive at slightly different distances rather than switching as one tree.
const reach = 14.5
const full = 7.8
const leafCoverage = `
  #ifdef ALPHA_TO_COVERAGE
    diffuseColor.a*=vLeafCover;
    if(diffuseColor.a<.01)discard;
  #else
    // Keep the cutout attached to the leaf on non-multisampled targets.
    vec2 cell=floor(vMapUv*vec2(731.,571.));
    float grain=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
    if(grain>=vLeafCover)discard;
  #endif
`

function material(clock: { value: number }) {
  const m = new T.MeshLambertMaterial({
    map: leafInk(),
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.42,
    alphaToCoverage: true,
  })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.leafTime = clock
    shader.vertexShader =
      'varying float vLeafCover; uniform float leafTime; attribute vec2 flutter;\n' +
      shader.vertexShader
        .replace(
          '#include <color_vertex>',
          `
       #include <color_vertex>
       if(flutter.x<0.) vColor=color*vec3(.854,.913,.981);
     `,
        )
        .replace(
          '#include <defaultnormal_vertex>',
          `
       #include <defaultnormal_vertex>
       // Use the upper surface for transmitted light on hanging foliage.
       vec3 sky=mat3(viewMatrix)*vec3(0.,1.,0.);
       transformedNormal=normalize(transformedNormal);
       if(flutter.x>=0.){
         if(dot(transformedNormal,sky)<0.) transformedNormal=-transformedNormal;
         transformedNormal=normalize(transformedNormal+sky*.68);
       }
     `,
        )
        .replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       vec3 bud=instanceMatrix[3].xyz;
       float stagger=1.3*(.5+.5*cos(flutter.y+dot(bud,vec3(1.7,.56,2.2))));
       vLeafCover=1.-smoothstep(${full.toFixed(1)}+stagger,${reach.toFixed(1)}-1.3+stagger,distance(cameraPosition,bud));
       float phase=dot(bud,vec3(.47,.16,.31));
       float wind=sin(leafTime*1.1+phase)+.35*sin(leafTime*2.1+.63*phase);
       float ripple=sin(leafTime*3.29+phase+flutter.y)*max(0.,flutter.x);
       transformed.x+=.025*wind*length(position);
       transformed.y+=.032*ripple+.014*position.x*wind;
     `,
        )
    shader.fragmentShader =
      'varying float vLeafCover;\n' +
      shader.fragmentShader
        .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + leafCoverage)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal*=faceDirection;')
        .replace(
          '#include <opaque_fragment>',
          `
       outgoingLight+=diffuseColor.rgb*reflectedLight.indirectDiffuse.g*vec3(.205,.174,.125);
       #include <opaque_fragment>
     `,
        )
  }
  return m
}

// Immutable placements. Rebuild the neighbourhood every half metre and
// filter only those nearby shoots against the actual view on each frame.
export class LeafLayers {
  private readonly records = new Map<Spray | 'sprig', number[]>()
  private readonly matrix = new T.Matrix4()
  private readonly tint = new T.Color()
  private readonly axis = new T.Vector3()
  private readonly side = new T.Vector3()
  private readonly up = new T.Vector3()

  private save(type: Spray | 'sprig', col: number) {
    let list = this.records.get(type)
    if (!list) this.records.set(type, (list = []))
    const c = this.tint.setHex(col)
    list.push(...this.matrix.elements, c.r, c.g, c.b)
  }

  crown(type: Spray | 'sprig', col: number, p: XYZ, r: XYZ, yaw: number) {
    this.matrix
      .makeRotationY(yaw)
      .scale(this.axis.fromArray(r))
      .setPosition(...p)
    this.save(type, col)
  }

  branch(type: 'fir' | 'snow', col: number, p: XYZ, q: XYZ, width: number) {
    const axis = this.axis.set(q[0] - p[0], q[1] - p[1], q[2] - p[2])
    const side = this.side.set(axis.z, 0, -axis.x)
    if (side.lengthSq() < 1e-9) side.set(1, 0, 0)
    side.setLength(width)
    this.up.crossVectors(axis, side).setLength(width)
    this.matrix.makeBasis(side, this.up, axis).setPosition(...p)
    this.save(type, col)
  }

  mount(scene: T.Scene, clock: { value: number }) {
    if (!this.records.size) return
    const leaves = material(clock)
    const batches = Array.from(this.records, ([kind, values]) => {
      const count = values.length / 19
      const mesh = new T.InstancedMesh(makeShoot(kind), leaves, count)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(
        T.DynamicDrawUsage,
      )
      mesh.name = 'near-' + kind
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      mesh.visible = false
      scene.add(mesh)
      const data = new Float32Array(values)
      // Enclose each entire bent shoot, including motion at the tips.
      mesh.geometry.computeBoundingSphere()
      const bound = mesh.geometry.boundingSphere!
      const radius = bound.radius + bound.center.length() + 0.14
      const radii = new Float32Array(count)
      for (let i = 0; i < count; i++) radii[i] = radius * this.matrix.fromArray(data, i * 19).getMaxScaleOnAxis()
      return {
        mesh,
        data,
        radii,
        candidates: new Uint32Array(count),
        near: 0,
        drawn: new Int32Array(count).fill(-1),
      }
    })
    this.records.clear()
    const last = new T.Vector3(Infinity, Infinity, Infinity)
    const eye = new T.Vector3()
    const view = new T.Frustum()
    const projection = new T.Matrix4()
    const sphere = new T.Sphere()

    // The scene hook runs after the camera is positioned (including
    // telescope tracking) but before WebGL uploads the instance buffers.
    const previous = scene.onBeforeRender
    const collect: typeof previous = (...args) => {
      previous.apply(scene, args)
      const camera = args[2]
      // A secondary camera without the near leaves must not replace the
      // instance selection of the walking camera mid-frame.
      if (!camera.layers.test(batches[0].mesh.layers)) return
      eye.setFromMatrixPosition(camera.matrixWorld)
      if (last.distanceToSquared(eye) >= 0.25) {
        last.copy(eye)
        for (const batch of batches) {
          const { data, candidates } = batch
          batch.near = 0
          for (let j = 0; j < data.length; j += 19) {
            const x = data[j + 12] - eye.x,
              y = data[j + 13] - eye.y,
              z = data[j + 14] - eye.z
            if (x * x + y * y + z * z < (reach + 0.55) ** 2) candidates[batch.near++] = j
          }
        }
      }
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      for (const { mesh, data, near, candidates, drawn, radii } of batches) {
        const matrices = mesh.instanceMatrix,
          colors = mesh.instanceColor!
        let count = 0,
          changed = false
        for (let i = 0; i < near; i++) {
          const j = candidates[i]
          sphere.center.fromArray(data, j + 12)
          sphere.radius = radii[j / 19]
          if (!view.intersectsSphere(sphere)) continue
          if (drawn[count] !== j) {
            changed = true
            drawn[count] = j
            for (let k = 0; k < 16; k++) matrices.array[count * 16 + k] = data[j + k]
            colors.setXYZ(count, data[j + 16], data[j + 17], data[j + 18])
          }
          count++
        }
        mesh.visible = count > 0
        mesh.count = count
        if (changed)
          for (const a of [matrices, colors]) {
            a.clearUpdateRanges()
            a.addUpdateRange(0, count * a.itemSize)
            a.needsUpdate = true
          }
      }
    }
    scene.onBeforeRender = collect
    batches[0].mesh.addEventListener('dispose', () => {
      if (scene.onBeforeRender === collect) scene.onBeforeRender = previous
    })
  }
}
