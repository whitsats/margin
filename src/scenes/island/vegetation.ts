import * as T from 'three'
import { Batch, random, type XYZ } from '../../core/shapes'
import { buildBroadleafTree, buildCypressTree } from '../../core/trees'
import { clearing, ground, shore, trailDistance, deck, pathX } from './terrain'
import type { Obstacle } from './landmarks'

const leaves = [0x377756, 0x40844e, 0x689442, 0x96af40, 0xb6be4c]
const grassColors = [0xabc952, 0xc3d45c, 0xd7d974, 0x8db945, 0x92c056, 0x71a34a]
const rockColors = [0x867a6e, 0x76685e, 0xa49982, 0x655f5d, 0x978c79]

function windy(clock: { value: number }, flowers = false) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      float phase=dot(root.xz,vec2(.7,.52));
      float breeze=sin(phase-clock*1.9)+.39*cos(clock*3.-phase*2.6);
      transformed.x+=position.y*position.y*breeze*${flowers ? '.085' : '.19'};
      transformed.z+=position.y*.062*sin(phase-clock*1.8);
    `,
      )
    if (flowers)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n if (color.b < .999) vColor.xyz=color;',
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal *= faceDirection;',
    )
  }
  mat.customProgramCacheKey = () => (flowers ? 'wind-flowers' : 'wind-grass')
  return mat
}

function blades(count: number) {
  const b = new Batch(),
    rnd = random(1)
  for (let i = 0; i < count; i++) {
    const x = (rnd() - 0.5) * 0.86,
      z = (rnd() - 0.5) * 0.86
    const a = rnd() * 6.28,
      dx = Math.sin(a) * 0.055,
      dz = Math.cos(a) * 0.055
    const h = 0.53 + rnd() * 0.62
    const l: XYZ = [x - dx, -0.12, z - dz],
      r: XYZ = [x + dx, -0.12, z + dz]
    const m: XYZ = [x + dx * 1.1, h * 0.57, z + dz],
      top: XYZ = [x + 0.08 + x * 0.42, h, z + z * 0.41]
    b.face(0xffffff, l, r, m)
    b.face(0xffffff, l, m, top)
    for (let k = 0; k < 6; k++) {
      const t = [0.35, 0.34, 0.96, 0.35, 0.96, 1.47][k]
      b.colors.splice(b.colors.length - 18 + k * 3, 3, t, t, 0.76 * t)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  const normals = []
  for (let i = 0; i < b.colors.length / 3; i++) normals.push(0, 1, 0)
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g
}
function flower(distant = false) {
  const b = new Batch()
  if (!distant) {
    b.rod(0x528039, [0, -0.09, 0], [0.04, 0.84, -0.02], 0.014, 0.009, 3)
    b.face(0x699632, [0, 0.16, 0], [0.22, 0.46, 0.06], [0.04, 0.33, -0.04])
    b.face(0x88a534, [0, 0.29, 0], [-0.18, 0.49, -0.09], [0.04, 0.42, -0.02])
  } else b.face(0x528039, [-0.04, -0.09, 0], [0.02, -0.09, 0], [0.04, 0.84, 0])
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const p = (k: number, r: number, y: number): XYZ => [
      0.04 + r * Math.sin(k),
      y + 0.09 * Math.cos(k),
      -0.02 + r * Math.cos(k),
    ]
    const center: XYZ = [0.04, 0.82, -0.02]
    const l = p(a - 0.45, 0.16, 0.84),
      r = p(a + 0.45, 0.16, 0.84)
    b.face(0xffffff, center, l, r)
    if (!distant) b.face(0xffffff, l, p(a, 0.195, 0.87), r)
  }
  if (!distant) b.lump(0xffbd29, [0.04, 0.85, -0.02], [0.067, 0.059, 0.069])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  g.computeVertexNormals()
  return g
}
export function plant(scene: T.Scene, blocks: Obstacle[]) {
  const rnd = random(245)
  const treeRnd = random(2450)
  const cells = new Map<number, Batch>()
  const cellKey = (x: number, z: number, size: number) => Math.floor(x / size) * 100 + Math.floor(z / size)
  const cluster = (x: number, z: number) => {
    const key = cellKey(x, z, 36)
    if (!cells.has(key)) cells.set(key, new Batch())
    return cells.get(key)!
  }
  const pick = (a: number[]) => a[Math.floor(rnd() * a.length)]
  const tree = (x: number, z: number, h: number, narrow: boolean, detailed = false) => {
    const y = ground(x, z)
    if (y < 1.9) return
    const b = cluster(x, z)
    blocks.push([x, z, 0.32 + h * 0.044])
    if (narrow) {
      buildCypressTree(b, x, y, z, h, treeRnd, detailed)
    } else {
      buildBroadleafTree(b, x, y, z, h, treeRnd, { detailed, windLeanX: 0.03 })
    }
  }
  for (const [x, z, h, n] of [
    [-32, 26, 5.2, 0],
    [-31, 24, 6.8, 1],
    [-29, 25, 5, 1],
    [-21, 19, 6, 0],
    [-34, 14, 6, 1],
    [-23, 7, 6.9, 0],
    [-0.8, -4, 7, 0],
    [-2, 2, 7, 1],
    [-3, 5, 5.4, 1],
    [-14, -6, 5.8, 1],
    [-9, -8, 4.6, 1],
    [8, -16, 7.4, 0],
    [6, -23, 5.2, 1],
    [7.7, -24, 7, 1],
    [12, -29, 5, 0],
    [16, -35, 8, 1],
    [17.7, -34, 6, 1],
    [3, -44, 5, 1],
    [4.6, -45, 4, 1],
    [1, -43, 3, 1],
  ])
    tree(x, z, h, !!n, true)
  for (let i = 0; i < 280; i++) {
    const x = rnd() * 118 - 42,
      z = rnd() * 145 - 74
    if (
      (x < 18 && z < 31) ||
      (z < 36 && x < 2) ||
      shore(x, z) < 8 ||
      clearing(x, z) < 3.5 ||
      trailDistance(x, z) < 5
    )
      continue
    tree(x, z, rnd() * 5.2 + 3, rnd() < 0.58, trailDistance(x, z) < 18)
  }
  for (let i = 0; i < 62; i++) {
    const x = 75 + 29 * rnd(),
      z = rnd() * 108 - 54
    if (shore(x, z) > 9) tree(x, z, rnd() * 4.6 + 3, rnd() < 0.5)
  }
  for (let i = 0; i < 2100; i++) {
    const x = rnd() * 180 - 65,
      z = rnd() * 162 - 81,
      d = shore(x, z)
    if (d > 4.25 || d < -8 || deck(x, z) || trailDistance(x, z) < 2.3) continue
    const y = ground(x, z),
      s = 0.59 + rnd() ** 2 * 3.5
    const h = d < 0 ? s * 0.63 : s * 1.23
    cluster(x, z).lump(
      pick(rockColors),
      [x, Math.max(-1, y - 0.57 * h), z],
      [s, h, s * 0.9],
      [0.15, rnd() * 6, 0.19],
      1,
      0.45,
    )
  }
  for (let i = 0; i < 730; i++) {
    const x = rnd() * 114 - 43,
      z = rnd() * 138 - 68,
      d = trailDistance(x, z)
    if (d < 1.9 || clearing(x, z) < 0 || shore(x, z) < 3 || deck(x, z)) continue
    const y = ground(x, z),
      s = 0.17 + rnd() ** 2 * (d > 4 ? 1.4 : 0.54)
    const b = cluster(x, z)
    const shrub = rnd() < 0.59
    if (s > 0.77) blocks.push([x, z, s * 0.76])
    for (let j = 0; j < 3; j++) {
      const a = s * (0.5 + j * 0.25)
      b.lump(
        shrub ? pick(leaves) : pick(rockColors),
        [x + rnd() * s - 0.5 * s, y + a * 0.13, z + rnd() * s - 0.5 * s],
        [a, a * (shrub ? 0.89 : 0.63), a],
        [0.12, rnd() * 6, 0.2],
        j % 2,
        0.44,
      )
    }
  }
  const bark = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  for (const batch of cells.values()) batch.build(scene, true, bark)
  const clock = { value: 0 },
    grassMat = windy(clock),
    flowerMat = windy(clock, true)
  const dummy = new T.Object3D(),
    color = new T.Color()
  const blade = blades(7),
    tuft = blades(2)
  const groups: T.InstancedMesh[] = [],
    flowers: T.InstancedMesh[] = []
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const x0 = -48 + i * 22,
        z0 = -77 + j * 22
      const mesh = new T.InstancedMesh(blade, grassMat, i < 3 ? 3300 : 1400)
      let count = 0
      for (let k = 0; k < mesh.count; k++) {
        const x = x0 + 22 * rnd(),
          z = z0 + 22 * rnd()
        const y = ground(x, z)
        if (y < 1.6 || shore(x, z) < 3.8 || trailDistance(x, z) < 1.5 + rnd() * 0.49 || deck(x, z)) continue
        const patch = clearing(x, z)
        if (patch < 0 && rnd() > 0.19) continue
        if ((x > -16 && x < -3 && z < 11 && z > -3) || (x > 1 && x < 13 && z < -31 && z > -42)) continue
        const h = (0.14 + rnd() * 0.31) * (0.94 + 0.23 * Math.sin(x * 0.8 + z * 0.47)) * (patch < 0 ? 0.62 : 1)
        dummy.position.set(x, y - 0.025, z)
        dummy.rotation.y = rnd() * Math.PI * 2
        dummy.scale.set(0.68, h, 0.68)
        dummy.updateMatrix()
        mesh.setMatrixAt(count, dummy.matrix)
        mesh.setColorAt(count++, color.set(pick(grassColors)))
      }
      mesh.count = count
      if (!count) continue
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      groups.push(mesh)
      scene.add(mesh)
    }
  const full = flower(),
    simple = flower(true)
  const patches = new Map<number, { transform: T.Matrix4; shade: number }[]>()
  for (const shade of [0xfffbdf, 0xffcd22, 0xfffbea, 0xb8a2ff, 0xff8e48]) {
    for (let i = 0; i < 165; i++) {
      let x = rnd() * 83 - 40,
        z = rnd() * 92 - 49
      if (i < 70) {
        z = rnd() * 59 - 33
        x = pathX(z) + (rnd() < 0.5 ? -1 : 1) * (2.1 + rnd() * 4)
      }
      for (let j = 0; j < 12; j++) {
        const px = x + rnd() * 3 - 1.5,
          pz = z + rnd() * 3 - 1.5
        const y = ground(px, pz)
        if (
          y < 2.3 ||
          deck(px, pz) ||
          clearing(px, pz) < -2 ||
          trailDistance(px, pz) < 1.66 ||
          shore(px, pz) < 3.6
        )
          continue
        dummy.position.set(px, y, pz)
        dummy.rotation.set(rnd() * 0.4 - 0.21, rnd() * 6.28, rnd() * 0.4 - 0.19)
        dummy.scale.setScalar(0.35 + rnd() * 0.48)
        dummy.updateMatrix()
        const key = cellKey(px, pz, 14)
        if (!patches.has(key)) patches.set(key, [])
        patches.get(key)!.push({ transform: dummy.matrix.clone(), shade })
      }
    }
  }
  for (const patch of patches.values()) {
    const meadow = new T.InstancedMesh(full, flowerMat, patch.length)
    patch.forEach(({ transform, shade }, n) => {
      meadow.setMatrixAt(n, transform)
      meadow.setColorAt(n, color.set(shade))
    })
    meadow.computeBoundingSphere()
    meadow.receiveShadow = true
    flowers.push(meadow)
    scene.add(meadow)
  }
  return {
    extras: [blade, tuft, full, simple],
    update(t: number, eye: T.Vector3) {
      clock.value = t
      for (const group of groups) {
        const dist = group.boundingSphere!.center.distanceTo(eye)
        group.visible = dist < 56
        group.geometry = dist < 27 ? blade : tuft
      }
      for (const group of flowers) {
        const dist = group.boundingSphere!.center.distanceTo(eye)
        group.visible = dist < 65
        group.geometry = dist < 23 ? full : simple
      }
    },
  }
}
