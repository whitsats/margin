import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Scene, PerspectiveCamera, Ray, Raycaster, Vector3 } from 'three'

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())

const { Walker } = await server.ssrLoadModule('/src/player/index.ts')
const { eyeHeight, buildInSlices, staged } = await server.ssrLoadModule('/src/core/scene.ts')
const {
  createStationScene,
  pathX: stationPathX,
  floor: stationFloor,
  stovePos,
  radioPos,
  notebookPos,
  doorHinge,
  snowmanPos,
  starPos,
  starSeat,
} = await server.ssrLoadModule('/src/scenes/station/index.ts')
const {
  createCourtyardScene,
  pathX: courtPathX,
  floor: courtFloor,
  lanternSwitchPos,
  windChimePos,
  teaTablePos,
  feedTrayPos,
  windNotesPos,
} = await server.ssrLoadModule('/src/scenes/courtyard/index.ts')
const {
  createHighlandScene,
  pathX: highPathX,
  floor: highFloor,
  bellPos,
  highlandScopePos,
  kiteTarget,
  picnicTarget,
  cabinDoorHinge,
  logbookPos,
  beaconSwitchPos,
} = await server.ssrLoadModule('/src/scenes/highland/index.ts')
const { daySeconds } = await server.ssrLoadModule('/src/core/daylight.ts')
const { atmosphere } = await server.ssrLoadModule('/src/core/atmosphere.ts')
const { scenes } = await server.ssrLoadModule('/src/scenes/index.ts')
const { Journal, stamps, stampIds } = await server.ssrLoadModule('/src/core/journal.ts')
const { FoliageCell } = await server.ssrLoadModule('/src/core/foliage.ts')
const { buildCypressTree, buildGinkgoTree, buildMapleTree, buildSpruceTree } =
  await server.ssrLoadModule('/src/core/trees.ts')
const { random } = await server.ssrLoadModule('/src/core/shapes.ts')

const { LeafLayers } = await server.ssrLoadModule('/src/core/leafLayers.ts')
const { ContactShadows, offsetPoint } = await server.ssrLoadModule('/src/core/shade.ts')
const { disposeScene } = await server.ssrLoadModule('/src/core/dispose.ts')

test('散步手记：四景各有六枚印章，只记初遇，重开和同时打开的手记能读到新发现', () => {
  assert.equal(stampIds.length, 24)
  for (const scene of scenes) {
    const page = stampIds.filter(id => stamps[id][0] === scene.id)
    assert.equal(page.length, 6)
    assert.equal(new Set(page.map(id => stamps[id][1])).size, page.length)
  }
  const saved = new Map()
  let writes = 0
  const storage = () => ({
    getItem: key => saved.get(key) ?? null,
    setItem(key, value) {
      saved.set(key, value)
      writes++
    },
  })
  const walk = new Journal(storage)
  const second = new Journal(storage)
  assert.equal(walk.dates.size, 0)
  assert.equal(walk.record('snowman'), true)
  assert.equal(walk.record('snowman'), false)
  assert.equal(second.record('snowman'), false)
  assert.equal(second.record('shell'), true)
  walk.refresh()
  assert.equal(writes, 2)
  assert.deepEqual(walk.dates, second.dates)
  assert.deepEqual(new Journal(storage).dates, walk.dates)
})

test('散步手记：忽略损坏的日期，存储禁用或写满后仍可在当次漫步中收集', () => {
  for (const storage of [
    () => { throw new Error('disabled') },
    () => ({
      getItem: key => key.endsWith('snowman') ? '9000000000000000' : 'broken',
      setItem() { throw new Error('full') },
    }),
  ]) {
    const journal = new Journal(storage)
    assert.equal(journal.dates.size, 0)
    assert.equal(journal.record('snowman'), true)
    journal.refresh()
    assert.equal(journal.temporary, true)
    assert.equal(journal.record('snowman'), false)
    assert.equal(journal.dates.size, 1)
  }
})

test('分批建景与直接建景结果一致，取消后不再生成旧场景', async (t) => {
  const frame = globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame = (f) => setTimeout(f, 0)
  t.after(() => {
    if (frame) globalThis.requestAnimationFrame = frame
    else delete globalThis.requestAnimationFrame
  })
  const make = staged(function* (scene) {
    scene.name += '山'
    yield
    scene.name += '海'
    return scene.name
  })
  const replacement = new AbortController()
  assert.equal(await buildInSlices(make.steps(new Scene()), replacement.signal), make(new Scene()))
  const old = new Scene()
  const cancelled = buildInSlices(make.steps(old), replacement.signal)
  replacement.abort()
  await assert.rejects(cancelled, {name: 'AbortError'})
  assert.equal(old.name, '')
})

