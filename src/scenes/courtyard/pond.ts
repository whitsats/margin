import * as T from 'three'
import { worldRayVert, type SkyController } from '../../core/atmosphere'
import { Batch, random } from '../../core/shapes'
import { waterY } from './terrain'

// Smooth FBM pond water shader: gentle breeze ripples, shallow shore tint,
// warm maple/ginkgo reflection gradient, sky Fresnel & fine sun/moon sparkles (zero polka-dot spots).
const pondFragment = `
varying vec3 worldRay;
uniform sampler2D tex;
uniform vec3 sun, horizon;
uniform float time, night;
float n(vec2 p){
  vec2 f = fract(p);
  return texture2D(tex, (floor(p) + f * f * (3. - 2. * f) + .5) / 256.).r;
}
float fbm(vec2 p){
  float v = .55 * n(p);
  mat2 m = mat2(1.65, -1.15, 1.15, 1.65);
  v += .28 * n(m * p);
  v += .17 * n(m * m * p);
  return v;
}
void main(){
  vec2 p = worldRay.xz;
  float ang = atan(p.y + 2.5, p.x);
  float wobble = 1. + 0.06 * sin(ang * 3. + 0.5) + 0.04 * cos(ang * 5. - 0.8);
  vec2 local = (p - vec2(0., -2.5)) / vec2(9.7 * wobble, 6.9 * wobble);
  float edge = length(local);
  if (edge > 1.04) discard;

  vec3 view = worldRay - cameraPosition;
  vec3 ray = normalize(view);

  float drift = time * 0.16;
  float w1 = fbm(p * 0.72 + vec2(drift, -drift * 0.6));
  float w2 = fbm(p * 1.45 - vec2(drift * 0.8, drift * 0.5) + w1 * 0.5);
  float ripple = w1 * 0.55 + w2 * 0.45;

  // Deep jade-teal center warming gently toward mossy-amber shallows along the stone edge.
  vec3 deepDay = vec3(0.14, 0.31, 0.31);
  vec3 shallowDay = vec3(0.28, 0.41, 0.33);
  vec3 deepNight = vec3(0.06, 0.11, 0.18);
  vec3 shallowNight = vec3(0.11, 0.18, 0.24);
  float shore = smoothstep(0.55, 0.98, edge);
  vec3 water = mix(
    mix(deepDay, shallowDay, shore),
    mix(deepNight, shallowNight, shore),
    night * 0.88
  );

  // Soft painterly reflection of surrounding crimson maple & golden ginkgo canopy.
  float canopyNoise = fbm(p * 0.36 + vec2(w1 * 0.35, w2 * 0.28));
  vec3 canopyCol = mix(vec3(0.68, 0.32, 0.16), vec3(0.84, 0.62, 0.22), smoothstep(0.35, 0.7, canopyNoise));
  water = mix(water, canopyCol, shore * 0.24 * (1. - night * 0.75) + 0.06 * canopyNoise * (1. - night));

  // Subtle horizontal surface ripple streaks & Fresnel sky reflection.
  water += vec3(0.025, 0.036, 0.032) * (ripple - 0.5) * (1. - night * 0.55);
  float fresnel = pow(1. - abs(ray.y), 3.6);
  water = mix(water, horizon, fresnel * 0.46);

  // Fine high-frequency sun/moon sparkle threads rather than round blobs.
  float beam = pow(max(0., dot(normalize(ray.xz), normalize(sun.xz))), 10.);
  float spark = smoothstep(0.76 - beam * 0.16, 0.84 - beam * 0.12, w1 * w2 * 1.38);
  water += mix(vec3(1.0, 0.93, 0.78), vec3(0.52, 0.7, 0.9), night) * spark * (0.35 + beam * 0.45);

  // Delicate translucent edge fade where water meets the mossy bank stones.
  float alpha = mix(0.95, 0.72, smoothstep(0.84, 1.03, edge));
  gl_FragColor = vec4(water, alpha);
}`

