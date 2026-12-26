import * as T from 'three'
import { Batch, random } from '../../core/shapes'
import { RockBatch } from '../../core/outcrop'

export function makeSeaArch(scene: T.Scene, rock: T.Material) {
  // A continuous tube over the water with weathered shelves at both feet.
  const geometry = new T.BufferGeometry()
  const xyz: number[] = [],
    tint: number[] = [],
    triangles: number[] = []
  const color = new T.Color(),
    stone = new T.Color(0x80817c),
    moss = new T.Color(0x8eab58)
  const bands = 110,
    sides = 68
  for (let j = 0; j <= bands; j++) {
    const angle = -0.38 + ((Math.PI + 0.76) * j) / bands
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2
      const seam = 3.2 * s * (10.9 + 3.6 * Math.cos(a)) + 0.8 * Math.cos(a * 2) + 2 * c
      const joint = Math.abs(Math.sin(8 * a + 3.4 * angle + 0.46 * Math.sin(3 * a)))
      const ridge =
        0.31 * Math.sin(7 * angle + 2 * a) +
        0.19 * Math.cos(13 * angle - 3 * a) +
        0.09 * Math.sin(19 * angle + 5 * a) +
        (0.36 * (joint - 0.67) + 0.13 * Math.cos(seam)) * (1 - 0.62 * s)
      const r = (3.65 + 0.59 * Math.cos(2 * angle) + ridge) * Math.cos(a)
      const x = -60 + c * (8.1 + r) + 0.52 * Math.cos(3 * angle)
      const y = s * (10.9 + r) + 1.17 * Math.sin(2 * angle) + ridge * 0.65
      const z = 11 + (4.3 + ridge) * Math.sin(a) + 0.92 * Math.sin(4 * angle)
      xyz.push(x, y, z)
      const grass = T.MathUtils.smoothstep(s * Math.cos(a) + ridge * 0.28, 0.49, 0.86)
      color
        .set(0x485965)
        .lerp(stone, T.MathUtils.smoothstep(y, 0, 10))
        .lerp(moss, grass)
      color.multiplyScalar(0.79 + 0.23 * joint + 0.13 * Math.sin(y * 2.5 + angle * 4 + ridge) + 0.12 * ridge)
      tint.push(color.r, color.g, color.b)
      if (j === bands) continue
      const p = j * sides + i,
        q = j * sides + ((i + 1) % sides)
      triangles.push(p, p + sides, q, q, p + sides, q + sides)
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  const stoneArch = new T.Mesh(geometry, rock)
  stoneArch.castShadow = stoneArch.receiveShadow = true
  stoneArch.name = 'sea-arch'
  scene.add(stoneArch)
  const reef = new RockBatch(),
    rng = random(940)
  // The lower shelves lean away from the channel, leaving the hull and
  // the view through the opening clear at every point in the crossing.
  for (const [x, y, z, w, h, d] of [
    [-70.3, 1.1, 13.1, 2.8, 3.1, 2.55],
    [-68.7, 0.22, 15, 2.72, 1.44, 1.84],
    [-66.7, 1.52, 13, 1.64, 2.6, 1.94],
    [-69.9, 2.3, 8.6, 2.4, 2.7, 2.1],
    [-51.1, 0.2, 14.6, 2.91, 1.46, 1.83],
    [-49.1, 2.5, 13.4, 2.38, 3.55, 2.2],
    [-53.2, 1.1, 8.5, 1.98, 2.8, 2.24],
    [-50, 0.54, 7.2, 2.4, 1.46, 2.13],
  ]) {
    reef.stone(0x707574, [x, y, z], [w, h, d], [0.04, x * 0.12, x < -60 ? -0.18 : 0.14])
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const x = -60 + side * (7.5 + 6 * rng())
      const z = 11 + (rng() - 0.5) * 14
      const scale = 0.38 + rng() * 1.73
      reef.stone(
        i % 2 ? 0x54626a : 0x5e686d,
        [x, 0.06, z],
        [scale, scale * (0.45 + rng()), scale * 0.85],
        [0.25, rng() * 7, 0.16],
      )
    }
  }
  reef.build(scene, true, rock).name = 'arch-shelves'

  // Small windswept patches share the existing crown with the lone oak.
  const scrub = new Batch(true)
  for (const [j, i] of [
    [42, 2],
    [49, 64],
    [54, 3],
    [62, 1],
    [65, 65],
  ]) {
    const k = (j * sides + i) * 3
    for (let n = 0; n < 7; n++) {
      const w = 0.19 + rng() * 0.48
      scrub.lump(
        n % 2 ? 0x82994a : 0x5d793e,
        [xyz[k] + rng() - 0.5, xyz[k + 1] - 0.11, xyz[k + 2] + rng() - 0.5],
        [w, 0.66 * w, 0.81 * w],
        [0, n, 0.2],
      )
    }
  }
  scrub.build(scene, true)
}