test('近处的叶片有弯曲的叶面，转身和变焦会更新可见枝叶，换景会释放缓冲', () => {
  const scene = new Scene()
  const original = scene.onBeforeRender
  const layers = new LeafLayers()
  const cell = new FoliageCell(7, layers)
  const here = [0, 0, -4]
  for (const species of ['oak', 'maple', 'ginkgo'])
    cell.leafSpray(0xffce44, here, [0.7, 0.5, 0.7], 0.4, true, species)
  cell.leafSpray(0xbbff55, [0, 0, 4], [0.4, 0.3, 0.4], 0.2, false, 'oak')
  cell.bamboo(here, 0.24)
  cell.pineSpray(0x285944, here, [0, -0.35, -5], 0.54)
  // A tree planted as part of the far forest must still gain detail on approach.
  cell.snowPineSpray(0x285944, [3, 0, -5], [3, -0.35, -6], 0.43, false)
  layers.mount(scene, { value: 0 })
  const cam = new PerspectiveCamera(70, 1.7, 0.045, 200)
  function draw() {
    cam.updateMatrixWorld()
    cam.updateProjectionMatrix()
    scene.onBeforeRender(null, scene, cam)
  }
  draw()
  assert.equal(scene.children.length, 7)
  for (const mesh of scene.children) {
    assert.equal(mesh.visible, mesh.name !== 'near-sprig')
    assert.equal(mesh.count, Number(mesh.visible))
    for (const attr of Object.values(mesh.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
    mesh.geometry.computeBoundingBox()
    assert.ok(
      mesh.geometry.boundingBox
        .getSize(new Vector3())
        .toArray()
        .every((x) => x > 0.1),
    )
  }
  const maple = scene.getObjectByName('near-maple')
  const basePose = maple.instanceMatrix.array.slice(0, 16)
  for (const z of [4, 8, 4, 0]) {
    cam.position.z = z
    draw()
    assert.equal(maple.count, 1)
    assert.deepEqual(maple.instanceMatrix.array.slice(0, 16), basePose)
  }
  const version = maple.instanceMatrix.version
  cam.position.y = 0.05
  draw()
  assert.equal(maple.instanceMatrix.version, version)
  cam.fov = 8
  draw()
  assert.equal(scene.getObjectByName('near-snow').visible, false)
  cam.rotation.y = Math.PI
  draw()
  assert.equal(maple.count, 0)
  assert.equal(scene.getObjectByName('near-sprig').count, 1)
  cam.position.x = 16
  draw()
  assert.ok(scene.children.every((m) => !m.visible && m.count === 0))
  let released = false
  maple.addEventListener('dispose', () => {
    released = true
  })
  disposeScene(scene)
  assert.ok(released)
  assert.equal(scene.onBeforeRender, original)
})

test('接触影跟随同一米网格和地形对角线，旋转后仍以米为单位衰减', () => {
  const scene = new Scene()
  const shadows = new ContactShadows()
  const floor = (x, z) => 0.4 * x * z + 0.13 * x
  const yaw = 0.69
  const origin = [1.13, 0, -0.74]
  shadows.foot(origin, 0.14, 0.26, 0.18, 0.58, yaw, false, floor)
  shadows.mount(scene)
  const g = scene.getObjectByName('contact-shadows').geometry
  const { position, shadowPatch, shadowStyle } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    assert.ok(Number.isInteger(x) && Number.isInteger(z))
    assert.ok(Math.abs(position.getY(i) - floor(x, z) - 0.0014) < 1e-5)
    const projected = offsetPoint(origin, yaw, shadowPatch.getX(i), shadowPatch.getY(i))
    assert.ok(Math.hypot(x - projected[0], z - projected[2]) < 1e-5)
    assert.ok(Math.abs(shadowStyle.getX(i) - 0.18) < 1e-5)
  }
  for (let i = 0; i < g.index.count; i += 6) {
    const b = g.index.getX(i + 1),
      c = g.index.getX(i + 2)
    assert.equal(position.getX(b) + position.getZ(b), position.getX(c) + position.getZ(c))
  }
  disposeScene(scene)
})

test('三张高地长椅的四脚均落在步行面上，观景台下方不露草坡', async () => {
  const { highlandSeats } = await server.ssrLoadModule('/src/scenes/highland/structures.ts')
  const { ground } = await server.ssrLoadModule('/src/scenes/highland/terrain.ts')
  for (const { position, yaw } of highlandSeats)
    for (const dx of [-0.82, 0.82])
      for (const dz of [-0.251, 0.24]) {
        const [x, y, z] = offsetPoint(position, yaw, dx, dz)
        assert.ok(Math.abs(highFloor(x, z) - y) < 0.002)
      }
  assert.ok(Math.abs(highFloor(0, -24.49) - highFloor(0, -24.51)) < 0.08)
  for (let x = -4.8; x < 4.81; x += 0.4) for (let z = -30.5; z < -24.49; z += 0.4) assert.ok(ground(x, z) < 32.17)
})

test('海岸柏树从近到远使用独立的鳞叶，枝叶不复用竹叶实例', () => {
  for (const detailed of [true, false]) {
    const cellLayers = new LeafLayers()
    const tree = new FoliageCell(8, cellLayers)
    const scene = new Scene()
    buildCypressTree(tree, 0, 0, 0, 6, random(22), detailed)
    tree.finish(scene)
    cellLayers.mount(scene, { value: 0 })
    assert.ok(!scene.children.some((child) => child.isInstancedMesh))
    const leaves = scene.children.find((m) => m.geometry.hasAttribute('uv')).geometry
    const { uv, position } = leaves.attributes
    assert.ok(uv.count > 0 && position.array.every(Number.isFinite))
    for (let i = 0; i < uv.count; i++) {
      assert.ok(uv.getX(i) > 0.5 && uv.getY(i) < 0.5)
    }
    leaves.computeBoundingBox()
    assert.ok(leaves.boundingBox.min.y > 0.5 && leaves.boundingBox.max.y > 5)
    disposeScene(scene)
  }
})

test('不同叶色的枫树和银杏使用各自的叶形，松树内层与梢头也使用针叶', () => {
  for (const detailed of [true, false]) {
    for (const [build, tile] of [
      [buildMapleTree, 0],
      [buildGinkgoTree, 1],
    ]) {
      const cell = new FoliageCell(12)
      const scene = new Scene()
      build(cell, 0, 0, 0, 7, random(98), detailed)
      cell.finish(scene)
      const uv = scene.children.find((mesh) => mesh.geometry.hasAttribute('uv')).geometry.attributes.uv
      assert.ok(uv.count > 0)
      for (let i = 0; i < uv.count; i++) {
        assert.equal(Math.floor(uv.getX(i) * 2), tile)
        assert.ok(uv.getY(i) < 0.5)
      }
    }
    const cell = new FoliageCell(15)
    cell.lump = () => assert.fail('松树内部不应使用实心多面体')
    const tips = []
    const spray = cell.pineSpray.bind(cell)
    cell.pineSpray = (color, root, tip, width, detail) => {
      tips.push(tip[1])
      spray(color, root, tip, width, detail)
    }
    buildSpruceTree(cell, 0, 0, 0, 7, random(80), false, detailed)
    assert.ok(Math.max(...tips) >= 7)
  }
})

test('树干与弯枝的每条边均由相邻三角形反向共用，接点的颜色和法线连续', async () => {
  const { bough, limb } = await server.ssrLoadModule('/src/core/bough.ts')
  const path = [
    [[0, 0, 0], 0.27, 0x543929],
    [[0.07, 1.65, -0.1], 0.18, 0x614836],
    [[0.85, 2.44, 0.27], 0.065, 0x70513a],
  ]
  for (const draw of [
    (m) => bough(m, path, 15),
    (m) => limb(m, ...path, true, 0.28),
    (m) => limb(m, ...path, false, 0.28),
  ]) {
    const cell = new FoliageCell(9)
    draw(cell)
    const scene = new Scene()
    cell.finish(scene)
    const { position, normal, color } = scene.children[0].geometry.attributes
    const data = new Map(),
      edges = new Set()
    const key = (attr, i) => new Vector3().fromBufferAttribute(attr, i).toArray().join(',')
    for (let i = 0; i < position.count; i++) {
      const p = key(position, i),
        q = key(position, i % 3 === 2 ? i - 2 : i + 1)
      assert.notEqual(p, q)
      const value = [key(normal, i), key(color, i)]
      if (data.has(p)) assert.deepEqual(data.get(p), value)
      data.set(p, value)
      assert.ok(!edges.has(p + '>' + q))
      if (!edges.delete(q + '>' + p)) edges.add(p + '>' + q)
    }
    assert.ok(data.size > 10)
    assert.equal(edges.size, 0)
  }
})

function interactAt(instance, x, z, targetPoint) {
  assert.ok(instance.terrain.canWalk(x, z), `Blocked viewpoint [${x}, ${z}]`)
  const eye = new Vector3(x, instance.terrain.floor(x, z) + eyeHeight.standing, z)
  const focus = instance.target(eye, new Vector3(...targetPoint).sub(eye).normalize())
  assert.ok(focus, `No target at ${targetPoint}`)
  return focus.use()
}

test('雪夜小站：从雪道走上木月台并抵达北侧信号观景台', () => {
  const scene = new Scene()
  const station = createStationScene(scene)
  const camera = new PerspectiveCamera()
  const surfaces = new Set()
  const walker = new Walker(camera, station.terrain, (s) => surfaces.add(s))
  const p = camera.position
  walker.keys.add('KeyW')
  walker.keys.add('ShiftLeft')

  for (let i = 0; i < 1600 && p.z > -18.5; i++) {
    const goalX = p.z > 10.5 ? stationPathX(p.z - 0.5) : 0.2
    const dx = goalX - p.x
    walker.yaw = -Math.atan2(dx, 0.5)
    walker.update(1 / 60, i / 60)
    assert.ok(Math.abs(p.y - eyeHeight.standing - stationFloor(p.x, p.z)) < 0.03)
  }
  assert.ok(p.z <= -18.5, 'Stopped at ' + p.toArray().join(', '))
  assert.ok(surfaces.has('snow') && surfaces.has('wood'))
  // Platform drop-off edge is guarded; open wooden level crossing lets walker cross rails to east hill when train passes!
  assert.equal(station.terrain.canWalk(2.3, -2), false)
  station.update(0.1, 29, new Vector3(0, 4.5, 10)) // Train out of crossing window
  assert.equal(station.terrain.canWalk(4.6, 10.8), true)
  assert.equal(station.terrain.canWalk(18, 6), true)
  assert.equal(station.terrain.canWalk(-24, 10), true)
  station.dispose()
  assert.equal(scene.children.length, 0)
})

test('雪夜小站：候车室内外开门后，门洞内没有遮挡视线的立柱或碰撞体', () => {
  const scene = new Scene()
  const station = createStationScene(scene)
  const meshes = scene.children.filter((o) => o.isMesh && !o.isInstancedMesh)
  const [hingeX, floorY, hingeZ] = doorHinge
  const centerZ = hingeZ + 0.7
  const ray = new Raycaster(new Vector3(), new Vector3(-1, 0, 0), 0, 3.4)
  const checkOpening = () => {
    scene.updateMatrixWorld(true)
    for (const z of [centerZ - 0.3, centerZ, centerZ + 0.3]) {
      for (const height of [0.35, 1.15, 1.62, eyeHeight.standing, 2]) {
        ray.ray.origin.set(-0.8, floorY + height, z)
        assert.equal(ray.intersectObjects(meshes, false).length, 0, `Blocked at z=${z}, height=${height}`)
      }
      for (let x = -0.8; x >= -4.2; x -= 0.1) assert.ok(station.terrain.canWalk(x, z))
    }
  }
  for (const side of [1, -1]) {
    const x = hingeX + side * 1.6
    const eye = new Vector3(x, floorY + eyeHeight.standing, centerZ)
    interactAt(station, x, centerZ, [hingeX, floorY + 1.15, centerZ])
    station.update(1.2, 1.2, eye)
    checkOpening()
    interactAt(station, x, centerZ, [hingeX - side * 0.7, floorY + 1.15, hingeZ])
    station.update(1.2, 2.4, eye)
    assert.equal(station.terrain.canWalk(hingeX, centerZ), false)
  }
  station.dispose()
})

test('雪夜小站：候车室开关门、炭火炉、留言本、电台与长椅互动及天色切换', () => {
  const scene = new Scene()
  const station = createStationScene(scene)

  // Bench on platform.
  const sit = interactAt(station, 0.4, 2.6, [-1.35, 3.57, 2.6])
  assert.equal(sit.kind, 'sit')

  // Door closed blocks entry at x = -2.4, z = -3.5.
  assert.equal(station.terrain.canWalk(-2.4, -3.5), false)
  interactAt(station, -0.8, -3.5, [doorHinge[0], doorHinge[1] + 1.15, doorHinge[2] + 0.7])
  const roomEyeY = doorHinge[1] + eyeHeight.standing
  station.update(1.2, 1.2, new Vector3(-0.8, roomEyeY, -3.5))
  for (let x = -1.2; x >= -4.2; x -= 0.1) {
    assert.ok(station.terrain.canWalk(x, -3.5), `Doorway blocked at x=${x}`)
  }

  // The rack blocks the wood itself but leaves the aisle clear.
  assert.equal(station.terrain.canWalk(-6.67, -5.55), false)
  for (let x = -4.2; x > -6.7; x -= 0.1) assert.ok(station.terrain.canWalk(x, -3.5))
  for (let z = -3.5; z > -4.9; z -= 0.1) assert.ok(station.terrain.canWalk(-6.67, z))
  const fire = scene.getObjectByName('stove-firebox')
  const byStove = new Vector3(-4.1, roomEyeY, -4.6)
  assert.equal(station.stoveLit(), true)
  interactAt(station, -4.1, -4.6, [stovePos[0] + 0.15, stovePos[1] + 0.65, stovePos[2]])
  assert.equal(station.stoveLit(), false)
  assert.equal(station.update(0.1, 1.3, byStove).audio.fireLit, false)
  assert.equal(fire.visible, false)
  interactAt(station, -4.1, -4.6, [stovePos[0] + 0.15, stovePos[1] + 0.65, stovePos[2]])
  assert.equal(station.stoveLit(), true)
  assert.equal(station.update(0.1, 1.4, byStove).audio.fireLit, true)
  assert.equal(fire.visible, true)

  // 4 rotating guestbook notes.
  const readNote = () =>
    interactAt(station, -4.9, -2.0, [notebookPos[0], notebookPos[1] + 0.9, notebookPos[2]]).text
  const notes = Array.from({ length: 4 }, readNote)
  assert.equal(new Set(notes).size, 4)
  assert.equal(readNote(), notes[0])
  assert.equal(station.terrain.canWalk(-5.43, -1.94), false)
  const desk = interactAt(station, -4.15, -2.77, [-5.43, 3.355, -1.94])
  assert.equal(desk.kind, 'sit')
  assert.equal(desk.rest.reading.read(), notes[1])
  assert.equal(readNote(), notes[2])

  // Radio channel cycle.
  for (const ch of [1, 2, 3, 0]) {
    interactAt(station, -4.3, -2.2, [radioPos[0], radioPos[1] + 0.96, radioPos[2]])
    assert.equal(station.radioChannel(), ch)
  }

  // Close door from inside & verify collision returns.
  interactAt(station, -4.0, -3.5, [doorHinge[0] - 0.7, doorHinge[1] + 1.15, doorHinge[2]])
  station.update(1.2, 2.4, new Vector3(-4.0, roomEyeY, -3.5))
  assert.equal(station.terrain.canWalk(-2.4, -3.5), false)

  // Weather starts in snowy night, cycles to blue hour then sunny winter day.
  const eye = new Vector3(0, 4.5, 0)
  assert.ok(station.update(0, 0, eye).night > 0.9)
  assert.equal(station.cycleWeather(), '暮蓝微雪')
  assert.equal(station.cycleWeather(), '冬日雪晴')
  assert.ok(station.update(6, 8, eye).night < 0.05)

  station.dispose()
})

test('秋林庭院：从山门经石阶与曲木桥走到茶亭并完成全部互动', () => {
  const scene = new Scene()
  const court = createCourtyardScene(scene)
  const camera = new PerspectiveCamera()
  const surfaces = new Set()
  const walker = new Walker(camera, court.terrain, (s) => surfaces.add(s))
  const p = camera.position
  walker.keys.add('KeyW')
  walker.keys.add('ShiftLeft')

  for (let i = 0; i < 1800 && p.z > -10.5; i++) {
    const goalX = p.z > 4 ? courtPathX(p.z - 0.5) : 0
    const dx = goalX - p.x
    walker.yaw = -Math.atan2(dx, 0.5)
    walker.update(1 / 60, i / 60)
    assert.ok(Math.abs(p.y - eyeHeight.standing - courtFloor(p.x, p.z)) < 0.035)
  }
  assert.ok(p.z <= -10.5, 'Stopped at ' + p.toArray().join(', '))
  assert.ok(surfaces.has('stone') && surfaces.has('wood'))
  // Pond off-bridge is blocked; bridge center & expanded north maple hillside are freely walkable!
  assert.equal(court.terrain.canWalk(4.5, -2.5), false)
  assert.equal(court.terrain.canWalk(0, -2.5), true)
  assert.equal(court.terrain.canWalk(-8, -32), true)
  assert.equal(court.terrain.canWalk(26, -6), true)

  // Stone lantern toggle.
  assert.equal(court.lanternsLit(), true)
  interactAt(court, 0.6, 5.3, [
    lanternSwitchPos[0],
    court.terrain.ground(lanternSwitchPos[0], lanternSwitchPos[2]) + 1.5,
    lanternSwitchPos[2],
  ])
  assert.equal(court.lanternsLit(), false)
  interactAt(court, 0.6, 5.3, [
    lanternSwitchPos[0],
    court.terrain.ground(lanternSwitchPos[0], lanternSwitchPos[2]) + 1.5,
    lanternSwitchPos[2],
  ])
  assert.equal(court.lanternsLit(), true)

  // Wind chime returns chime sound event.
  const chimeRes = interactAt(court, 2.2, -9.8, [windChimePos[0], windChimePos[1] - 0.1, windChimePos[2]])
  assert.equal(chimeRes.kind, 'toast')
  assert.equal(chimeRes.sound?.kind, 'chime')

  // Tea table 4 rotating autumn notes.
  const readNote = () =>
    interactAt(court, 0.3, -10.6, [teaTablePos[0] + 0.34, teaTablePos[1] + 0.55, teaTablePos[2] + 0.05]).text
  const notes = Array.from({ length: 4 }, readNote)
  assert.equal(new Set(notes).size, 4)
  assert.equal(readNote(), notes[0])

  // Cushion seat & weather cycle.
  const mat = interactAt(court, -1.6, -10.5, [-2.45, 4.78, -9.85])
  const bench = interactAt(court, 10.8, -0.5, [10.8, 4.5, -2.2])
  assert.equal(mat.kind, 'sit')
  assert.equal(bench.kind, 'sit')
  assert.ok(bench.eye.y - 4 > mat.eye.y - 4.28)
  assert.equal(court.cycleWeather(), '晚霞染枫')
  assert.equal(court.cycleWeather(), '静夜庭灯')
  assert.ok(court.update(6, 6, new Vector3(0, 6, 0)).night > 0.9)

  court.dispose()
  assert.equal(scene.children.length, 0)
})

test('云海风车：三座风车的叶片整圈避开外廊并留出通行高度', () => {
  const scene = new Scene()
  const high = createHighlandScene(scene)
  const rotors = scene.children.filter((o) => o.name === 'windmill-rotor')
  assert.equal(rotors.length, 3)
  high.update(0.1, 5, new Vector3(0, 32, 0))
  scene.updateMatrixWorld(true)
  const towers = [
    [-11.5, 4, 1],
    [17.5, -14, 0.82],
    [-34, -14, 0.92],
  ]
  for (const [cx, cz, scale] of towers) {
    const rotor = rotors.find((o) => Math.hypot(o.position.x - cx, o.position.z - cz) < 5)
    assert.ok(rotor)
    const axis = rotor.getWorldDirection(new Vector3())
    assert.ok(Math.abs(axis.y) < 1e-6)
    const offset = (rotor.position.x - cx) * axis.x + (rotor.position.z - cz) * axis.z
    // Rotation preserves axial depth and radial distance, including at the sail corners.
    const pos = rotor.children[0].geometry.attributes.position
    let radius = 0,
      back = Infinity,
      front = -Infinity
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i))
      if (r < 0.5 * scale) continue // Hub and bearing
      radius = Math.max(radius, r)
      back = Math.min(back, pos.getZ(i))
      front = Math.max(front, pos.getZ(i))
    }
    assert.ok(radius > 5 * scale)
    assert.ok(offset + back > 3 * scale + 0.2, 'Rotor intersects the gallery')
    assert.equal(
      high.terrain.canWalk(cx + axis.x * 3.41 * scale, cz + axis.z * 3.41 * scale),
      false,
      'solid doorstep',
    )
    assert.equal(high.terrain.canWalk(cx + 3 * scale, cz), false)
    for (let i = 0; i < 360; i++) {
      const angle = (i * Math.PI) / 180
      const side = radius * Math.cos(angle)
      const y = rotor.position.y + radius * Math.sin(angle)
      for (const depth of [back, front]) {
        const x = rotor.position.x + side * axis.z + depth * axis.x
        const z = rotor.position.z - side * axis.x + depth * axis.z
        assert.ok(y - high.terrain.ground(x, z) > 2.2, `Low sail at ${cx}, ${cz}, angle ${i}`)
      }
    }
  }
  high.dispose()
})

