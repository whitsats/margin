import * as T from 'three'
import { Model } from '../../core/model'
import { worldRayVert, type SkyController } from '../../core/atmosphere'
import { Batch, mix, random, smooth, type XYZ } from '../../core/shapes'
import { createFeeding, feedingSpot } from './feeding'
import { pondBed, poolLength, poolWidth, reeds, type BankStone, type Pad } from './shore'
import { koiMaterial, makeKoi, shoalSize } from './koi'
import { pondMirror } from './reflection'
import { pondFragment } from './water'
import { bridgeHeight, bridgePostZ, ground, onBridge, onPavilion, pathX, upperTrailX, waterY } from './terrain'

// A folded, five-lobed leaf. The same silhouette is used on the water and in flight.
function maple(b: Batch, tint: number, x: number, y: number, z: number, yaw: number) {
  const point = (a: number, r: number, h: number): XYZ => [
    x + Math.sin(yaw + a) * r,
    y + h,
    z + Math.cos(yaw + a) * r,
  ]
  const base: XYZ = [x, y, z]
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.89
    const tip = point(a, 0.103 - Math.abs(i) * 0.018, 0.01)
    const ridge = point(a, 0.043, 0.015)
    for (const side of [1, -1]) {
      const notch = point(a + 0.445 * side, 0.032, 0.004)
      const lobe = point(a + 0.32 * side, 0.059 - Math.abs(i) * 0.009, 0.003)
      b.face(tint, base, ridge, notch)
      b.face(tint, ridge, lobe, notch)
      b.face(tint, ridge, tip, lobe)
    }
  }
  b.face(tint, point(-1.57, 0.004, 0), point(1.57, 0.004, 0), point(Math.PI, 0.064, 0))
}

function ginkgo(b: Batch) {
  const base: XYZ = [0, 0, -0.025]
  const rim = (i: number): XYZ => {
    const a = i * 0.18
    const r = i === 0 ? 0.077 : 0.097 + 0.003 * Math.cos(8 * a)
    return [Math.sin(a) * r, 0.008 + 0.005 * Math.cos(i * 2), Math.cos(a) * r - 0.025]
  }
  for (let i = -5; i < 5; i++) b.face(0xffffff, base, rim(i), rim(i + 1))
  b.face(0xffffff, [-0.003, 0, -0.022], [0.003, 0, -0.022], [0, 0.004, -0.078])
}

// Leaves collect in small pockets at the edges of the path. Rotate each
// leaf in its local tangent plane so the hillside stays walkable and quiet.
function scatterLeaves(scene: T.Scene, geo: T.BufferGeometry, mat: T.Material, gold: boolean) {
  const rng = random(gold ? 603 : 719)
  const pockets = gold ? 24 : 38
  const trees = [
    [-7.4, 14.8],
    [7.8, 14.5],
    [-5.8, 22.8],
    [6.2, 22.2],
    [-12.2, 5.2],
    [-11.5, -27.5],
    [-16.2, -39],
  ]
  const mesh = new T.InstancedMesh(geo, mat, pockets * 9 + trees.length * 42)
  const dummy = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    n = new T.Vector3()
  const color = new T.Color()
  const palette = gold ? [0xca862e, 0xebbb54, 0xe0a135] : [0xba4322, 0xcc5c28, 0xa64426, 0xe78936]
  let count = 0
  function drop(x: number, z: number, scale: number) {
    const y = ground(x, z)
    if (y <= waterY + 0.08 && Math.abs(z) < 8) return
    n.set(ground(x - 0.08, z) - ground(x + 0.08, z), 0.16, ground(x, z - 0.08) - ground(x, z + 0.08)).normalize()
    dummy.position.set(x, y + 0.009, z)
    dummy.quaternion.setFromUnitVectors(up, n)
    dummy.rotateY(rng() * Math.PI * 2)
    dummy.scale.setScalar(scale * (1 + rng()))
    dummy.updateMatrix()
    mesh.setMatrixAt(count, dummy.matrix)
    mesh.setColorAt(count++, color.set(palette[Math.floor(rng() * palette.length)]))
  }
  for (let i = 0; i < pockets; i++) {
    const centerZ = rng() < 0.64 ? 5.4 + rng() * 23 : -18 - rng() * 31
    const trail = centerZ > 0 ? pathX : upperTrailX
    const side = rng() < 0.5 ? -1 : 1
    const margin = 1.25 + rng() * 0.84
    const leaves = 3 + Math.floor(rng() * 7)
    for (let k = 0; k < leaves; k++) {
      const z = centerZ + (rng() - 0.5) * 2.2
      const x = trail(z) + side * (margin + (rng() - 0.5) * 1.25)
      drop(x, z, 0.55)
    }
  }
  for (const [tx, tz] of trees)
    for (let k = 0; k < 42; k++) {
      const angle = rng() * Math.PI * 2
      const reach = 0.47 + 2.49 * rng() ** 1.7
      drop(tx + reach * Math.cos(angle), tz + reach * Math.sin(angle), 0.63)
    }
  mesh.count = count
  mesh.receiveShadow = true
  scene.add(mesh)
}

