import { trailEdges } from '../../core/verge'
import { GroveShadows } from '../../core/shade'
import { LeafLayers } from '../../core/leafLayers'
import * as T from 'three'
import { easelWalk } from '../walks'
import { createBarkMaterial, createBiomeCanopyMaterial, FoliageCell } from '../../core/foliage'
import { Batch, random, type XYZ } from '../../core/shapes'
import { buildBroadleafTree, buildCypressTree } from '../../core/trees'
import { clearing, ground, shore, trailDistance, deck, pathX } from './terrain'
import type { Obstacle } from './landmarks'
import { RockBatch } from '../../core/outcrop'
import { shadeFoot } from '../../core/stone'
import { grassClump, meadowTexture } from '../../core/meadow'

const leaves = [0x377756, 0x40844e, 0x689442, 0x96af40, 0xb6be4c]
const grassColors = [0xa9c361, 0xb7cd6f, 0xc5cc7c, 0x8fb35b, 0x8bb365, 0x76a355]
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
      // Undo the random rotation of each clump so gusts sweep the hillside together.
      vec2 flow=vec2(breeze, .44*sin(phase*.78-clock*1.47));
      vec2 sway=vec2(dot(flow,normalize(instanceMatrix[0].xz)),dot(flow,normalize(instanceMatrix[2].xz)));
      transformed.xz+=sway*position.y*position.y*${flowers ? '.088' : '.115'};
    `,
      )
    if (flowers)
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n if (color.b < .38) vColor.xyz=color;',
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal *= faceDirection;',
    )
  }
  mat.customProgramCacheKey = () => (flowers ? 'wind-flowers' : 'wind-grass')
  return mat
}

function flower(distant = false) {
  const b = new Batch()
  const center: XYZ = [0.038, 0.831, -0.014]
  if (!distant) {
    b.rod(0x568439, [0, -0.08, 0], center, 0.009, 0.005, 4)
    for (const [angle, h] of [
      [2, 0.19],
      [-1, 0.36],
      [-2.9, 0.51],
    ]) {
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      const stem: XYZ = [(center[0] * h) / 0.831, h, (center[2] * h) / 0.831]
      const right: XYZ = [stem[0] + sin * 0.083 + cos * 0.037, h + 0.085, stem[2] + cos * 0.083 - sin * 0.037]
      const left: XYZ = [right[0] - cos * 0.074, right[1] + 0.012, right[2] + sin * 0.074]
      const tip: XYZ = [stem[0] + sin * 0.19, h + 0.147, stem[2] + cos * 0.19]
      b.face(0x6d9b43, stem, left, right)
      b.face(0x89a751, right, left, tip)
    }
  } else b.face(0x528039, [-0.022, -0.09, 0], [0.022, -0.09, 0], center)
  // Seven spoon-shaped petals, slightly cupped and tilted as a single bloom.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * Math.PI
    const r = 0.143 + 0.015 * Math.sin(4 * a)
    const p = (d: number, w: number, h: number): XYZ => [
      center[0] + r * (d * Math.sin(a) + w * Math.cos(a)),
      center[1] + h + d * 0.029 * Math.sin(a + 1.2),
      center[2] + r * (d * Math.cos(a) - w * Math.sin(a)),
    ]
    if (distant) {
      b.face(0xffffff, center, p(0.9, -0.38, 0.033), p(0.9, 0.38, 0.033))
      continue
    }
    const root = p(0.12, 0, -0.009)
    const edge = [
      p(0.61, -0.246, 0.017),
      p(0.91, -0.215, 0.034),
      p(1, 0, 0.038),
      p(0.91, 0.215, 0.034),
      p(0.61, 0.246, 0.017),
    ]
    const fold = p(0.62, 0, 0.007)
    b.face(0xe1d7c6, root, edge[0], fold)
    b.face(0xe1d7c6, root, fold, edge[4])
    for (let j = 0; j < 4; j++) b.face(0xfffdf6, fold, edge[j], edge[j + 1])
  }
  if (!distant) b.lump(0xffb933, [center[0], center[1] + 0.01, center[2]], [0.045, 0.028, 0.045])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  g.computeVertexNormals()
  return g
}
export function* plant(scene: T.Scene, blocks: Obstacle[], land: T.PlaneGeometry, stone: T.Material) {
  const rnd = random(245)
  const treeRnd = random(2450)
  yield
  const layered = new LeafLayers()
  const shade = new GroveShadows(ground)
  const treeCells = new Map<number, FoliageCell>()
  const cells = new Map<number, RockBatch>()
  const cellKey = (x: number, z: number, size: number) => Math.floor(x / size) * 100 + Math.floor(z / size)
  const treeCluster = (x: number, z: number) => {
    const key = cellKey(x, z, 36)
    if (!treeCells.has(key)) treeCells.set(key, new FoliageCell(key, layered, shade))
    return treeCells.get(key)!
  }
  const cluster = (x: number, z: number) => {
    const key = cellKey(x, z, 36)
    if (!cells.has(key)) cells.set(key, new RockBatch())
    return cells.get(key)!
  }
  const pick = (a: number[]) => a[Math.floor(rnd() * a.length)]
  const tree = (x: number, z: number, h: number, narrow: boolean, detailed = false) => {
    const y = ground(x, z)
    if (y < 1.9) return
    const b = treeCluster(x, z)
    shadeFoot(land, x, z, h * 0.31, 0.53)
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
  ]) {
    yield
    tree(x, z, h, !!n, true)
  }
  for (let i = 0; i < 280; i++) {
    if (i % 12 === 0) yield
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
    if (i % 12 === 0) yield
    const x = 75 + 29 * rnd(),
      z = rnd() * 108 - 54
    if (shore(x, z) > 9) tree(x, z, rnd() * 4.6 + 3, rnd() < 0.5)
  }
  for (let i = 0; i < 2100; i++) {
    if (i % 64 === 0) yield
    const x = rnd() * 180 - 65,
      z = rnd() * 162 - 81,
      d = shore(x, z)
    if (d > 4.25 || d < -8 || deck(x, z) || trailDistance(x, z) < 2.3) continue
    const y = ground(x, z),
      s = 0.59 + rnd() ** 2 * 3.5
    const h = d < 0 ? s * 0.58 : y > 5 ? s * 0.53 : s * 0.89
    const shade = pick(rockColors),
      turn = rnd() * 6
    // Leave the vertical west wall clear of isolated protruding rocks.
    if (x < 0 && y > 2.4 && y < 22 && d < 4.2) continue
    // Keep the first skip in open water even on a short, angled throw.
    if (z > 73 && Math.abs(x - 12) < s + 1.25 + Math.max(0, z - 75) * 0.54) continue
    const b = cluster(x, z)
    b.stone(shade, [x, Math.max(-1, y - 0.6 * h), z], [s, h, s * 0.86], [0.08, turn, 0.09])
    if (x < 0 && s > 1.55 && y < 2.5) {
      b.stone(
        0x6f7473,
        [x + s * 0.32, -0.16, z - s * 0.61],
        [s * 0.6, h * 0.47, s * 0.51],
        [0.09, turn - 0.3, 0.17],
      )
    }
  }
  for (let i = 0; i < 730; i++) {
    if (i % 64 === 0) yield
    const x = rnd() * 114 - 43,
      z = rnd() * 138 - 68,
      d = trailDistance(x, z)
    if (d < 1.9 || clearing(x, z) < 0 || shore(x, z) < 3 || deck(x, z)) continue
    const y = ground(x, z),
      s = 0.17 + rnd() ** 2 * (d > 4 ? 1.4 : 0.54)
    const shrub = rnd() < 0.59
    if (s > 0.77) blocks.push([x, z, s * 0.76])
    shadeFoot(land, x, z, s * 1.7 + 0.36, shrub ? 0.36 : 0.58)
    for (let j = 0; j < 3; j++) {
      const a = s * (0.5 + j * 0.25)
      const shade = shrub ? pick(leaves) : pick(rockColors)
      const u = x + (rnd() - 0.5) * s,
        v = z + (rnd() - 0.5) * s,
        turn = rnd() * 6
      const base = ground(u, v)
      if (Math.abs(base - y) > 1.1) continue
      if (!shrub) {
        cluster(x, z).stone(shade, [u, base + 0.06 * a, v], [a, a * 0.6, a * 0.83], [0.08, turn, 0.16])
      } else {
        treeCluster(u, v).shrub(shade, [u, base, v], a, turn, s > 0.5)
      }
    }
  }
  // Wind-swept oak rooted in the crest of the sea arch.
  buildBroadleafTree(treeCluster(-56.6, 11), -56.6, 13.22, 11, 4.5, random(942), {
    detailed: true,
    windLeanX: 0.18,
  })
  const clock = { value: 0 },
    canopyMat = yield* createBiomeCanopyMaterial(clock, 'temperate'),
    treeBark = createBarkMaterial()
  yield
  shade.mount(scene, 'grove-shadows')
  layered.mount(scene, clock)
  yield
  for (const batch of treeCells.values()) {
    yield
    batch.finish(scene, treeBark, canopyMat)
  }
  for (const batch of cells.values()) {
    yield
    batch.build(scene, true, stone)
  }
  trailEdges(scene, 'island', clock, {
    ground,
    paths: [[pathX, -31, 28.8]],
    patches: [
      [-20, 9, 2.76],
      [-22, 14, 2.1],
      [-33, 22, 2.45],
      [-13, -4, 2.5],
      [-37, 28, 1.8],
    ],
    clear: (x, z) =>
      !deck(x, z) && shore(x, z) > 2.6 && !(x > -16.1 && x < -3 && z > -3 && z < 11) && trailDistance(x, z) > 0.62,
  })
  const grassMat = windy(clock),
    flowerMat = windy(clock, true)
  const dummy = new T.Object3D(),
    color = new T.Color()
  grassMat.map = meadowTexture()
  grassMat.alphaTest = 0.31
  grassMat.alphaToCoverage = true
  const blade = grassClump(true),
    tuft = grassClump(false)
  const groups: T.InstancedMesh[] = [],
    flowers: T.InstancedMesh[] = []
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      yield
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
        const edge = T.MathUtils.smoothstep(trailDistance(x, z), 1.4, 2.36)
        dummy.scale.set(0.48 + 0.2 * edge, h * (0.45 + 0.55 * edge), 0.48 + 0.2 * edge)
        dummy.updateMatrix()
        const tint = pick(grassColors)
        if (easelWalk.near(x, z, 0.67) || Math.hypot(x - 2.6, z - 20.6) < 2.6) continue
        mesh.setMatrixAt(count, dummy.matrix)
        mesh.setColorAt(count++, color.set(tint))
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
    yield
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
        if (easelWalk.near(px, pz, 0.72) || Math.hypot(px - 2.6, pz - 20.6) < 2.6) continue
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
    canopyMat,
    extras: [blade, tuft, full, simple],
    update(t: number, eye: T.Vector3) {
      clock.value = t
      for (const group of groups) {
        const dist = group.boundingSphere!.center.distanceTo(eye)
        group.visible = dist < 56
        group.geometry = dist < 23 ? blade : tuft
      }
      for (const group of flowers) {
        const dist = group.boundingSphere!.center.distanceTo(eye)
        group.visible = dist < 65
        group.geometry = dist < 18 ? full : simple
      }
    },
  }
}