test('云海风车：沿山脊走到云海悬崖观景台并完成铜钟、望远镜、气象屋互动', () => {
  const scene = new Scene()
  const high = createHighlandScene(scene)
  const camera = new PerspectiveCamera()
  const surfaces = new Set()
  const walker = new Walker(camera, high.terrain, (s) => surfaces.add(s))
  const p = camera.position
  walker.keys.add('KeyW')
  walker.keys.add('ShiftLeft')

  for (let i = 0; i < 2000 && p.z > -27.5; i++) {
    const goalX = p.z > -24.5 ? highPathX(p.z - 0.5) : 0
    const dx = goalX - p.x
    walker.yaw = -Math.atan2(dx, 0.5)
    walker.update(1 / 60, i / 60)
    assert.ok(Math.abs(p.y - eyeHeight.standing - highFloor(p.x, p.z)) < 0.035)
  }
  assert.ok(p.z <= -27.5, 'Stopped at ' + p.toArray().join(', '))
  assert.ok(surfaces.has('stone') && surfaces.has('wood'))
  // Overlook cliff guardrail blocks stepping off, while wide plateau & west windmill meadow have zero air walls!
  assert.equal(high.terrain.canWalk(0, -30.2), false)
  assert.equal(high.terrain.canWalk(-26, -12), true)
  assert.equal(high.terrain.canWalk(26, 8), true)
  assert.equal(high.terrain.canWalk(0, 38), true)

  // Strike bronze bell -> returns bell sound event.
  const bellRes = interactAt(high, -1.6, -27.8, [bellPos[0], bellPos[1] + 1.55, bellPos[2]])
  assert.equal(bellRes.kind, 'toast')
  assert.equal(bellRes.sound?.kind, 'bell')

  // Telescope on cliff overlook.
  const scopeRes = interactAt(high, 1.2, -27.4, [
    highlandScopePos[0],
    highlandScopePos[1] + 1.44,
    highlandScopePos[2],
  ])
  assert.equal(scopeRes.kind, 'telescope')
  assert.ok(scopeRes.pitch > 0.15 && scopeRes.yaw > 0.3)
  high.update(0.1, 118, scopeRes.eye)
  const later = interactAt(high, 1.2, -27.4, [
    highlandScopePos[0],
    highlandScopePos[1] + 1.44,
    highlandScopePos[2],
  ])
  assert.ok(Math.abs(scopeRes.yaw - later.yaw) > 0.05, 'reopening follows the moving balloon')

  // Weather observatory door, 4 rotating logs, beacon light toggle.
  assert.equal(high.terrain.canWalk(4.2, -3.5), false)
  interactAt(high, 2.7, -3.5, [cabinDoorHinge[0], cabinDoorHinge[1] + 1.15, cabinDoorHinge[2] + 0.69])
  const roomEyeY = cabinDoorHinge[1] + eyeHeight.standing
  high.update(1.2, 1.2, new Vector3(2.7, roomEyeY, -3.5))
  for (let x = 2.8; x <= 6.2; x += 0.1) {
    assert.ok(high.terrain.canWalk(x, -3.5), `Observatory doorway blocked at x=${x}`)
  }

  const readLog = () => interactAt(high, 6.4, -3.5, [logbookPos[0], logbookPos[1] + 0.86, logbookPos[2]]).text
  const logs = Array.from({ length: 4 }, readLog)
  assert.equal(new Set(logs).size, 4)
  assert.equal(readLog(), logs[0])
  assert.equal(high.terrain.canWalk(7.22, -3.5), false)
  const desk = interactAt(high, 6.1, -3.5, [7.22, 29.586, -3.5])
  assert.equal(desk.kind, 'sit')
  assert.equal(desk.rest.reading.read(), logs[1])
  assert.equal(readLog(), logs[2])

  assert.equal(high.beaconLit(), true)
  interactAt(high, 6.4, -4.6, [beaconSwitchPos[0], beaconSwitchPos[1] + 1.2, beaconSwitchPos[2]])
  assert.equal(high.beaconLit(), false)
  interactAt(high, 6.4, -4.6, [beaconSwitchPos[0], beaconSwitchPos[1] + 1.2, beaconSwitchPos[2]])
  assert.equal(high.beaconLit(), true)

  // Close door from inside & verify collision restores.
  interactAt(high, 5.8, -3.5, [cabinDoorHinge[0] + 0.69, cabinDoorHinge[1] + 1.15, cabinDoorHinge[2]])
  high.update(1.2, 2.4, new Vector3(5.8, roomEyeY, -3.5))
  assert.equal(high.terrain.canWalk(4.2, -3.5), false)

  // Weather transitions.
  assert.equal(high.cycleWeather(), '霞光金顶')
  assert.equal(high.cycleWeather(), '星夜云潮')
  assert.ok(high.update(6, 6, new Vector3(0, 34, 0)).night > 0.9)

  high.dispose()
  assert.equal(scene.children.length, 0)
})

test('雪夜小站：雪人可以重新堆起，星灯和观景凳可分别使用', () => {
  const scene = new Scene()
  const station = createStationScene(scene)
  const eye = new Vector3(stationPathX(18), 4, 19)
  const build = () => interactAt(station, eye.x, eye.z, [snowmanPos[0], snowmanPos[1] + 0.84, 18])
  const pieces = ['snowman-coat-buttons', 'snowman-smile', 'snowman-knit'].map(name => scene.getObjectByName(name))
  assert.ok(pieces.every(piece => !piece.visible))
  const changes = new Set()
  for (let i = 1; i <= 4; i++) {
    const action = build()
    assert.equal(action.sound.kind, 'snow')
    assert.equal(action.stamp, i === 3 ? 'snowman' : undefined)
    changes.add(action.text)
    station.update(0.5, i / 2, eye)
    assert.ok(pieces.every((piece, layer) => piece.visible === (layer < i % 4)))
  }
  assert.equal(changes.size, 4)
  assert.equal(build().text, [...changes][0])
  const veil = scene.getObjectByName('station-aurora')
  const strength = veil.material.uniforms.strength
  const before = strength.value
  assert.ok(veil.visible && before > 0)
  const light = () => interactAt(station, 0, -18.8, starPos)
  const lit = light()
  assert.equal(lit.stamp, 'star')
  assert.equal(lit.sound.kind, 'chime')
  station.update(6, 8, eye)
  assert.ok(strength.value > before)
  const sit = interactAt(station, 0, -18.8, [starSeat[0], starSeat[1] + 0.55, starSeat[2]])
  assert.equal(sit.kind, 'sit')
  assert.ok(sit.pitch > 0)
  const unlit = light()
  assert.notEqual(unlit.text, lit.text)
  assert.equal(unlit.stamp, undefined)
  station.cycleWeather()
  station.cycleWeather()
  station.update(5, 13, eye)
  assert.equal(veil.visible, false)
  station.dispose()
})

test('秋林庭院：鱼食落水后四尾锦鲤聚拢，能再次投喂和轮读风笺', () => {
  const scene = new Scene()
  const court = createCourtyardScene(scene)
  const eye = new Vector3(0.5, courtFloor(0.5, -0.58) + eyeHeight.standing, -0.58)
  const feed = () => interactAt(court, eye.x, eye.z, feedTrayPos)
  const meal = feed()
  assert.equal(meal.sound.kind, 'rustle')
  assert.equal(meal.stamp, 'koi')
  assert.equal(court.update(0.4, 0.4, eye).event, undefined)
  assert.equal(court.update(0.5, 0.9, eye).event.kind, 'water')
  for (let i = 10; i <= 50; i++) court.update(0.1, i / 10, eye)
  const gathered = scene
    .getObjectsByProperty('name', 'koi')
    .filter(({ position }) => Math.hypot(position.x - 3.6, position.z + 1.45) < 0.85)
  assert.equal(gathered.length, 4)
  assert.equal(interactAt(court, eye.x, eye.z, [3.6, 3.55, -1.45]).sound.kind, 'rustle')
  const fish = scene.getObjectsByProperty('name', 'koi')
  const pond = scene.getObjectByName('garden-pond')
  const { koi, depthField } = pond.material.uniforms
  assert.equal(koi.value.length, fish.length)
  assert.ok(fish.length >= 8)
  const bed = depthField.value.image
  assert.ok(bed.data[4 * Math.floor((bed.height * bed.width + bed.width) / 2)] > 110)
  assert.equal(bed.data[0], 0)
  const bank = scene.getObjectByName('pond-bank').geometry.attributes
  assert.equal(bank.soil.count, bank.position.count)
  for (const f of fish) {
    const { position, carp } = f.geometry.attributes
    assert.equal(position.count, carp.count)
    assert.ok(position.array.every(Number.isFinite))
  }
  // Follow them through the second approach and the return to free swimming.
  for (let j = 1; j <= 135; j++) {
    const last = fish.map((f) => f.rotation.y)
    court.update(0.1, 5 + j / 10, eye)
    fish.forEach((f, i) => {
      const { x, y, z } = f.position
      assert.ok(Math.abs(f.rotation.y - last[i]) <= 0.247)
      assert.equal(koi.value[i].x, x)
      assert.equal(koi.value[i].y, z)
      assert.ok(y + 0.14 < pond.position.y && y - 0.14 > court.terrain.ground(x, z))
    })
  }
  const read = () => interactAt(court, -10.6, -32.4, windNotesPos).text
  const notes = Array.from({ length: 4 }, read)
  assert.equal(new Set(notes).size, 4)
  assert.equal(read(), notes[0])
  court.dispose()
})