function lily(b: Model, x: number, z: number, r: number, spin: number, blossom: boolean) {
  const y = waterY + 0.012
  const point = (a: number, s: number): XYZ => {
    const radius = r * s * (1 + 0.029 * Math.sin(5 * a) + 0.012 * Math.cos(11 * a))
    const lip = smooth(0.79, 1, s)
    return [
      x + Math.sin(a + spin) * radius,
      y + 0.014 * s + lip * (0.013 + 0.009 * Math.sin(a * 7 + spin)) + 0.004 * s * Math.cos(a * 12),
      z + 0.92 * Math.cos(a + spin) * radius,
    ]
  }
  // A single curved pad with an open notch. Veins follow the surface
  // from the stem to the rolled rim instead of alternating flat wedges.
  const edge = 2 * Math.PI - 0.34
  b.patch(72, 9, (u, v) => {
    const a = edge * u,
      t = 1 - v * 0.996
    const col = new T.Color(0x809e45).lerp(new T.Color(0x386c45), 0.5 + 0.37 * t + 0.1 * Math.sin(a * 7 + spin))
    const light = 1 + 0.064 * Math.cos(a * 12) + 0.058 * Math.sin(a * 19 + t * 8)
    return [point(a, t), col.multiplyScalar(light).lerp(new T.Color(0x94ac56), smooth(0.884, 1, t) * 0.56)]
  })
  for (let i = 0; i < 13; i++) {
    const a = (edge * (i + 0.3)) / 13
    const vein = (t: number, bend: number): XYZ => {
      const p = point(a + 0.067 * t + bend, t)
      p[1] += 0.0017
      return p
    }
    b.patch(1, 12, (u, t) => [vein(0.03 + 0.858 * t, (1 - 2 * u) * (0.049 - 0.044 * t)), 0x779d52])
    for (const side of [-1, 1])
      b.patch(1, 6, (u, t) => [
        vein(0.468 + 0.29 * t, 0.156 * t ** 1.22 * side + (1 - 2 * u) * (0.011 - 0.009 * t)),
        0x648951,
      ])
  }
  if (!blossom) return
  b.rod(0x617934, [x, y, z], [x, y + 0.086, z], 0.012)
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + spin,
      f = i / 19,
      co = Math.cos(a),
      si = Math.sin(a)
    const radial = 0.156 - 0.092 * f
    const height = 0.068 + 0.098 * f + 0.017 * Math.sin(a * 4)
    b.patch(6, 10, (u, t) => {
      const w = (1 - 2 * u) * (0.048 - 0.019 * f) * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.78)
      const length = 0.007 + t * radial
      const rise = 0.039 + height * (0.59 * t + 0.41 * t * t) + 0.016 * (u * 2 - 1) ** 2 * Math.sin(t * Math.PI)
      const tint = new T.Color(0xe97376)
        .lerp(new T.Color(0xffeee1), smooth(0.02, 0.7, t))
        .lerp(new T.Color(0xff93ac), smooth(0.68, 1, t) * (0.47 + 0.52 * f))
      return [
        [x + length * si - w * co, y + rise, z + length * co + w * si],
        tint.multiplyScalar(0.9 + 0.1 * Math.cos(u * 6.28)),
      ]
    })
  }
  b.lump(0xffbf36, [x, y + 0.118, z], [0.028, 0.029, 0.028], undefined, 2)
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      top: XYZ = [x + 0.03 * Math.cos(a), y + 0.141 + 0.01 * Math.sin(a * 3), z + 0.03 * Math.sin(a)]
    b.rod(0xf8b222, [x, y + 0.098, z], top, 0.0024)
    b.lump(0xffe595, top, [0.0049, 0.007, 0.0049], undefined, 0)
  }
}