export function createPondAndLeaves(scene: T.Scene, sky: SkyController) {
  const rnd = random(606)

  const pond = new T.Mesh(
    new T.PlaneGeometry(26, 20).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: {
        tex: { value: sky.tex },
        sun: { value: sky.sunDir },
        horizon: { value: sky.horizon },
        time: sky.timeUniform,
        night: sky.nightUniform,
      },
      transparent: true,
      vertexShader: worldRayVert,
      fragmentShader: pondFragment,
    }),
  )
  pond.position.set(0, waterY, -2.5)
  scene.add(pond)

  // Floating lily pads, lotus blossoms, and a few fallen maple leaves resting gently on the water.
  const pads = new Batch()
  const padPositions: [number, number, number][] = [
    [-5.8, -0.3, 0.42],
    [-6.6, -1.0, 0.32],
    [-5.1, -1.4, 0.36],
    [5.8, -4.5, 0.44],
    [6.5, -3.7, 0.31],
    [4.9, -5.1, 0.37],
    [-4.3, -5.5, 0.38],
    [4.5, 0.7, 0.35],
    [5.3, 1.2, 0.28],
  ]
  for (const [px, pz, r] of padPositions) {
    pads.tube(0x466f3e, [px, waterY + 0.014, pz], r, r, 0.022, 10)
    if (rnd() < 0.42) {
      pads.lump(0xf7dcd6, [px + r * 0.22, waterY + 0.075, pz], [0.11, 0.07, 0.11], [0, rnd() * 6, 0], 0, 0.14)
    }
  }
  const floatLeafCols = [0xd64129, 0xeb6c2e, 0xf2c13c]
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2
    const rad = 0.25 + rnd() * 0.68
    const lx = Math.cos(a) * 8.4 * rad
    const lz = -2.5 + Math.sin(a) * 5.8 * rad
    pads.box(floatLeafCols[i % 3], [lx, waterY + 0.012, lz], [0.14, 0.008, 0.11], [0, rnd() * 6, 0])
  }
  pads.build(scene, false)

  // Graceful koi fish gliding beneath the mirror surface.
  const koiColors = [0xee5b2f, 0xf6f1e4, 0xf29f33, 0xd63928, 0xf4c44e, 0xe85a32, 0xf7eee0, 0xdd492c]
  const koiList = koiColors.map((col, idx) => {
    const b = new Batch()
    b.lump(col, [0, 0, 0.06], [0.11, 0.07, 0.27], [0, 0, 0], 1, 0.1)
    b.face(0xf8f1e4, [0, 0.01, -0.17], [-0.11, 0.01, -0.39], [0.11, 0.01, -0.39])
    b.face(col, [0.05, 0, 0.08], [0.2, -0.02, -0.02], [0.04, 0, -0.04])
    b.face(col, [-0.05, 0, 0.08], [-0.2, -0.02, -0.02], [-0.04, 0, -0.04])
    const mesh = b.build(scene, false, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    const side = idx % 2 === 0 ? -1 : 1
    return {
      mesh,
      cx: side * (3.7 + (idx % 3) * 1.15),
      cz: -2.5 + ((idx % 4) - 1.5) * 1.35,
      rx: 1.4 + rnd() * 1.3,
      rz: 1.0 + rnd() * 1.15,
      speed: (0.22 + rnd() * 0.14) * (idx % 2 === 0 ? 1 : -1),
      phase: rnd() * Math.PI * 2,
    }
  })

  // Delicate drifting autumn maple & ginkgo leaves (smaller and more natural).
  const leafCount = 240
  const leafGeo = new T.BufferGeometry()
  leafGeo.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.065, 0, -0.055, 0.072, 0.008, -0.03, 0.008, 0, 0.085], 3),
  )
  leafGeo.computeVertexNormals()
  const leafMat = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const leavesMesh = new T.InstancedMesh(leafGeo, leafMat, leafCount)
  const leafPalette = [0xd93f2b, 0xee6c30, 0xf2bf3c, 0xc42d27, 0xf5cf51]
  const color = new T.Color()
  const leafData = Array.from({ length: leafCount }, (_, i) => {
    leavesMesh.setColorAt(i, color.set(leafPalette[i % leafPalette.length]))
    return {
      x: (rnd() - 0.5) * 38,
      z: (rnd() - 0.5) * 40 + 2,
      y0: 3.6 + rnd() * 11.5,
      speed: 0.38 + rnd() * 0.42,
      sway: 0.65 + rnd() * 1.05,
      phase: rnd() * Math.PI * 2,
      scale: 0.72 + rnd() * 0.65,
    }
  })
  leavesMesh.frustumCulled = false
  scene.add(leavesMesh)

  const dummy = new T.Object3D()

  return (time: number) => {
    for (const k of koiList) {
      const a = time * k.speed + k.phase
      const x = k.cx + Math.cos(a) * k.rx
      const z = k.cz + Math.sin(a) * k.rz
      const vx = -Math.sin(a) * k.rx * k.speed
      const vz = Math.cos(a) * k.rz * k.speed
      k.mesh.position.set(x, waterY - 0.13, z)
      k.mesh.rotation.y = Math.atan2(vx, vz) + Math.sin(time * 4.5 + k.phase) * 0.08
    }

    for (let i = 0; i < leafCount; i++) {
      const d = leafData[i]
      const h = 11.5
      const y = 3.6 + (((d.y0 - time * d.speed) % h) + h) % h
      const x = d.x + Math.sin(time * d.sway + d.phase) * 1.4 + Math.cos(time * 0.35 + i) * 0.45
      const z = d.z + Math.cos(time * d.sway * 0.8 + d.phase) * 1.2
      dummy.position.set(x, y, z)
      dummy.rotation.set(
        Math.sin(time * 1.7 + d.phase) * 0.85,
        time * 0.9 + d.phase,
        Math.cos(time * 1.5 + d.phase) * 0.75,
      )
      dummy.scale.setScalar(d.scale)
      dummy.updateMatrix()
      leavesMesh.setMatrixAt(i, dummy.matrix)
    }
    leavesMesh.instanceMatrix.needsUpdate = true
  }
}