test('云海风车：放飞和收回纸鸢，躺下看云时可让天色流转或定格', () => {
  const scene = new Scene()
  const high = createHighlandScene(scene)
  const atBlanket = (aim) => interactAt(high, 0, -17.5, aim)
  const kite = scene.getObjectByName('paper-kite')
  const start = kite.position.clone()
  const drum = scene.getObjectByName('kite-drum')
  const reelAngle = drum.rotation.x
  const thread = scene.getObjectByName('kite-thread').geometry.attributes.position
  const ribbons = scene.getObjectsByProperty('name', 'kite-streamer')
  assert.equal(ribbons.length, 2)
  const checkRig = () => {
    const hitch = kite.localToWorld(new Vector3(0, -0.025, 0.292))
    assert.ok(new Vector3().fromBufferAttribute(thread, thread.count - 1).distanceTo(hitch) < 0.0001)
    const tip = kite.localToWorld(new Vector3(0, -0.88, 0.02))
    for (const [index, ribbon] of ribbons.entries()) {
      const path = ribbon.geometry.attributes.position
      const last = new Vector3().fromBufferAttribute(path, 2)
      assert.ok(last.distanceTo(tip) < 0.0001)
      let length = 0
      for (let i = 7; i < path.count; i += 5) {
        const pt = new Vector3().fromBufferAttribute(path, i)
        length += pt.distanceTo(last)
        last.copy(pt)
      }
      assert.ok(Math.abs(length - [3.6, 2.87][index]) < 0.001)
    }
  }
  checkRig()
  const launch = atBlanket(kiteTarget)
  assert.equal(launch.sound.kind, 'rustle')
  assert.equal(launch.stamp, 'kite')
  const pose = atBlanket(picnicTarget)
  assert.equal(pose.kind, 'sit')
  assert.ok(pose.pitch > 0 && pose.eye.y < highFloor(pose.eye.x, pose.eye.z) + 0.6)
  high.update(1, 1, pose.eye)
  checkRig()
  high.update(5, 6, pose.eye)
  assert.notEqual(drum.rotation.x, reelAngle)
  checkRig()
  assert.ok(kite.position.y > start.y + 9)
  assert.equal(atBlanket(kiteTarget).stamp, undefined)
  high.update(5, 11, pose.eye)
  assert.ok(kite.position.distanceTo(start) < 0.01)
  assert.equal(drum.rotation.x, reelAngle)
  checkRig()
  high.setTimeFlow(true)
  const mid = high.update(daySeconds / 6, 11 + daySeconds / 6, pose.eye).night
  assert.ok(mid > 0 && mid < 0.45)
  high.setTimeFlow(false)
  assert.equal(high.update(10, 21 + daySeconds / 6, pose.eye).night, mid)
  high.setTimeFlow(true)
  assert.ok(high.update(daySeconds / 2, 21 + (2 * daySeconds) / 3, pose.eye).night > 0.9)
  assert.ok(high.update(daySeconds / 3, 21 + daySeconds, pose.eye).night < 0.01)
  high.dispose()
})

test('四景的岔路可双向通行，停靠点对准可用设施，卸载不残留对象', async () => {
  assert.equal(scenes.length, 4)
  const { easelWalk, mailWalk, bambooWalk, pinwheelWalk } = await server.ssrLoadModule('/src/scenes/walks.ts')
  const walks = { island: easelWalk, station: mailWalk, courtyard: bambooWalk, highland: pinwheelWalk }
  const scene = new Scene()
  for (const desc of scenes) {
    const inst = desc.create(scene)
    assert.ok(scene.children.length > 0)
    for (const [x, z] of [
      [1, 118.2],
      [119, 28],
      [-120, 4],
      [0, -118],
    ]) {
      assert.equal(inst.terrain.canWalk(x, z), false, `${desc.id} at ${x},${z}`)
    }
    const camera = new PerspectiveCamera()
    const walker = new Walker(camera, inst.terrain, () => {})
    assert.equal(camera.position.y, inst.terrain.spawn.y + eyeHeight.standing)
    inst.update(0.05, 0.5, camera.position)
    for (const stop of desc.stops) {
      assert.ok(walker.visit(stop), stop.name)
      assert.ok(inst.target(camera.position, camera.getWorldDirection(new Vector3())), stop.name)
    }
    const path = walks[desc.id]
    for (const offset of [-0.38, 0, 0.38]) {
      let previous
      for (let d = 0; d < path.length + 0.2; d += 0.2) {
        const { x, z } = path.at(d, offset)
        const y = inst.terrain.floor(x, z)
        assert.ok(inst.terrain.canWalk(x, z), `${desc.id} blocked at ${x}, ${z}`)
        if (previous !== undefined) assert.ok(Math.abs(y - previous) < 0.31, 'step too high in one direction')
        previous = y
      }
    }
    const stop = desc.stops.find(({ x, z }) => x === path.end.x && z === path.end.z)
    assert.ok(stop && walker.visit(stop))
    const focus = () => inst.target(camera.position, camera.getWorldDirection(new Vector3()))
    const use = () => focus().use()
    if (desc.id === 'station' || desc.id === 'island') {
      if (desc.id === 'island') {
        const cloth = scene.getObjectByName('coastal-pennants').geometry
        const position = cloth.getAttribute('position')
        const uv = cloth.getAttribute('uv')
        const before = position.clone()
        inst.update(0.5, 1, camera.position)
        let tied = 0, moving = 0
        for (let i = 0; i < position.count; i++) {
          const delta = new Vector3().fromBufferAttribute(position, i)
            .distanceTo(new Vector3().fromBufferAttribute(before, i))
          if (uv.getX(i) === 0) {
            assert.equal(delta, 0)
            tied++
          }
          if (delta > 0.01) moving++
        }
        assert.ok(tied >= 8 && moving > position.count / 4)
      }
      const count = desc.id === 'station' ? 4 : 3
      const pages = Array.from({length: count}, use)
      assert.ok(pages.every(p => p.stamp === (desc.id === 'station' ? 'letter' : 'easel')))
      assert.ok(pages.every(p => p.kind === (desc.id === 'station' ? 'note' : 'toast')))
      assert.equal(new Set(pages.map(p => p.text)).size, count)
      assert.deepEqual(use(), pages[0])
    } else if (desc.id === 'courtyard') {
      const rotor = scene.getObjectByName('bamboo-waterwheel')
      const before = rotor.rotation.z
      const opened = use()
      assert.equal(opened.sound.kind, 'water')
      assert.equal(opened.stamp, 'wheel')
      assert.ok(inst.update(1, 1.5, camera.position).audio.waterDistance < 6)
      assert.ok(rotor.rotation.z > before)
      const closed = use()
      assert.equal(closed.sound.kind, 'rustle')
      assert.equal(closed.stamp, undefined)
      assert.ok(inst.update(4, 5.5, camera.position).audio.waterDistance > 10)
    } else {
      const field = scene.getObjectByName('paper-pinwheels')
      const paper = field.geometry
      paper.computeBoundingBox()
      assert.ok(paper.boundingBox.max.z - paper.boundingBox.min.z > 0.2)
      assert.equal(new Set(paper.getAttribute('paperRow').array).size, 4)
      const before = field.instanceMatrix.array.slice()
      const wind = use()
      assert.equal(wind.sound.kind, 'rustle')
      assert.equal(wind.stamp, 'pinwheel')
      inst.update(0.5, 1, camera.position)
      assert.ok(field.count > 10 && field.instanceMatrix.array.every(Number.isFinite))
      assert.notDeepEqual(field.instanceMatrix.array, before)
    }
    walker.reset()
    assert.equal(camera.position.z, inst.terrain.spawn.z)
    inst.dispose()
    assert.equal(scene.children.length, 0)
    assert.equal(scene.userData.tunnel, undefined)
  }
})

test('四景新增的悠闲岔路与慢互动均可通行、触发并完整释放', async () => {
  const { hammockWalk, eastWalk, westWalk, westRidgeWalk } = await server.ssrLoadModule('/src/scenes/walks.ts')
  const { shishiPoint } = await server.ssrLoadModule('/src/scenes/courtyard/swing.ts')
  const walks = { island: hammockWalk, station: eastWalk, courtyard: westWalk, highland: westRidgeWalk }
  const scene = new Scene()
  for (const desc of scenes) {
    const inst = desc.create(scene)
    assert.equal(scene.getObjectByName(`${desc.id}-signpost`), undefined, 'no standing signpost in ' + desc.id)
    assert.equal(scene.getObjectByName('trail-signpost'), undefined, 'no standing trail signpost in ' + desc.id)
    const path = walks[desc.id]
    for (const offset of [-0.38, 0, 0.38]) {
      let previous
      for (let d = 0; d < path.length + 0.2; d += 0.2) {
        const { x, z } = path.at(d, offset)
        const y = inst.terrain.floor(x, z)
        assert.ok(inst.terrain.canWalk(x, z), `${desc.id} new walk blocked at ${x}, ${z}`)
        if (previous !== undefined) assert.ok(Math.abs(y - previous) < 0.31, `steep step in ${desc.id}`)
        previous = y
      }
    }
    const camera = new PerspectiveCamera()
    const walker = new Walker(camera, inst.terrain, () => {})
    const stop = desc.stops.find(({ x, z }) => x === path.end.x && z === path.end.z)
    assert.ok(stop && walker.visit(stop), 'cannot visit new stop in ' + desc.id)
    const focus = () => inst.target(camera.position, camera.getWorldDirection(new Vector3()))
    assert.ok(focus(), 'no focus at new stop in ' + desc.id)

    if (desc.id === 'island' || desc.id === 'courtyard') {
      const sit = focus().use()
      assert.equal(sit.kind, 'sit')
      assert.ok(sit.rest?.extra && sit.rest?.advance)
      walker.pose(sit.kind, sit.eye, sit.yaw, sit.pitch, sit.rest)
      const startEye = camera.position.clone()
      const push = sit.rest.extra.use()
      assert.equal(sit.stamp, undefined)
      assert.equal(push.stamp, desc.id === 'courtyard' ? 'swing' : undefined)
      assert.equal(push.kind, 'toast')
      assert.equal(push.sound.kind, 'rustle')
      walker.update(0.35, 0.35)
      assert.ok(camera.position.distanceTo(startEye) > 0.02, desc.id + ' should sway gently')
      walker.stand()
      if (desc.id === 'courtyard') {
        const nearShishi = new Vector3(-16.2, inst.terrain.floor(-16.2, -7.8) + eyeHeight.standing, -7.8)
        const shishi = inst.target(nearShishi, new Vector3(...shishiPoint).sub(nearShishi).normalize())
        assert.ok(shishi)
        const knock = shishi.use()
        assert.equal(knock.kind, 'toast')
        assert.equal(knock.sound.kind, 'clack')
        let clacked = false
        for (let i = 0; i < 40; i++) {
          if (inst.update(0.1, i * 0.1, nearShishi).event?.kind === 'clack') clacked = true
        }
        assert.ok(clacked, 'shishi-odoshi auto clack')
      }
    } else if (desc.id === 'station') {
      const texts = new Set()
      for (let i = 0; i < 4; i++) {
        const res = focus().use()
        assert.equal(res.kind, 'toast')
        assert.equal(res.sound.kind, 'sizzle')
        assert.equal(res.stamp, 'roast')
        texts.add(res.text)
      }
      assert.equal(texts.size, 4)
      const state = inst.update(0.1, 1, camera.position)
      assert.equal(state.audio.fireLit, true)
      assert.ok(state.audio.fireDistance < 6)
    } else {
      const bars = scene.getObjectByName('wind-marimba-bars')
      assert.equal(bars.children.length, 7)
      const phrases = new Set()
      for (let i = 0; i < 4; i++) {
        const res = focus().use()
        assert.equal(res.kind, 'toast')
        assert.equal(res.sound.kind, 'marimba')
        assert.equal(res.stamp, 'marimba')
        phrases.add(res.text)
      }
      assert.equal(phrases.size, 4)
      const before = bars.children.map((b) => b.rotation.x)
      inst.update(0.3, 0.5, camera.position)
      assert.ok(bars.children.some((b, i) => Math.abs(b.rotation.x - before[i]) > 1e-4))
    }

    inst.dispose()
    assert.equal(scene.children.length, 0)
  }
})

