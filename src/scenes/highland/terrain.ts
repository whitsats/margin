import * as T from 'three'
import { buildOrganicStonePath, buildRusticFence, type ColliderSet } from '../../core/craft'
import type { Surface } from '../../core/scene'
import { Batch, clamp, mix, random, smooth, type XYZ } from '../../core/shapes'
import { buildBroadleafTree, buildSpruceTree } from '../../core/trees'

export function pathX(z: number): number {
  const t = clamp((z + 24.5) / 55.5)
  return Math.sin(t * Math.PI * 1.45) * 2.2 * smooth(0, 0.14, t)
}

export function onOverlook(x: number, z: number): boolean {
  return Math.abs(x) <= 4.8 && z >= -30.5 && z <= -24.5
}

export function inObservatory(x: number, z: number): boolean {
  return x >= 4.2 && x <= 9.6 && z >= -6.2 && z <= -0.8
}

export function pathDistance(x: number, z: number): number {
  if (z < -24.5 || z > 46) return 99
  return Math.abs(x - pathX(z))
}

function plateauEnvelope(x: number, z: number): number {
  // Spacious ~120m x 130m organic highland island plateau floating above the sea of clouds!
  const ang = Math.atan2(z - 4, x)
  const wobble = 1 + 0.12 * Math.sin(ang * 3 + 0.4) + 0.08 * Math.cos(ang * 5 - 0.7)
  const rx = 56 * wobble
  const rz = 62 * wobble
  const d = Math.hypot(x / rx, (z - 4) / rz)
  return 1 - smooth(0.76, 1.08, d)
}

function rawLand(x: number, z: number): number {
  const base = mix(32.2, 23.2, smooth(-24.5, 44.0, z))
  const env = plateauEnvelope(x, z)
  const roll =
    2.4 * Math.sin(x * 0.085 + z * 0.065) +
    1.5 * Math.cos(z * 0.11 - x * 0.09) +
    0.75 * Math.sin(x * 0.18 + z * 0.15)
  const pd = pathDistance(x, z)
  let ridgeY = base + roll * smooth(1.8, 9.0, pd)

  // Flat meadow plateaus around key landmarks.
  ridgeY = mix(ridgeY, 29.0, smooth(7.8, 4.4, Math.hypot(x - 6.8, z + 3.5)))
  ridgeY = mix(ridgeY, 32.2, smooth(8.6, 4.6, Math.hypot(x, z + 24.5)))
  ridgeY = mix(ridgeY, 29.6, smooth(8.5, 4.0, Math.hypot(x + 11.5, z - 4)))
  ridgeY = mix(ridgeY, 32.4, smooth(8.5, 3.8, Math.hypot(x - 17.5, z + 14)))
  // Sweeping west knoll for 3rd highland windmill [-34, -14].
  ridgeY = mix(ridgeY, 34.0, smooth(12.0, 5.2, Math.hypot(x + 34, z + 14)))

  // Natural dramatic alpine cliff drop-off ONLY at the true outer rocky cliff edge (zero invisible walls on green meadow!).
  let cliff = mix(7.0, ridgeY, smooth(0.02, 0.36, env))

  // Carve sheer dramatic cloud-sea cliff directly in front of the cantilevered overlook deck (z < -26.4).
  const northCliff = smooth(-25.8, -32.2, z) * smooth(15.5, 8.5, Math.abs(x))
  cliff = mix(cliff, 11.0, northCliff)
  return cliff
}

const edge = 116
const size = edge * 2 + 1
const heights = new Float32Array(size * size)
for (let i = 0; i < size * size; i++) {
  heights[i] = rawLand((i % size) - edge, Math.floor(i / size) - edge)
}

export function ground(x: number, z: number): number {
  if (Math.max(Math.abs(x), Math.abs(z)) >= edge) return 7.0
  const i = Math.floor(x)
  const j = Math.floor(z)
  const u = x - i
  const v = z - j
  const k = (j + edge) * size + i + edge
  return u + v < 1
    ? heights[k] * (1 - u - v) + heights[k + 1] * u + heights[k + size] * v
    : heights[k + 1] * (1 - v) + heights[k + size] * (1 - u) + heights[k + size + 1] * (u + v - 1)
}

export function floor(x: number, z: number): number {
  if (onOverlook(x, z)) return 32.2
  if (inObservatory(x, z)) return 29.06
  return ground(x, z)
}

export function surface(x: number, z: number): Surface {
  if (onOverlook(x, z) || inObservatory(x, z)) return 'wood'
  if (pathDistance(x, z) < 1.9) return 'stone'
  return 'grass'
}