export function* createPondAndLeaves(scene: T.Scene, sky: SkyController, stones: BankStone[]) {
  const rnd = random(606)
  const food = createFeeding(scene)

  const padPositions: Pad[] = [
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
  const koi = Array.from({ length: shoalSize }, () => new T.Vector4())
  const piers = [-1.62, 1.62].flatMap((x) => [2, 4, 6].map((i) => [x, bridgePostZ(x, i)]))
  const mirror = pondMirror(waterY)
  const pond = new T.Mesh(
    new T.PlaneGeometry(poolWidth, poolLength).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: {
        ...mirror.uniforms,
        depthField: { value: pondBed(ground, waterY, stones, padPositions, piers) },
        koi: { value: koi },
        tex: { value: sky.tex },
        sun: { value: sky.sunDir },
        moon: { value: sky.moonDir },
        horizon: { value: sky.horizon },
        time: sky.timeUniform,
        night: sky.nightUniform,
        feedAge: food.age,
        feedCenter: { value: feedingSpot },
      },
      transparent: true,
      defines: { SHOAL_SIZE: koi.length },
      vertexShader:
        'varying vec2 vUv;\n' + worldRayVert.replace('void main(){', 'void main(){ vUv=vec2(uv.x,1.-uv.y);'),
      fragmentShader: pondFragment,
    }),
  )
  pond.position.set(0, waterY, -2.5)
  pond.name = 'garden-pond'
  mirror.attach(pond, sky.timeUniform)
  scene.add(pond)

  // Floating lily pads, lotus blossoms, and a few fallen maple leaves resting gently on the water.
  const pads = new Model(true)

  for (const [px, pz, r] of padPositions) {
    yield
    lily(pads, px, pz, r, rnd() * Math.PI * 2, rnd() < 0.47 || px === 4.5)
  }
  // Anchor the reeds to the actual waterline, including the shallower terrace below the pavilion.
  yield
  const margin = random(451)
  for (const [a, h] of [
    [-0.88, 0.76],
    [-0.76, 0.43],
    [-0.46, 0.84],
    [-0.36, 0.52],
    [-0.17, 0.39],
    [0.16, 0.47],
    [0.32, 0.78],
    [0.81, 0.56],
    [1.05, 0.73],
    [2.09, 0.58],
    [2.43, 0.76],
    [2.54, 0.42],
    [2.9, 0.65],
    [3.3, 0.84],
    [3.42, 0.5],
    [3.8, 0.44],
    [4.02, 0.73],
  ]) {
    const dx = Math.cos(a) * 9.5,
      dz = Math.sin(a) * 6.7
    let lo = 0.5,
      hi = 1.24
    for (let k = 0; k < 8; k++) {
      const r = (lo + hi) / 2
      if (ground(dx * r, -2.5 + dz * r) < waterY - 0.05) lo = r
      else hi = r
    }
    const x = dx * hi,
      z = -2.5 + dz * hi
    reeds(pads, x, ground(x, z), z, h, margin)
    if (h < 0.6) continue
    for (let j = 0; j < 3; j++) {
      const r = hi - 0.04 - margin() * 0.05
      const px = dx * r + (margin() - 0.5) * 0.64,
        pz = -2.5 + dz * r + (margin() - 0.5) * 0.64
      if (ground(px, pz) < waterY) maple(pads, j ? 0xd64b24 : 0xffbd35, px, waterY + 0.009, pz, margin() * 6)
    }
  }
  const floatLeafCols = [0xd64129, 0xeb6c2e, 0xf2c13c]
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2
    const rad = 0.25 + rnd() * 0.68
    const lx = Math.cos(a) * 8.4 * rad
    const lz = -2.5 + Math.sin(a) * 5.8 * rad
    maple(pads, floatLeafCols[i % 3], lx, waterY + 0.009, lz, rnd() * 6)
  }
  pads.build(scene, false, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })).name =
    'water-plants'

  const scales = koiMaterial(sky.timeUniform, waterY)
  function placeKoi(idx: number) {
    const mesh = makeKoi(scene, scales, idx)
    const side = idx % 2 === 0 ? -1 : 1
    const north = idx < 2 // The stone shelf below the tea pavilion narrows this end of the pond.
    return {
      mesh,
      cx: side * (north ? 4.5 : 3.8 + (idx % 3) * 0.87),
      cz: north ? -4.4 : -2.5 + (Math.floor(idx / 2) - 1.5) * 1.7,
      rx: (1.18 + rnd() * 0.85) * (north ? 0.76 : 1),
      rz: (1 + rnd() * 0.67) * (north ? 0.47 : 1),
      speed: (0.22 + rnd() * 0.14) * (idx % 2 === 0 ? 1 : -1),
      phase: rnd() * Math.PI * 2,
      seek: 0,
      slot: Math.floor(idx / 2),
    }
  }
  const koiList: ReturnType<typeof placeKoi>[] = []
  for (const idx of koi.keys()) {
    yield
    koiList.push(placeKoi(idx))
  }
  yield

  // Delicate drifting autumn maple & ginkgo leaves (smaller and more natural).
  const leafCount = 174
  const leafMat = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const airborne = [false, true].map((gold) => {
    const leaf = new Batch()
    if (gold) ginkgo(leaf)
    else maple(leaf, 0xffffff, 0, 0, 0, 0)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(leaf.positions, 3))
    geo.computeVertexNormals()
    scatterLeaves(scene, geo, leafMat, gold)
    const mesh = new T.InstancedMesh(geo, leafMat, gold ? leafCount / 3 : (leafCount * 2) / 3)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  })
  const leafPalette = [0xd94126, 0xe87932, 0xc93922, 0xf29237]
  const color = new T.Color()
  const leafData = Array.from({ length: leafCount }, (_, i) => {
    const gold = i >= airborne[0].count
    const mesh = airborne[gold ? 1 : 0]
    const index = gold ? i - airborne[0].count : i
    mesh.setColorAt(index, color.set(gold ? (i % 2 ? 0xf2bf3c : 0xf5cf51) : leafPalette[i % leafPalette.length]))
    return {
      mesh,
      index,
      x: (rnd() - 0.5) * 38,
      z: (rnd() - 0.5) * 40 + 2,
      y0: 3.6 + rnd() * 11.5,
      speed: 0.35 + rnd() * 0.33,
      sway: 0.47 + rnd() * 0.58,
      phase: rnd() * Math.PI * 2,
      scale: 0.58 + rnd() * 0.52,
    }
  })

  const dummy = new T.Object3D()

  let swimming = false
  function update(dt: number, time: number, eye: T.Vector3) {
    const before = food.age.value
    food.update(dt)
    const age = food.age.value
    for (let i = 0; i < koiList.length; i++) {
      const k = koiList[i]
      const a = time * k.speed + k.phase + 0.083 * Math.sin(time * 0.82 + k.phase)
      let x = k.cx + Math.cos(a) * k.rx
      let z = k.cz + Math.sin(a) * k.rz
      let heading = Math.atan2(-Math.sin(a) * k.rx * k.speed, Math.cos(a) * k.rz * k.speed)
      let lift = 0
      // Only the eastern shoal approaches the tray. Keep each fish's free-swim
      // phase running so another handful never snaps it across the pond.
      if (k.cx > 0) {
        const gathering = age < 7.4 + 0.38 * k.slot
        if ((gathering && age >= 0.8 + 0.14 * k.slot) || k.seek > 0) {
          k.seek = T.MathUtils.clamp(k.seek + (gathering ? dt / 3.4 : -dt / 4.5), 0, 1)
          const t = smooth(0, 1, k.seek)
          // Each fish makes a separate short pass at the food, then
          // turns out. Use the running clock so a second handful is continuous.
          const beat = time * (1.23 + 0.09 * k.slot) + k.phase
          const spin =
            k.slot * 1.565 - 1.93 + 0.23 * Math.sin(beat * 0.69) + 0.12 * Math.cos(time * 0.62 + k.phase)
          const radius = 0.49 + 0.138 * Math.cos(beat) + 0.045 * Math.cos(beat * 1.41)
          x = mix(x, feedingSpot.x + 0.082 + radius * Math.cos(spin), t)
          z = mix(z, feedingSpot.y + radius * Math.sin(spin), t)
          lift = t * (0.036 - 0.019 * Math.cos(beat))
          const dx = x - k.mesh.position.x
          const dz = z - k.mesh.position.z
          const course = Math.hypot(dx, dz) > 0.00001 ? Math.atan2(dx, dz) : k.mesh.rotation.y
          const aim = Math.atan2(feedingSpot.x - x, feedingSpot.y - z)
          const yaw =
            course + Math.atan2(Math.sin(aim - course), Math.cos(aim - course)) * smooth(0.68, 0.99, t) * 0.86
          const turn = yaw - k.mesh.rotation.y
          const steer = k.mesh.rotation.y + Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 4.6))
          heading += Math.atan2(Math.sin(steer - heading), Math.cos(steer - heading)) * smooth(0, 0.09, t)
        }
      }
      // Ease under passing fish as their paths cross.
      let y = waterY - 0.213 + lift + 0.007 * Math.sin(k.phase + time * 1.41)
      for (let j = 0; j < i; j++) {
        const p = koiList[j].mesh.position
        const distance = Math.hypot(x - p.x, z - p.z)
        if (distance < 0.84) y = mix(y, Math.min(y, p.y - 0.255), smooth(0.84, 0.32, distance))
      }
      k.mesh.position.set(x, y, z)
      k.mesh.rotation.order = 'YXZ'
      k.mesh.rotation.z = 0.072 * Math.sin(1.56 * time + k.phase)
      k.mesh.rotation.x = -lift * 2.76 + 0.025 * Math.sin(time * 1.2 + k.phase)
      const target = heading + 0.064 * (1 - smooth(0, 0.15, k.seek)) * Math.sin(time * 4.5 + k.phase)
      const delta = target - k.mesh.rotation.y
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
      const limit = 2.46 * dt
      // Preserve the heading on a paused frame. A time jump still needs
      // to place a newly loaded fish along the tangent of its new path.
      k.mesh.rotation.y =
        !swimming || (k.seek === 0 && dt === 0) || dt > 1
          ? target
          : k.mesh.rotation.y + T.MathUtils.clamp(turn, -limit, limit)
      koi[i].set(x, z, Math.sin(k.mesh.rotation.y), Math.cos(k.mesh.rotation.y))
    }
    swimming = true

    for (let i = 0; i < leafCount; i++) {
      const d = leafData[i]
      const h = 11.5
      const altitude = (((d.y0 - time * d.speed) % h) + h) % h
      const x = d.x + Math.sin(time * d.sway + d.phase) * 1.4 + Math.cos(time * 0.35 + i) * 0.45
      const z = d.z + Math.cos(time * d.sway * 0.8 + d.phase) * 1.2
      const floor = onBridge(x, z) ? bridgeHeight(z) : Math.max(waterY, ground(x, z))
      const y = 1.55 + altitude
      const fade = T.MathUtils.smoothstep(y - floor, 0, 0.6) * T.MathUtils.smoothstep(h - altitude, 0, 1.6)
      dummy.position.set(x, y, z)
      dummy.rotation.set(
        Math.sin(time * 1.7 + d.phase) * 0.85,
        time * 0.9 + d.phase,
        Math.cos(time * 1.5 + d.phase) * 0.75,
      )
      const near = T.MathUtils.smoothstep(dummy.position.distanceToSquared(eye), 0.22, 1.7)
      dummy.scale.setScalar(onPavilion(x, z) && y < 8.2 ? 0 : d.scale * fade * near)
      dummy.updateMatrix()
      d.mesh.setMatrixAt(d.index, dummy.matrix)
    }
    for (const mesh of airborne) mesh.instanceMatrix.needsUpdate = true
    return before < 0.8 && age >= 0.8
  }
  return { update, scatter: food.scatter, ready: () => food.age.value > 1.2 }
}