test('雪夜小站：轮组按行程滚动，停稳时速度归零，离站再加速', async () => {
  const { createNightTrain } = await server.ssrLoadModule('/src/scenes/station/train.ts')
  const scene = new Scene()
  const train = createNightTrain(scene)
  const wheels = scene.getObjectByName('train-wheels')
  const shadow = scene.getObjectByName('train-shadows')
  assert.equal(shadow.parent, scene.getObjectByName('snow-train'))
  assert.ok(Math.abs(shadow.geometry.attributes.position.getY(0) + shadow.parent.position.y - 2) < 0.003)
  const eye = new Vector3(0, 4, 0)
  const sample = (time) => {
    const state = train.update(time, 0.9, eye)
    const matrix = wheels.instanceMatrix.array
    // Orientation of the upward spoke about the common axle.
    const angle = (state.centerZ + 3) / 0.318
    for (let i = 0; i < wheels.count; i++) {
      const j = i * 16
      assert.ok(Math.abs(matrix[j + 5] - Math.cos(angle)) < 1e-5)
      assert.ok(Math.abs(matrix[j + 6] - Math.sin(angle)) < 1e-5)
      assert.ok(Math.abs(Math.abs(matrix[j + 12]) - 0.72) < 1e-5)
      assert.ok(Math.abs(matrix[j + 13] - 0.318) < 1e-5)
    }
    return state
  }
  assert.equal(wheels.count, 24)
  const inbound = sample(0)
  const braking = sample(2)
  assert.ok(inbound.speed > braking.speed && braking.speed > 0)
  for (const t of [5, 11]) {
    const stopped = sample(t)
    assert.equal(stopped.speed, 0)
    assert.equal(stopped.centerZ, -3)
    assert.ok(train.blocksPoint(4.6, 10.8))
  }
  const start = sample(13)
  assert.ok(start.speed > 0 && sample(15).speed > start.speed)
  const body = scene.getObjectByName('carriage-shell')
  const { frontZ } = await server.ssrLoadModule('/src/scenes/station/coach.ts')
  const { portalZ, tunnelLength, darkDepth } = await server.ssrLoadModule('/src/scenes/station/runningGear.ts')
  for (let i = 0; i <= 380; i++) {
    const { centerZ } = sample(i / 10)
    if (body.visible) assert.ok(Math.abs(centerZ) + frontZ < portalZ + tunnelLength)
    else assert.ok(Math.abs(centerZ) - frontZ >= portalZ + darkDepth)
  }
})

test('道口净空时可横穿，停车前平稳让开列车，远离铁路后听不到近场车声', () => {
  const station = createStationScene(new Scene())
  const camera = new PerspectiveCamera()
  const walker = new Walker(camera, station.terrain, () => {})
  const crossing = { x: 4.6, z: 10.8, lookAt: [4.6, 4, -10] }
  station.update(0.1, 30, camera.position)
  assert.ok(walker.visit(crossing))
  let lastX = camera.position.x
  for (let i = 0; i <= 375; i++) {
    const time = 30 + i / 10
    walker.update(0.1, time)
    station.update(0.1, time, camera.position)
    const { x, z } = camera.position
    assert.ok(station.terrain.canWalk(x, z), `caught inside train at ${time}`)
    assert.ok(Math.abs(x - lastX) < 0.25, 'no camera jump')
    if (time === 45) assert.ok(Math.abs(x - 4.6) >= 1.72)
    lastX = x
  }
  assert.ok(walker.visit(crossing))
  const at = (x) => station.update(0.02, 36, new Vector3(x, 4, 0)).audio.trainProximity
  assert.ok(at(0) > at(40) && at(40) > at(64))
  station.dispose()
})

test('庭院岸线、亭柱遮挡、桥头两侧石灯笼', () => {
  const court = createCourtyardScene(new Scene())
  assert.equal(court.terrain.canWalk(-5.49, 3.3), false)
  const eye = new Vector3(5.55, courtFloor(5.55, -8.8) + eyeHeight.standing, -8.8)
  assert.equal(court.target(eye, new Vector3(...windChimePos).sub(eye).normalize()), null)
  for (const [x, z] of [
    [-2.55, 5.15],
    [2.45, 5.25],
  ]) {
    const before = court.lanternsLit()
    interactAt(court, Math.sign(x) * 0.6, 5.3, [x, court.terrain.ground(x, z) + 1.52, z])
    assert.equal(court.lanternsLit(), !before)
  }
  court.dispose()
})

test('灯塔前每级石阶都能落脚，踏面和脚下高度一致', async () => {
  const scene = new Scene()
  const inst = scenes.find((s) => s.id === 'island').create(scene)
  scene.updateMatrixWorld(true)
  const { floor, surface } = inst.terrain
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.2)
  let prev = floor(10, -34.4)
  for (let i = 0; i < 5; i++) {
    const z = -34.65 - i * 0.3
    const y = floor(10, z)
    assert.ok(y > prev && y - prev < 0.2)
    assert.ok(Math.abs(y - (24.523 + 0.16 * (i + 1))) < 0.001)
    assert.equal(surface(10, z), 'stone')
    assert.ok(inst.terrain.canWalk(10, z))
    ray.ray.origin.set(10, y + 0.1, z)
    const [tread] = ray.intersectObjects(scene.children, true)
    assert.ok(tread && Math.abs(tread.point.y - y) < 0.002, 'rendered step must match foot height')
    prev = y
  }
  inst.dispose()
})

test('列车经过两侧信号柱、道口和站台时，行人都能留在可站立的位置', () => {
  const station = createStationScene(new Scene())
  const terrain = station.terrain
  for (const z of [-78, -19.8, -16.2, 0, 2.5, 8.4, 11.4, 13, 23, 56, 78]) {
    for (const x of [4.1, 5.1]) {
      const p = new Vector3(x, 2, z)
      for (let i = 0; i <= 380; i++) {
        terrain.prepareStep(p, 29.5 + i / 10)
        assert.ok(terrain.canWalk(p.x, p.z), `blocked at ${x},${z} step ${i}`)
      }
    }
  }
  assert.equal(terrain.canWalk(2.48, -19.8), false)
  station.dispose()
})

test('四境共用同一昼夜，定格时保留星空与挂钟的时刻，风和水仍有独立时间', () => {
  for (const desc of scenes) {
    const scene = new Scene()
    const game = desc.create(scene)
    const sky = scene.getObjectByName('sky-dome').material.uniforms
    const clock = scene.getObjectByName('station-hands')
    const winter = desc.id === 'station'
    const eye = new Vector3(1, 5, 4)
    let t = 0
    const tick = (dt) => game.update(dt, (t += dt), eye)
    game.setTimeFlow(true)
    tick(0)
    assert.equal(!!clock, winter)
    const start = sky.sun.value.clone()
    const firstMoon = sky.moon.value.clone()
    const firstTurn = sky.turns.value
    const hands = clock?.instanceMatrix.array.slice()
    const initial = clock ? hands[5] : null
    assert.equal(start.y < 0, winter)
    assert.equal(firstMoon.y > 0, winter)
    assert.equal(sky.fullMoon.value, winter)
    assert.equal(daySeconds, 7200)
    let sawDawn = false,
      sawDusk = false
    for (let i = 1; i <= 60; i++) {
      const { night } = tick(daySeconds / 60)
      const source = sky.sun.value,
        moon = sky.moon.value
      assert.ok(Math.abs(source.length() - 1) < 1e-6 && Math.abs(moon.length() - 1) < 1e-6)
      assert.ok(night >= 0 && night <= 1.000001)
      if (winter && i === 3) {
        assert.ok(night > 0.9)
        assert.ok(firstMoon.angleTo(moon) < Math.PI / 8)
      }
      if (source.y > 0 && source.y < 0.28) {
        if (source.x > 0) sawDawn = true
        else sawDusk = true
      }
      if (i === 5) {
        const arc = source.clone(),
          disc = moon.clone(),
          theta = sky.turns.value
        const fixed = clock?.instanceMatrix.array.slice()
        if (clock) assert.notDeepEqual(fixed, hands)
        game.setTimeFlow(false)
        tick(10)
        assert.equal(sky.turns.value, theta)
        assert.ok(arc.equals(source) && disc.equals(moon))
        assert.equal(sky.time.value, t)
        if (clock) assert.deepEqual(clock.instanceMatrix.array, fixed)
        game.setTimeFlow(true)
      }
    }
    assert.ok(sawDawn && sawDusk, desc.id)
    assert.ok(sky.sun.value.distanceTo(start) < 1e-6)
    assert.ok(sky.moon.value.distanceTo(firstMoon) < 1e-6)
    assert.ok(Math.abs(sky.turns.value - firstTurn - 1) < 1e-6)
    if (clock) assert.equal(clock.instanceMatrix.array[5], initial)
    game.cycleWeather()
    const { night } = tick(5)
    assert.ok(night > 0.4 && night < 0.55)
    game.dispose()
    assert.equal(atmosphere.has(scene), false)
  }
})

test('按键提示在相近的水色上保持一致，亮云和暗栏杆可以分别换色', async () => {
  const { hintLevels } = await server.ssrLoadModule('/src/ui/keyContrast.ts')
  const water = hintLevels([166, 151, 171, 161])
  assert.ok(water.every((level) => level === water[0] && level > 155))
  const mixed = hintLevels([232, 213, 224, 63])
  assert.ok(mixed.slice(0, 3).every((level) => level > 155))
  assert.ok(mixed[3] < 127)
  assert.ok(hintLevels([82, 78, 85, 79]).every((level) => level < 127))
})