function makeWindMaterial(clock: { value: number }, flowers = false) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float clock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float phase = dot(root.xz, vec2(.55, .42));
      float gust = sin(phase - clock * 2.5) + .42 * cos(clock * 3.8 - phase * 2.1);
      transformed.x += position.y * position.y * gust * ${flowers ? '.1' : '.24'};
      transformed.z += position.y * .08 * sin(phase - clock * 2.3);
    `,
      )
    if (flowers) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        '#include <color_vertex>\n if (color.b < .999) vColor.xyz = color;',
      )
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal *= faceDirection;',
    )
  }
  mat.customProgramCacheKey = () => (flowers ? 'highland-flowers' : 'highland-grass')
  return mat
}

function grassBlades(count: number) {
  const b = new Batch(),
    rnd = random(88)
  for (let i = 0; i < count; i++) {
    const x = (rnd() - 0.5) * 0.85,
      z = (rnd() - 0.5) * 0.85
    const a = rnd() * 6.28,
      dx = Math.sin(a) * 0.052,
      dz = Math.cos(a) * 0.052
    const h = 0.52 + rnd() * 0.58
    const l: XYZ = [x - dx, -0.1, z - dz],
      r: XYZ = [x + dx, -0.1, z + dz]
    const m: XYZ = [x + dx * 1.1, h * 0.56, z + dz],
      top: XYZ = [x + 0.1 + x * 0.38, h, z + z * 0.38]
    b.face(0xffffff, l, r, m)
    b.face(0xffffff, l, m, top)
    for (let k = 0; k < 6; k++) {
      const t = [0.38, 0.38, 0.96, 0.38, 0.96, 1.44][k]
      b.colors.splice(b.colors.length - 18 + k * 3, 3, t, t, 0.82 * t)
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

function alpineFlower() {
  const b = new Batch()
  b.rod(0x4b8744, [0, -0.08, 0], [0.03, 0.72, 0], 0.013, 0.009, 3)
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const center: XYZ = [0.03, 0.72, 0]
    const l: XYZ = [0.03 + Math.sin(a - 0.44) * 0.15, 0.76, Math.cos(a - 0.44) * 0.15]
    const r: XYZ = [0.03 + Math.sin(a + 0.44) * 0.15, 0.76, Math.cos(a + 0.44) * 0.15]
    b.face(0xffffff, center, l, r)
  }
  b.lump(0xffcf40, [0.03, 0.75, 0], [0.06, 0.05, 0.06])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
  g.computeVertexNormals()
  return g
}

export function makeHighlandTerrain(scene: T.Scene, colliders: ColliderSet) {
  const g = new T.PlaneGeometry(edge * 2, edge * 2, size - 1, size - 1)
  g.rotateX(-Math.PI / 2)
  const pos = g.attributes.position
  const colors: number[] = []
  const rand = random(919)
  const c = new T.Color()
  const meadow = new T.Color(0x63a64b)
  const sunMeadow = new T.Color(0xa6ca54)
  const dirt = new T.Color(0xd7be8a)
  const cliff = new T.Color(0x767c80)

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const y = heights[i]
    pos.setY(i, y)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    const pd = pathDistance(x, z)
    c.copy(meadow).lerp(
      sunMeadow,
      clamp(0.45 + 0.28 * Math.sin(x * 0.18 + z * 0.14) + 0.16 * Math.cos(z * 0.26) + rand() * 0.16),
    )
    c.lerp(dirt, (1 - smooth(1.1, 2.5, pd)) * 0.85)
    c.lerp(cliff, smooth(0.62, 1.25, steep) * 0.94)
    c.multiplyScalar(0.92 + rand() * 0.15)
    colors.push(c.r, c.g, c.b)
  }

  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const visible: number[] = []
  const indices = g.index!.array
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      d = indices[i + 2]
    if (heights[a] > 11 || heights[b] > 11 || heights[d] > 11) visible.push(a, b, d)
  }
  g.setIndex(visible)
  g.computeVertexNormals()
  const terrain = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  terrain.receiveShadow = true
  scene.add(terrain)

  // Hand-laid 8-corner chipped organic flagstones winding all the way across the ridge!
  buildOrganicStonePath(scene, {
    zStart: 42.5,
    zEnd: -24.2,
    pathX,
    ground,
    palette: [0xc9beab, 0xbab19f, 0xd4c9b6, 0xaba496, 0xc3b7a0, 0xd8cdb8],
    seed: 932,
    widthScale: 1.05,
  })

  // Weathered alpine wooden pasture fence flanking only the sheer cliff overlooks beside the north deck.
  const fenceBatch = new Batch()
  buildRusticFence(
    fenceBatch,
    colliders,
    [
      [-14.5, -24.8],
      [-10.2, -25.2],
      [-5.1, -24.7],
    ],
    ground,
    { postColor: 0x724b33, railColor: 0x9b6d46, seed: 941 },
  )
  buildRusticFence(
    fenceBatch,
    colliders,
    [
      [5.1, -24.7],
      [9.8, -25.1],
      [14.2, -24.6],
    ],
    ground,
    { postColor: 0x724b33, railColor: 0x9b6d46, seed: 942 },
  )
  fenceBatch.build(scene, true)

  // Lush wind-sculpted alpine trees (multi-cluster broadleaves & radial-bough pines from trees.ts!).
  const cells = new Map<number, Batch>()
  const cluster = (x: number, z: number) => {
    const key = Math.floor(x / 36) * 100 + Math.floor(z / 36)
    if (!cells.has(key)) cells.set(key, new Batch())
    return cells.get(key)!
  }

  const heroTrees: [number, number, number, 'broad' | 'pine'][] = [
    [-16.5, 22, 6.2, 'broad'],
    [-14.2, 16, 5.8, 'pine'],
    [16.8, 22, 6.6, 'broad'],
    [18.2, 14, 6.0, 'pine'],
    [-21.2, -8, 6.4, 'broad'],
    [-15.5, -18, 5.8, 'pine'],
    [15.6, -2, 6.2, 'broad'],
    [12.8, -21, 6.4, 'pine'],
    [-27.5, -4, 6.8, 'broad'],
    [-40.5, -21, 7.2, 'pine'],
    [28.5, 6, 6.6, 'broad'],
    [32.5, -19, 7.0, 'pine'],
    [-22.5, 34, 6.8, 'broad'],
    [18.5, 36, 7.2, 'pine'],
  ]
  for (const [tx, tz, h, kind] of heroTrees) {
    const ty = ground(tx, tz)
    if (ty < 21) continue
    colliders.circle(tx, tz, 0.36 + h * 0.032)
    const b = cluster(tx, tz)
    if (kind === 'broad') buildBroadleafTree(b, tx, ty, tz, h, rand, { detailed: true, windLeanX: 0.07 })
    else buildSpruceTree(b, tx, ty, tz, h, rand, false, true)
  }

  // Scattered outer plateau groves, cliff boulders & meadow shrubs across the full ~120m plateau.
  const rockCols = [0x858a8c, 0x73797d, 0x999d99, 0x6c7276]
  const shrubCols = [0x4c8244, 0x629948, 0x7ead4b, 0x3f7341]
  for (let i = 0; i < 65; i++) {
    const x = (rand() - 0.5) * 98
    const z = (rand() - 0.5) * 105 + 4
    const y = ground(x, z)
    if (y < 21.5 || pathDistance(x, z) < 5.5 || onOverlook(x, z)) continue
    if (Math.hypot(x + 11.5, z - 4) < 7.5 || Math.hypot(x - 17.5, z + 14) < 7.5 || Math.hypot(x + 34, z + 14) < 7.5) continue
    if (x > 1.5 && x < 12.5 && z > -9 && z < 2) continue
    if (Math.abs(x) < 12 && z < -20) continue
    const close = Math.hypot(x, z) < 38
    colliders.circle(x, z, 0.45)
    const b = cluster(x, z)
    if (rand() < 0.52) buildBroadleafTree(b, x, y, z, 4.8 + rand() * 3.4, rand, { detailed: close, windLeanX: 0.07 })
    else buildSpruceTree(b, x, y, z, 5.2 + rand() * 3.8, rand, false, close)
  }

  for (let i = 0; i < 290; i++) {
    const x = (rand() - 0.5) * 106
    const z = (rand() - 0.5) * 112 + 4
    const y = ground(x, z)
    if (y < 20.5 || pathDistance(x, z) < 2.6 || onOverlook(x, z)) continue
    if (Math.hypot(x + 11.5, z - 4) < 5.2 || Math.hypot(x - 17.5, z + 14) < 5.0 || Math.hypot(x + 34, z + 14) < 5.0) continue
    if (x > 2.5 && x < 11.5 && z > -8 && z < 1) continue
    const s = 0.34 + rand() * 0.9
    const b = cluster(x, z)
    const isShrub = rand() < 0.56
    for (let j = 0; j < 3; j++) {
      const a = s * (0.48 + j * 0.24)
      b.lump(
        isShrub ? shrubCols[Math.floor(rand() * shrubCols.length)] : rockCols[Math.floor(rand() * rockCols.length)],
        [x + (rand() - 0.5) * s * 0.7, y + a * 0.16, z + (rand() - 0.5) * s * 0.7],
        [a, a * (isShrub ? 0.78 : 0.58), a * 0.9],
        [0.08, rand() * 6, 0.1],
        j % 2,
        0.34,
      )
    }
    if (!isShrub && s > 0.78) colliders.circle(x, z, s * 0.65)
  }

  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  for (const batch of cells.values()) batch.build(scene, true, mat)

  // Expansive wind-swept alpine grass & 5-color wildflower clusters across the entire 120m meadow!
  const clock = { value: 0 }
  const grassMat = makeWindMaterial(clock, false)
  const flowerMat = makeWindMaterial(clock, true)
  const blade = grassBlades(6)
  const tuft = grassBlades(2)
  const blossom = alpineFlower()
  const grassPalette = [0x82be4e, 0x99cd56, 0xb7d962, 0x6eaf49, 0xa8d45a]
  const flowerPalette = [0xffffff, 0x9ad8ff, 0xffe054, 0xd2c4ff, 0xfff8dc]
  const dummy = new T.Object3D()
  const col = new T.Color()

  const grassGroups: T.InstancedMesh[] = []
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      const x0 = gx * 18
      const z0 = gz * 18 + 4
      const mesh = new T.InstancedMesh(blade, grassMat, Math.abs(gx) <= 1 && Math.abs(gz) <= 1 ? 1250 : 780)
      let count = 0
      for (let k = 0; k < mesh.count; k++) {
        const x = x0 + (rand() - 0.5) * 18
        const z = z0 + (rand() - 0.5) * 18
        const y = ground(x, z)
        const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
        if (y < 20 || steep > 0.85 || pathDistance(x, z) < 1.85 || onOverlook(x, z)) continue
        if (x > 3.6 && x < 10.2 && z > -6.8 && z < -0.2) continue
        if (Math.hypot(x + 11.5, z - 4) < 3.6 || Math.hypot(x - 17.5, z + 14) < 3.4 || Math.hypot(x + 34, z + 14) < 3.4) continue
        const h = 0.2 + rand() * 0.34
        dummy.position.set(x, y - 0.02, z)
        dummy.rotation.set(0, rand() * Math.PI * 2, 0)
        dummy.scale.set(0.68, h, 0.68)
        dummy.updateMatrix()
        mesh.setMatrixAt(count, dummy.matrix)
        mesh.setColorAt(count++, col.set(grassPalette[Math.floor(rand() * grassPalette.length)]))
      }
      mesh.count = count
      if (!count) continue
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      grassGroups.push(mesh)
      scene.add(mesh)
    }
  }

  const flowerMesh = new T.InstancedMesh(blossom, flowerMat, 1400)
  let fCount = 0
  for (let i = 0; i < 1400; i++) {
    const nearPath = i < 480
    const z = nearPath ? -22 + rand() * 62 : (rand() - 0.5) * 98 + 4
    const x = nearPath ? pathX(z) + (rand() < 0.5 ? -1 : 1) * (2.0 + rand() * 4.5) : (rand() - 0.5) * 94
    const y = ground(x, z)
    const steep = Math.hypot(ground(x + 0.5, z) - ground(x - 0.5, z), ground(x, z + 0.5) - ground(x, z - 0.5))
    if (y < 21 || steep > 0.78 || pathDistance(x, z) < 1.9 || onOverlook(x, z)) continue
    if (x > 3.6 && x < 10.2 && z > -6.8 && z < -0.2) continue
    if (Math.hypot(x + 11.5, z - 4) < 3.8 || Math.hypot(x - 17.5, z + 14) < 3.5 || Math.hypot(x + 34, z + 14) < 3.5) continue
    dummy.position.set(x, y, z)
    dummy.rotation.set((rand() - 0.5) * 0.28, rand() * 6.28, (rand() - 0.5) * 0.28)
    dummy.scale.setScalar(0.42 + rand() * 0.42)
    dummy.updateMatrix()
    flowerMesh.setMatrixAt(fCount, dummy.matrix)
    flowerMesh.setColorAt(fCount++, col.set(flowerPalette[Math.floor(rand() * flowerPalette.length)]))
  }
  flowerMesh.count = fCount
  flowerMesh.computeBoundingSphere()
  flowerMesh.receiveShadow = true
  scene.add(flowerMesh)

  return {
    extras: [blade, tuft, blossom],
    update(time: number, eye: T.Vector3) {
      clock.value = time
      for (const grp of grassGroups) {
        const dist = grp.boundingSphere!.center.distanceTo(eye)
        grp.visible = dist < 60
        grp.geometry = dist < 27 ? blade : tuft
      }
    },
  }
}