// Lathed fuselage along local +X. The back is slate blue, the underside ivory.
function dolphin() {
  const sections = [
    [-1.42, 0.01, 0.055],
    [-1.19, 0.03, 0.074],
    [-0.85, 0.04, 0.125],
    [-0.42, 0.055, 0.218],
    [0.05, 0.07, 0.286],
    [0.48, 0.06, 0.264],
    [0.76, 0.052, 0.207],
    [0.9, 0.032, 0.119],
    [1, 0.006, 0.071],
    [1.2, 0.002, 0.055],
    [1.25, 0.003, 0.006],
  ]
  const pos: number[] = [],
    rgb: number[] = [],
    indices: number[] = []
  const sides = 16,
    col = new T.Color(),
    underside = new T.Color(0xcde5db)
  sections.forEach(([x, y, r], j) => {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2,
        cy = Math.cos(a)
      pos.push(x, y + r * cy, r * 0.82 * Math.sin(a))
      col.set(0x416787).lerp(underside, T.MathUtils.smoothstep(-cy, 0.12, 0.85))
      rgb.push(col.r, col.g, col.b)
      if (!j) continue
      const k = j * sides + i,
        next = j * sides + ((i + 1) % sides)
      indices.push(k - sides, next - sides, k, k, next - sides, next)
    }
  })
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  body.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  body.setIndex(indices)
  body.computeVertexNormals()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const mesh = new T.Mesh(body, mat)
  const fins = new Batch(true)
  fins.face(0x324f69, [-0.5, 0.18, 0], [0.06, 0.27, 0], [-0.51, 0.63, 0])
  for (const s of [-1, 1]) {
    fins.face(0x375875, [-1.15, 0.04, 0], [-1.58, 0.06, 0.49 * s], [-1.45, 0.03, 0])
    fins.face(0x50758a, [0.35, 0.04, 0.21 * s], [0.61, 0, 0.17 * s], [-0.07, -0.22, 0.56 * s])
    fins.lump(0x152733, [0.738, 0.067, 0.171 * s], [0.029, 0.028, 0.017], undefined, 2)
  }
  fins.build(mesh, false, mat)
  return mesh
}

export function dolphinPair(scene: T.Scene, period: number) {
  const adult = dolphin()
  const calf = adult.clone()
  calf.scale.setScalar(0.74)
  const pod = new T.Group()
  pod.add(adult, calf)
  scene.add(pod)
  const ripples = new T.Mesh(
    new T.RingGeometry(0.91, 1, 44).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xc6fff6, transparent: true, depthWrite: false }),
  )
  pod.add(ripples)
  // Keep the crossing in world space, even as the bow turns.
  const jumps = [4, 29, 46, 91, 115, 140]
  let last = -1
  return (boat: T.Group, travel: number, night: number) => {
    const seconds = travel % period
    const jump = jumps.findIndex((t) => t <= seconds && seconds < t + 4.8)
    pod.visible = jump >= 0
    if (jump < 0) {
      last = -1
      return false
    }
    const play = last !== jump
    if (play) {
      last = jump
      pod.position.set(0, 0, -10.4).applyAxisAngle(T.Object3D.DEFAULT_UP, boat.rotation.y).add(boat.position)
      pod.position.y = 0
      pod.rotation.y = boat.rotation.y + (jump % 2 ? Math.PI : 0)
    }
    const t = seconds - jumps[jump]
    for (const [i, fish] of pod.children.slice(0, 2).entries()) {
      const dt = t - 1.12 - i * 0.83
      const height = 1.59 - 0.28 * i
      const y = height - 4.9 * dt * dt
      fish.visible = y > -1.45
      fish.position.set(6 * dt - 1.15 * i, y, -1.58 * i)
      fish.rotation.z = Math.atan2(-9.8 * dt, 6)
    }
    const fade = Math.max(0, (t - 1.69) / 2.6)
    ripples.visible = fade > 0 && fade < 1
    ripples.position.set(3.4, 0.024, 0)
    ripples.scale.setScalar(0.25 + fade * 2.2)
    ripples.material.opacity = 0.59 * (1 - fade) * (1 - night * 0.5)
    return play
  }
}