test('新材质的顶点坐标、法线和纹理数据完整，场景切换释放灯罩和图形', () => {
  for (const desc of scenes) {
    const scene = new Scene()
    const inst = desc.create(scene)
    inst.update(0.016, 12.4, new Vector3(0, 4, 0))
    if (desc.id === 'station' || desc.id === 'courtyard') {
      const ridge = scene.getObjectByName('distant-ridges').geometry
      assert.ok(ridge.attributes.position.array.every(Number.isFinite))
      assert.ok(ridge.attributes.normal.array.every(Number.isFinite))
      // Stitch the last column of the first ring to the first column.
      const columns = ridge.index.getX(2)
      assert.equal(ridge.index.getX(6 * (columns - 1) + 1), 0)
    }
    if (desc.id === 'station') {
      const gallery = scene.getObjectByName('snow-galleries')
      gallery.updateMatrixWorld()
      for (const side of [-1, 1]) {
        for (let z = 78; z <= 94; z++) {
          for (const x of [3.1, 4.6, 6.1]) assert.equal(inst.terrain.ground(x, z * side), 2)
        }
        // Sweep the full visible journey, not just the first few metres past the entrance.
        const range = scene.getObjectByName('distant-ridges')
        const land = scene.getObjectByName('station-terrain')
        for (const [x, y] of [[3.1, 2.4], [6.1, 2.4], [4.6, 4], [3.1, 6.34], [4.6, 6.36], [6.1, 6.34]]) {
          const ray = new Raycaster(new Vector3(x, y, 78 * side), new Vector3(0, 0, side), 0, 72)
          assert.equal(ray.intersectObjects([gallery, range, land]).length, 0, `tunnel clearance at ${x},${y} side ${side}`)
        }
      }
    }
    if (desc.id === 'island') {
      const sea = scene.getObjectByName('coastal-waves')
      assert.ok(sea.geometry.attributes.position.count > 10000)
      // The boat passes through open water between the two feet of the arch.
      const { data, width, height } = sea.material.uniforms.waves.value.image
      const row = Math.floor(height * (0.5 + 11 / 384)) * width
      const index = (x) => row + Math.floor(width * (0.5 + x / 384))
      assert.ok(data[index(-60)] > 0)
      assert.ok(data.subarray(index(-68), index(-60)).includes(0))
      assert.ok(data.subarray(index(-60), index(-52)).includes(0))
      const boats = scene.getObjectsByProperty('name', 'anchored-sailboat')
      const anchors = sea.material.uniforms.moorings.value
      assert.ok(boats.length > 0)
      assert.equal(sea.material.defines.MOORING_COUNT, boats.length)
      assert.equal(anchors.length, boats.length)
      for (const [i, boat] of boats.entries()) {
        const { x, y, z, w } = anchors[i]
        assert.equal(x, boat.position.x)
        assert.equal(y, boat.position.z)
        assert.ok(Math.abs(Math.hypot(z, w) * boat.scale.x - 1) < 1e-6)
        assert.ok(Math.abs(Math.atan2(-w, z) - boat.rotation.y) < 1e-6)
      }
    }
    if (desc.id === 'highland') {
      const sea = scene.getObjectByName('cloud-sea').material.uniforms
      const land = scene.getObjectByName('highland-terrain')
      const ranges = scene.getObjectByName('alpine-ridges').children
      assert.equal(sea.bankClock, scene.getObjectByName('sky-dome').material.uniforms.time)
      assert.equal(sea.bankClock.value, 12.4)
      assert.ok(sea.bankMap.value.generateMipmaps)
      assert.ok(ranges.length >= 2)
      for (const [i, ridge] of ranges.entries()) {
        assert.equal(ridge.material.uniforms.bankMap, sea.bankMap)
        assert.equal(ridge.material.uniforms.bankClock, sea.bankClock)
        assert.ok(ridge.geometry.attributes.normal.array.every(Number.isFinite))
        assert.ok(ridge.renderOrder < (ranges[i + 1] ?? land).renderOrder)
      }
      const [meadow, rim] = land.geometry.groups
      assert.equal(meadow.start + meadow.count, rim.start)
      assert.equal(rim.start + rim.count, land.geometry.index.count)
      assert.equal(land.material[meadow.materialIndex].transparent, false)
      assert.equal(land.material[rim.materialIndex].transparent, true)
    }
    const terrain = scene.getObjectByName(desc.id + '-terrain').geometry.attributes
    assert.equal(terrain.soil.count, terrain.position.count)
    assert.ok(terrain.soil.array.every((f) => f >= 0 && f <= 1))
    const verge = scene.getObjectByName('verge-plants')
    assert.ok(verge.count > 0 && verge.instanceMatrix.array.every(Number.isFinite))
    assert.equal(!!scene.getObjectByName('meadow-air'), desc.id !== 'station')
    const geometries = new Set()
    scene.traverse((obj) => {
      const g = obj.geometry
      if (!g || geometries.has(g)) return
      geometries.add(g)
      const { position, normal, pieceKind, pieceSpace } = g.attributes
      if (!pieceKind) return
      assert.equal(pieceKind.count, position.count)
      for (const attr of [position, normal, pieceSpace]) {
        assert.equal(attr.count, position.count)
        assert.ok(attr.array.every(Number.isFinite), 'invalid vertices in ' + desc.name)
      }
    })
    const contacts = scene.getObjectByName('contact-shadows')
    assert.ok(contacts, desc.id)
    assert.equal(contacts.geometry.attributes.color.itemSize, 4)
    assert.ok(scene.getObjectByName('grove-shadows').geometry.index.count > 0)
    assert.ok(scene.children.some((mesh) => mesh.isInstancedMesh && mesh.name.startsWith('near-')))
    const shape = contacts.geometry.attributes.shadowStyle
    assert.ok(Array.from({ length: shape.count }, (_, i) => shape.getX(i)).some((s) => s > 0 && s < 0.2))
    assert.ok(contacts.geometry.attributes.position.array.every(Number.isFinite))
    if (desc.id === 'courtyard') assert.ok(scene.getObjectByName('chime-paper'))
    let released = false
    const glass = scene.getObjectByName('chime-glass')
    if (desc.id === 'courtyard')
      glass.material.addEventListener('dispose', () => {
        released = true
      })
    inst.dispose()
    if (desc.id === 'courtyard') assert.ok(released)
  }
})

test('两支望远镜都能跟随实际飞行的对象，换景后能自由转头和起身', () => {
  for (const id of ['island', 'highland']) {
    const scene = new Scene()
    const world = scenes.find((s) => s.id === id).create(scene)
    const camera = new PerspectiveCamera(4, 1.6, 0.045, 630)
    const walker = new Walker(camera, world.terrain, () => {})
    const origin = camera.position.clone()
    const action =
      id === 'island'
        ? interactAt(world, 3.1, -32.66, [4, 25.94, -34])
        : interactAt(world, 1.2, -27.4, [1.8, 33.64, -29.1])
    assert.equal(action.kind, 'telescope')
    walker.pose(action.kind, action.eye, action.yaw, action.pitch)
    const views = world.scopeViews
    assert.ok(views.length >= 4)
    const points = views.map((v) => v.point.clone())
    const birds = scene.getObjectByName(id === 'island' ? 'sea-gulls' : 'ridge-kites')
    const stroke = birds.geometry.getAttribute('stroke')
    assert.equal(stroke.count, birds.count)
    const firstStroke = stroke.array.slice()
    const arm = scene.getObjectByName('balloon-wave')
    if (id === 'highland') assert.equal(scene.getObjectsByProperty('name', 'balloon-face').length, 4)
    const oldAngle = arm?.rotation.z
    for (const time of [0, 4.1, 38.5, 104]) {
      walker.update(0.017, time)
      world.update(0.017, time, camera.position)
      for (const view of views) {
        assert.ok(view.span > 0)
        walker.track(view.point)
        const dir = view.point.clone().sub(camera.position).normalize()
        assert.ok(camera.getWorldDirection(new Vector3()).dot(dir) > 0.999999)
        assert.ok(camera.position.distanceTo(action.eye) < 0.001)
      }
    }
    assert.ok(views.filter((view, j) => view.point.distanceTo(points[j]) > 0.01).length >= 2)
    assert.notDeepEqual(stroke.array, firstStroke)
    if (arm) assert.notEqual(arm.rotation.z, oldAngle)
    const prev = walker.yaw
    walker.look(85, 3)
    walker.update(0.025, 105)
    assert.notEqual(walker.yaw, prev)
    walker.stand()
    assert.ok(camera.position.distanceTo(origin) < 0.02)
    world.dispose()
    assert.equal(scene.children.length, 0)
  }
})

test('热气球：四位旅人的发际线连续，转头时袖口始终跟着握镜的手', async () => {
  const { balloonFlight } = await server.ssrLoadModule('/src/scenes/highland/balloons.ts')
  const scene = new Scene()
  const flight = balloonFlight(scene)
  scene.updateMatrixWorld(true)
  const heads = scene.getObjectsByProperty('name', 'balloon-face')
  assert.equal(heads.length, 4)
  for (const face of heads) {
    const hair = face.getObjectByName('balloon-hair')
    assert.equal(hair.parent, face)
    const { index, attributes } = hair.geometry
    // Traverse the shared edges. A detached fringe can still be one Mesh.
    const links = Array.from({ length: attributes.position.count }, () => [])
    const indices = index.array
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2]
      links[a].push(b)
      links[b].push(c)
      links[c].push(a)
    }
    const connected = new Set([0])
    for (const k of connected) for (const adjacent of links[k]) connected.add(adjacent)
    assert.equal(connected.size, links.length)
    // A horizontal ring just under either hat should hit hair before skin.
    const ray = new Raycaster()
    for (let i = 0; i < 90; i++) {
      const a = (2 * Math.PI * i) / 90
      const p = new Vector3(Math.sin(a), 0, Math.cos(a))
      const origin = face.localToWorld(new Vector3(0.32 * p.x, 0.084, 0.32 * p.z))
      const target = face.localToWorld(new Vector3(0, 0.084, 0))
      ray.set(origin, target.sub(origin).normalize())
      const first = ray.intersectObject(hair)[0]
      const skin = ray.intersectObject(face.getObjectByName('balloon-skin'))[0]
      assert.ok(first && skin && first.distance < skin.distance, 'no sky or bare scalp visible under the brim')
    }
  }
  for (const { closeup, point } of [flight.near, flight.far]) {
    assert.ok(closeup.point.y > point.y)
    assert.ok(closeup.point.distanceTo(point) < closeup.span * 0.5)
  }
  const sleeves = scene.getObjectsByProperty('name', 'balloon-sleeve')
  assert.equal(sleeves.length, 4)
  for (let time = 0; time < 15; time += 0.25) {
    flight.update(time, 0)
    for (const sleeve of sleeves) {
      const head = sleeve.parent.getObjectByName('balloon-face')
      const cuff = head.worldToLocal(sleeve.localToWorld(new Vector3(0, 1, 0)))
      assert.ok(cuff.distanceTo(new Vector3(0.152 * Math.sign(sleeve.position.x), -0.067, 0.184)) < 0.001)
    }
  }
})

test('海鸥和山鹰：五分钟内盘旋时留足翼展，望远镜跟随领飞者', async () => {
  const { flights } = await server.ssrLoadModule('/src/core/birds.ts')
  for (const sea of [false, true]) {
    const scene = new Scene()
    const flock = flights(scene, sea)
    const birds = scene.getObjectByName(sea ? 'sea-gulls' : 'ridge-kites')
    const points = Array.from({ length: birds.count }, () => new Vector3())
    for (let t = 0; t < 300; t += 0.25) {
      flock.update(t)
      for (let i = 0; i < points.length; i++) {
        points[i].fromArray(birds.instanceMatrix.array, i * 16 + 12)
        for (let j = 0; j < i; j++) assert.ok(points[i].distanceTo(points[j]) > 2.6)
      }
      assert.ok(flock.lead.distanceTo(points[0]) < 0.0001)
    }
  }
})

// Walk out from a known stop, checking the ground between waypoints as well as
// the standing position. A view can be unobstructed but cut off by a steep bank.
function stroll(id, removed, check) {
  const scene = new Scene()
  const inst = scenes.find(s => s.id === id).create(scene)
  const { canWalk, floor } = inst.terrain
  const retained = new Set()
  const eye = new Vector3()
  let time = 0
  function walk(start, ...path) {
    let [a, b] = start
    for (const [x, z] of path) {
      const steps = Math.ceil(Math.hypot(x - a, z - b) / 0.1)
      let y = floor(a, b)
      for (let i = 0; i <= steps; i++) {
        const u = a + (x - a) * i / steps, v = b + (z - b) * i / steps
        const h = floor(u, v)
        assert.ok(canWalk(u, v) && Math.abs(y - h) <= 0.31, `${id} blocked at ${u}, ${v}`)
        y = h
      }
      a = x
      b = z
    }
    eye.set(a, floor(a, b) + eyeHeight.standing, b)
  }
  function advance(seconds) {
    const n = Math.ceil(seconds * 10)
    const events = []
    for (let i = 0; i < n; i++) {
      time += seconds / n
      const { event } = inst.update(seconds / n, time, eye)
      if (event) events.push(event)
    }
    return events
  }
  function object(name) {
    const mesh = scene.getObjectByName(name)
    assert.ok(mesh, name)
    mesh.traverse(child => {
      for (const resource of [child.geometry, child.isInstancedMesh && child]) {
        if (!resource || resource.userData.shared || retained.has(resource)) continue
        retained.add(resource)
        resource.addEventListener('dispose', () => retained.delete(resource))
      }
    })
    return mesh
  }
  const focus = point => inst.target(eye, new Vector3(...point).sub(eye).normalize())
  const at = ([x, z], h) => [x, floor(x, z) + h, z]
  try {
    for (const name of removed) assert.equal(scene.getObjectByName(name), undefined, name)
    check({ walk, advance, focus, at, object, canWalk, floor, terrain: inst.terrain })
  } finally {
    inst.dispose()
    assert.equal(scene.children.length, 0, 'micro-interaction resources leaked in ' + id)
    assert.equal(retained.size, 0, id + ' should release each geometry and instance buffer')
  }
}

test('沿途细微景物 · 南湾四封信、扇贝的开合与海蚀拱净空', async () => {
  const { bottlePoint } = await server.ssrLoadModule('/src/scenes/island/bottle.ts')
  const { shellPoint } = await server.ssrLoadModule('/src/scenes/island/shells.ts')
  stroll('island', ['island-perched-gulls'], ({ walk, advance, focus, object }) => {
    const arch = [object('sea-arch'), object('arch-shelves')]
    for (const x of [-61.6, -60, -58.4]) {
      const ray = new Raycaster(new Vector3(x, 1.8, 21), new Vector3(0, 0, -1), 0, 20)
      assert.equal(ray.intersectObjects(arch).length, 0)
    }
    const south = new Raycaster(new Vector3(12, 1.5, 69), new Vector3(0, 0, 1))
    const [coast] = south.intersectObjects([object('offshore-cliffs'), object('offshore-rocks')])
    assert.ok(coast.distance > 25, 'open water between the sand and the southern island')

    walk([2.4, 18], [4.6, 18.3], [10, 27.8], [7.2, 34.4])
    const bottle = object('island-drift-bottle').getObjectByName('drift-bottle-glass').parent
    const rest = bottle.position.y
    const letters = []
    for (let i = 0; i < 5; i++) {
      const note = focus(bottlePoint).use()
      assert.equal(note.stamp, 'bottle')
      assert.equal(note.kind, 'note')
      letters.push(note.text)
      advance(0.4)
      assert.ok(bottle.position.y > rest)
      advance(1.7)
      assert.equal(bottle.position.y, rest)
    }
    assert.equal(new Set(letters).size, 4)
    assert.equal(letters[0], letters[4])
    assert.match(letters[3], /白石头/)
    assert.equal(focus(shellPoint), null)
    walk([7.2, 34.4], [13.5, 47.9])
    const lid = object('scallop-lid')
    const closed = lid.rotation.x
    const pearl = focus(shellPoint).use()
    assert.match(pearl.text, /白石头/)
    assert.equal(pearl.stamp, 'shell')
    advance(1)
    assert.ok(lid.rotation.x < -Math.PI / 2)
    assert.match(focus(shellPoint).label, /合上/)
    assert.equal(focus(shellPoint).use().stamp, undefined)
    advance(1.2)
    assert.equal(lid.rotation.x, closed)
  })
})

test('沿途细微景物 · 从邮筒绕到倒木，拂雪后松果露出再慢慢盖回', async () => {
  const { logPoint } = await server.ssrLoadModule('/src/scenes/station/snowLog.ts')
  stroll('station', ['station-snow-hares'], ({ walk, advance, focus, object, canWalk }) => {
    walk([-17.7, 4.3], [-20, 1], [-22, -4], [-27.4, -9.53])
    assert.equal(canWalk(logPoint[0], logPoint[2]), false)
    const snow = object('log-powder'), flakes = object('brushed-snow')
    const brush = focus(logPoint).use()
    assert.equal(brush.sound.kind, 'snow')
    assert.equal(brush.stamp, 'cones')
    advance(0.31)
    assert.ok(flakes.count > 0 && snow.scale.y < 1)
    advance(1)
    assert.equal(snow.visible, false)
    assert.equal(flakes.count, 0)
    assert.equal(focus(logPoint), null)
    advance(8)
    assert.ok(snow.visible && snow.scale.y > 0 && snow.scale.y < 1)
    advance(5)
    assert.equal(snow.scale.y, 1)
    assert.match(focus(logPoint).label, /拂去/)
  })
})

test('沿途细微景物 · 石洼中的枫叶避开指尖，东西两处落叶堆扬起后落回坡面', async () => {
  const { puddlePoint } = await server.ssrLoadModule('/src/scenes/courtyard/puddle.ts')
  const { leafHollows } = await server.ssrLoadModule('/src/scenes/courtyard/hollows.ts')
  stroll('courtyard', ['courtyard-ginger-cat', 'courtyard-sparrows'], ({ walk, advance, focus, at, object, canWalk, floor }) => {
    walk([-10.6, -32.4], [-4.9, -24.8])
    assert.equal(canWalk(puddlePoint[0], puddlePoint[2]), false)
    const leaf = object('courtyard-rain-basin').getObjectByName('rain-basin-leaf')
    advance(0.1)
    const x = leaf.position.x
    const tap = focus(puddlePoint).use()
    assert.equal(tap.stamp, 'maple')
    assert.equal(tap.kind, 'toast')
    assert.equal(tap.sound.kind, 'water')
    advance(0.51)
    assert.ok(leaf.position.x > x + 0.04 && leaf.position.y > puddlePoint[1])
    assert.ok(focus(puddlePoint))
    for (const [i, pos] of leafHollows.entries()) {
      if (!i) walk([22.9, -1.2], [27.6, -1], [34, -8.35])
      else walk([-15.7, -13.7], [-27, -12], [-27, 2], [-27.5, 11], [-26, 15.68])
      const point = at(pos, 0.12)
      const leaves = object('leaf-hollow-' + i)
      const height = () => {
        let max = 0
        for (let n = 0; n < leaves.count; n++) {
          const k = 16*n, a = leaves.instanceMatrix.array
          max = Math.max(max, a[k+13] - floor(a[k+12], a[k+14]))
        }
        return max
      }
      assert.ok(height() < 0.14)
      const toss = focus(point).use()
      assert.match(toss.text, /蘑菇/)
      assert.equal(toss.stamp, 'mushrooms')
      advance(1)
      assert.ok(height() > 0.8)
      assert.equal(focus(point), null)
      advance(2.5)
      assert.ok(height() < 0.14 && focus(point))
    }
  })
})

test('沿途细微景物 · 两丛蒲公英分批飘散且独立恢复，西坡芒草可拨动', async () => {
  const { dandelionSpots } = await server.ssrLoadModule('/src/scenes/highland/dandelions.ts')
  const { plumeBanks } = await server.ssrLoadModule('/src/scenes/highland/silverGrass.ts')
  stroll('highland', ['highland-sheep-flock'], ({ walk, advance, focus, at, object }) => {
    object('highland-dandelions')
    const flowers = dandelionSpots.map(pos => at(pos, 0.36))
    for (const [i, spot] of flowers.entries()) {
      if (!i) walk([0, 15.8], [-4.4, 16.4])
      else walk([0, -17.5], [5.6, -13.9])
      const seeds = object('dandelion-seeds-' + i)
      assert.equal(seeds.count, 0)
      const blow = focus(spot).use()
      assert.equal(blow.stamp, 'seeds')
      assert.equal(blow.kind, 'toast')
      assert.equal(blow.sound.kind, 'rustle')
      advance(0.1)
      assert.ok(seeds.count > 0 && seeds.count < 36)
      advance(0.5)
      assert.equal(seeds.count, 36)
      assert.equal(focus(spot), null)
    }
    advance(7.5)
    assert.equal(object('dandelion-seeds-1').count, 0)
    assert.equal(focus(flowers[1]), null)
    walk([0, 15.8], [-4.4, 16.4])
    assert.ok(focus(flowers[0]))
    walk([-9.3, -6.5], [-19, 2], [-30.5, 4.5], [-33.4, 3])
    for (const i of plumeBanks.keys()) assert.ok(object('silver-grass-' + i).count > 0)
    const grass = at(plumeBanks[0], 0.85)
    const bend = focus(grass).use()
    assert.equal(bend.sound.kind, 'rustle')
    assert.equal(bend.stamp, 'plume')
    assert.equal(focus(grass), null)
    advance(2)
    assert.match(focus(grass).label, /芒草/)
    walk([0, -17.5], [5.6, -13.9])
    assert.ok(focus(flowers[1]))
  })
})

test('消磨时光 · 南湾扁石可从扇贝走到，蓄力跳得更远，退出取消未扔的石片', async () => {
  const { skippingPoint } = await server.ssrLoadModule('/src/scenes/island/skipping.ts')
  stroll('island', [], ({ walk, advance, focus, object, terrain }) => {
    walk([13.5, 47.9], [13, 52], [9, 58], [9, 62], [10.5, 66], [12, 70], [12, 72.8])
    const action = focus(skippingPoint.toArray()).use()
    const { eye, rest, yaw, pitch } = action
    const camera = new PerspectiveCamera()
    const player = new Walker(camera, terrain, () => {})
    assert.ok(player.visit({ x: 12, z: 72.8, lookAt: skippingPoint.toArray() }))
    const origin = camera.position.clone()
    player.pose('sit', eye, yaw, pitch, rest)
    player.look(30, 10)
    player.update(.1, 1)
    assert.deepEqual(camera.position, eye)
    assert.equal(player.yaw, yaw)
    assert.equal(action.stamp, undefined)
    const play = player.pastime
    const flight = object('skipping-flight')
    const rings = object('skipping-ripples')
    const ray = new Ray(eye, new Vector3(0, -.3, 1).normalize())
    const cast = holding => {
      play.gesture('start', ray)
      advance(holding)
      assert.equal(play.gesture('end', ray).stamp, 'skip')
      const events = advance(1.2)
      assert.ok(rings.count > 0)
      const first = rings.instanceMatrix.array[14]
      const taps = [...events, ...advance(3.2)].filter(e => e.kind === 'skip')
      assert.deepEqual(taps.map(e => e.note), taps.map((_, i) => i))
      assert.equal(flight.visible, false)
      return { first, taps: taps.length }
    }
    const small = cast(.08), big = cast(1.25)
    assert.ok(small.taps >= 2 && small.taps < big.taps)
    assert.ok(small.first > 77 && big.first > small.first)
    play.gesture('start', ray)
    player.stand()
    assert.deepEqual(camera.position, origin)
    assert.equal(play.gesture('end', ray), undefined)
    assert.equal(advance(2).some(e => e.kind === 'skip'), false)
  })
})

test('消磨时光 · 站台雾窗只在室内可画，快速划线连续，哈气与自然凝结均可复原', async () => {
  const { windowPoint } = await server.ssrLoadModule('/src/scenes/station/mist.ts')
  stroll('station', [], ({ walk, advance, focus, object }) => {
    walk([-.8, -5.35], [-1.4, -5.35])
    assert.doesNotMatch(focus(windowPoint.toArray())?.label ?? '', /雾窗/)
    walk([-4, -3.5], [-4.1, -4.8])
    const { eye, rest } = focus(windowPoint.toArray()).use()
    const stroke = rest.pastime
    const glass = object('platform-condensation')
    const { data, width, height } = glass.material.uniforms.wiped.value.image
    const ray = dz => new Ray(eye, new Vector3(1.03, 0, dz).normalize())
    assert.equal(stroke.gesture('start', ray(2)), undefined)
    stroke.cancel()
    assert.ok(!data.some(Boolean))
    assert.equal(stroke.gesture('start', ray(-.51)).stamp, 'mist')
    stroke.gesture('end', ray(.51))
    const center = (height / 2) * width + width / 2
    assert.ok(data.slice(center - 145, center + 145).every(a => a === 255))
    advance(5)
    assert.ok(data[center] > 0 && data[center] < 255)
    advance(14)
    assert.ok(!data.some(Boolean))
    stroke.gesture('start', ray(0))
    stroke.gesture('end', ray(0))
    assert.equal(rest.extra.use().sound.kind, 'mist')
    advance(.8)
    assert.ok(!data.some(Boolean))
  })
})

test('消磨时光 · 山门扫帚沿整条拖动路径推叶，踢散后落回石路并归还扫帚', async () => {
  const { broomPoint } = await server.ssrLoadModule('/src/scenes/courtyard/sweep.ts')
  stroll('courtyard', [], ({ walk, advance, focus, object }) => {
    walk([0, 25.4], [0, 21.5], [-1.1, 20.6])
    const broom = object('bamboo-broom'), rack = broom.position.clone()
    const { rest, eye } = focus(broomPoint.toArray()).use()
    const leaves = object('swept-maples').instanceMatrix.array
    const before = leaves.slice()
    const ray = x => new Ray(eye, new Vector3(x, -1.68, -1.35).normalize())
    const play = rest.pastime
    // Missing the path above the horizon must not sweep from the previous stroke.
    play.gesture('start', new Ray(eye, new Vector3(0, 0, -1)))
    assert.equal(play.gesture('move', ray(1.26)), undefined)
    play.gesture('end', ray(-1.26))
    advance(.1)
    assert.deepEqual(leaves, before)
    assert.equal(play.gesture('start', ray(-1.26)), undefined)
    assert.equal(play.gesture('move', ray(1.26)).stamp, 'sweep')
    play.gesture('end', ray(1.26))
    advance(.2)
    const swept = leaves.slice()
    assert.ok(swept.filter((v, i) => i % 16 === 12 && v > before[i] + .3).length > 10)
    assert.equal(rest.extra.use().sound.kind, 'rustle')
    advance(.5)
    assert.ok(leaves.some((v, i) => i % 16 === 13 && v > swept[i] + .45))
    advance(2)
    assert.ok(leaves.every(Number.isFinite))
    const settled = leaves.slice()
    advance(1)
    assert.deepEqual(leaves, settled)
    rest.leave()
    assert.deepEqual(broom.position, rack)
  })
})

test('消磨时光 · 泡泡随按压变大，可点破，取消不放飞，飘远后自动回收', async () => {
  const { bottlePoint } = await server.ssrLoadModule('/src/scenes/highland/bubbles.ts')
  stroll('highland', [], ({ walk, advance, focus, object }) => {
    walk([0, -27.5], [-.82, -28.5])
    const bubbles = object('soap-bubbles').children
    const wand = object('bubble-wand'), rack = wand.position.clone()
    const { rest, eye } = focus(bottlePoint.toArray()).use()
    const ray = new Ray(eye, new Vector3(0, 0, -1))
    const play = rest.pastime
    play.gesture('start', ray)
    advance(.1)
    const small = bubbles[0].scale.x
    advance(1.2)
    assert.ok(bubbles[0].scale.x > small * 2)
    assert.equal(play.gesture('end', ray).stamp, 'bubbles')
    const start = bubbles[0].position.clone()
    advance(1)
    assert.ok(bubbles[0].position.z < start.z && bubbles[0].position.y > start.y)
    const hit = new Ray(eye, bubbles[0].position.clone().sub(eye).normalize())
    assert.equal(play.gesture('start', hit).sound.kind, 'pop')
    assert.equal(play.gesture('end', hit), undefined)
    advance(.1)
    assert.ok(object('bubble-drops').visible)
    assert.ok(bubbles.every(b => !b.visible))
    play.gesture('start', ray)
    play.cancel()
    assert.equal(play.gesture('end', ray), undefined)
    assert.ok(bubbles.every(b => !b.visible))
    play.gesture('start', ray)
    play.gesture('end', ray)
    rest.leave()
    assert.deepEqual(wand.position, rack)
    advance(15)
    assert.ok(bubbles.every(b => !b.visible))
  })
})

function checkTable(id, frame, { eye, rest }, { advance, canWalk, object }) {
  assert.ok(canWalk(eye.x, eye.z), id + ' table viewpoint')
  const { pastime: play, extra } = rest
  const gesture = (phase, x, h, z) => {
    const target = frame.localToWorld(new Vector3(x, h, z))
    return play.gesture(phase, new Ray(eye, target.sub(eye).normalize()))
  }
  if (id === 'island') {
    const boat = object('pond-sailer')
    const water = object('tub-water').position.y
    const before = boat.position.x
    assert.equal(gesture('start', .53, water, .1).sound.kind, 'water')
    advance(.5)
    gesture('end', .53, water, .1)
    assert.ok(boat.position.x > before + .25)
    for (let i = 0; i < 20; i++) {
      advance(.1)
      assert.ok(Math.hypot(boat.position.x, boat.position.z) < .57, 'boat stays in the tub')
    }
    assert.match(extra.use().text, /海蓝/)
  } else if (id === 'station') {
    const village = object('winter-village')
    const train = object('globe-train')
    const flakes = object('globe-snow')
    const glass = object('chalet-windows'), timber = object('chalet-timber')
    function checkPanes() {
      // Each pane should have a wooden frame directly behind it even while
      // the globe is shaking and the village has been turned around.
      frame.updateWorldMatrix(true, true)
      const vertices = glass.geometry.attributes.position
      for (const side of [-1, 1]) {
        const inward = new Vector3(0, 0, -side).transformDirection(glass.matrixWorld)
        const ray = new Raycaster(new Vector3(), inward, 0, .006)
        let checked = 0
        for (let i = 0; i < vertices.count; i++) {
          if (side * vertices.getZ(i) < .088) continue
          const corner = ray.ray.origin.fromBufferAttribute(vertices, i)
          assert.ok(Math.abs(Math.abs(corner.x) - .062) < .03 && Math.abs(corner.y - .086) < .034)
          glass.localToWorld(corner)
          assert.ok(ray.intersectObject(timber).length > 0, 'glass must meet the frame')
          checked++
        }
        assert.ok(checked > 0)
      }
    }
    checkPanes()
    const t = train.rotation.y
    assert.equal(gesture('start', -.25, 1.19, 0).sound.kind, 'snow')
    gesture('move', 0, 1.19, 0)
    gesture('end', .25, 1.19, 0)
    advance(.2)
    assert.ok(flakes.visible && train.rotation.y !== t && village.rotation.y > 1)
    checkPanes()
    extra.use()
    advance(1)
    assert.ok(glass.material.emissiveIntensity < .01)
    extra.use()
    advance(7)
    assert.ok(glass.material.emissiveIntensity > 1 && !flakes.visible)
    checkPanes()
  } else if (id === 'courtyard') {
    const sand = object('raked-sand')
    const heights = sand.material.map.image.data
    const rake = object('garden-rake'), rack = rake.position.clone()
    const stroke = (phase, x, z) => gesture(phase, x, sand.position.y, z)
    const start = heights.slice()
    stroke('start', -.54, .23)
    stroke('move', -.12, .23)
    stroke('end', .15, .23)
    assert.ok(heights.some((v, i) => v !== start[i]))
    stroke('start', -.365, -.096)
    assert.ok(rake.position.y > sand.position.y + .2, 'rake clears the rock')
    const beforeRock = heights.slice()
    stroke('move', -.355, -.089)
    assert.deepEqual(heights, beforeRock, 'lifted teeth should leave the sand untouched')
    stroke('move', 1, .7)
    assert.ok(rake.position.x + Math.abs(Math.cos(rake.rotation.y)) * .102 < .72)
    assert.ok(rake.position.z + Math.abs(Math.sin(rake.rotation.y)) * .102 < .495)
    play.cancel()
    extra.use()
    advance(1)
    assert.ok(heights.every(v => v === 128))
    assert.deepEqual(rake.position, rack)
  } else {
    const flight = object('paper-flight').children
    const stack = object('paper-stack').children
    gesture('start', .1, 1.69, 0)
    advance(.7)
    play.cancel()
    assert.equal(gesture('end', .1, 1.69, 0), undefined)
    assert.ok(flight.every(p => !p.visible))
    extra.use()
    assert.ok(stack[1].visible && !stack[0].visible)
    gesture('start', .1, 1.69, 0)
    advance(.9)
    assert.equal(gesture('end', .1, 1.69, 0).sound.kind, 'rustle')
    advance(.5)
    assert.ok(flight[0].visible && flight[0].position.z < -2)
    assert.equal(flight[0].geometry, stack[1].geometry)
    advance(11)
    assert.ok(flight.every(p => !p.visible))
  }
  play.cancel()
  rest.leave?.()
}

test('远郊 · 十六条小路沿途可走，歇脚、叠石、风物和四处手作可重复', async () => {
  const { routes } = await server.ssrLoadModule('/src/scenes/edges/routes.ts')
  for (const { id } of scenes) {
    stroll(id, [], ({ walk, focus, object, advance, canWalk }) => {
      const wild = object('meadow-lights')
      assert.ok(wild.geometry.attributes.position.count >= 8 * 14)
      for (const [kind, route] of Object.entries(routes[id])) {
        const frame = object('edge-' + kind)
        object('trail-' + kind)
        const positions = []
        const end = route.length - 2.22
        for (let d = 0; d <= end; d += .22) {
          const { x, z } = route.at(d)
          assert.ok(canWalk(x, z), id + '/' + kind + ' blocked at ' + [x, z])
          positions.push([x, z])
        }
        const { x, z } = route.at(end)
        walk(...positions, [x, z])
        const { position } = frame
        const height = kind === 'wind' ? 1.65 : kind === 'shelter' ? 1 : .64
        const at = () => focus([position.x, position.y + height, position.z])
        assert.ok(at(), id + '/' + kind)
        const action = at().use()
        if (kind === 'craft') {
          checkTable(id, frame, action, { advance, canWalk, object })
          const again = at().use()
          assert.equal(again.rest.pastime.hint, action.rest.pastime.hint)
          again.rest.pastime.cancel()
          again.rest.leave?.()
        } else if (kind === 'shelter') {
          assert.equal(action.kind, 'sit')
          const { read } = action.rest.reading
          const first = read()
          assert.notEqual(first, read())
          assert.equal(first, read())
        } else if (kind === 'wind') {
          assert.equal(action.kind, 'toast')
          advance(.2)
          if (id === 'highland') assert.ok(object('windsock-rope').scale.y > 1.06)
          advance(.65)
          if (id === 'highland') assert.equal(object('windsock-rope').scale.y, 1)
          assert.ok(at().use().sound)
        } else {
          const pile = frame.children.filter(c => c.isMesh).slice(-5)
          const homes = pile.map(c => c.position.clone())
          for (let n = 0; n < 4; n++) at().use()
          advance(1)
          assert.match(at().label, /拆开/)
          for (let j = 1; j < pile.length; j++) assert.ok(pile[j].position.y > pile[j-1].position.y)
          if (id === 'station') assert.ok(pile.at(-1).material.emissiveIntensity > .4)
          at().use()
          advance(1.3)
          if (id === 'station') assert.ok(pile.every(piece => piece.material.emissiveIntensity < .001))
          pile.forEach((c, i) => assert.deepEqual(c.position, homes[i]))
        }
        walk(...positions.reverse())
      }
    })
  }
})
