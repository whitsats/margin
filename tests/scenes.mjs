import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Scene, PerspectiveCamera, Vector3 } from 'three'

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())

const { Walker } = await server.ssrLoadModule('/src/player/index.ts')
const { createStationScene, pathX: stationPathX, floor: stationFloor, stovePos, radioPos, notebookPos, doorHinge } =
  await server.ssrLoadModule('/src/scenes/station/index.ts')
const {
  createCourtyardScene,
  pathX: courtPathX,
  floor: courtFloor,
  lanternSwitchPos,
  windChimePos,
  teaTablePos,
} = await server.ssrLoadModule('/src/scenes/courtyard/index.ts')
const {
  createHighlandScene,
  pathX: highPathX,
  floor: highFloor,
  bellPos,
  highlandScopePos,
  cabinDoorHinge,
  logbookPos,
  beaconSwitchPos,
} = await server.ssrLoadModule('/src/scenes/highland/index.ts')
const { scenes } = await server.ssrLoadModule('/src/scenes/index.ts')

function interactAt(instance, x, z, targetPoint) {
  assert.ok(instance.terrain.canWalk(x, z), `Blocked viewpoint [${x}, ${z}]`)
  const eye = new Vector3(x, instance.terrain.floor(x, z) + 1.62, z)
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
    assert.ok(Math.abs(p.y - 1.62 - stationFloor(p.x, p.z)) < 0.03)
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

test('雪夜小站：候车室开关门、炭火炉、留言本、电台与长椅互动及天色切换', () => {
  const scene = new Scene()
  const station = createStationScene(scene)

  // Bench on platform.
  const sit = interactAt(station, 0.4, 2.6, [-1.35, 3.57, 2.6])
  assert.equal(sit.kind, 'sit')

  // Door closed blocks entry at x = -2.4, z = -3.5.
  assert.equal(station.terrain.canWalk(-2.4, -3.5), false)
  interactAt(station, -0.8, -3.5, [doorHinge[0], doorHinge[1] + 1.15, doorHinge[2] + 0.7])
  station.update(1.2, 1.2, new Vector3(-0.8, 4.47, -3.5))
  for (let x = -1.2; x >= -4.2; x -= 0.1) {
    assert.ok(station.terrain.canWalk(x, -3.5), `Doorway blocked at x=${x}`)
  }

  // Stove toggle.
  assert.equal(station.stoveLit(), true)
  interactAt(station, -4.1, -4.6, [stovePos[0] + 0.15, stovePos[1] + 0.65, stovePos[2]])
  assert.equal(station.stoveLit(), false)
  interactAt(station, -4.1, -4.6, [stovePos[0] + 0.15, stovePos[1] + 0.65, stovePos[2]])
  assert.equal(station.stoveLit(), true)

  // 4 rotating guestbook notes.
  const readNote = () =>
    interactAt(station, -4.9, -2.0, [notebookPos[0], notebookPos[1] + 0.9, notebookPos[2]]).text
  const notes = Array.from({ length: 4 }, readNote)
  assert.equal(new Set(notes).size, 4)
  assert.equal(readNote(), notes[0])

  // Radio channel cycle.
  for (const ch of [1, 2, 3, 0]) {
    interactAt(station, -4.3, -2.2, [radioPos[0], radioPos[1] + 0.96, radioPos[2]])
    assert.equal(station.radioChannel(), ch)
  }

  // Close door from inside & verify collision returns.
  interactAt(station, -4.0, -3.5, [doorHinge[0] - 0.7, doorHinge[1] + 1.15, doorHinge[2]])
  station.update(1.2, 2.4, new Vector3(-4.0, 4.47, -3.5))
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
    assert.ok(Math.abs(p.y - 1.62 - courtFloor(p.x, p.z)) < 0.035)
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
  interactAt(court, 0.6, 5.3, [lanternSwitchPos[0], court.terrain.ground(lanternSwitchPos[0], lanternSwitchPos[2]) + 1.5, lanternSwitchPos[2]])
  assert.equal(court.lanternsLit(), false)
  interactAt(court, 0.6, 5.3, [lanternSwitchPos[0], court.terrain.ground(lanternSwitchPos[0], lanternSwitchPos[2]) + 1.5, lanternSwitchPos[2]])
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
  assert.equal(interactAt(court, -1.6, -10.5, [-2.45, 4.78, -9.85]).kind, 'sit')
  assert.equal(court.cycleWeather(), '晚霞染枫')
  assert.equal(court.cycleWeather(), '静夜庭灯')
  assert.ok(court.update(6, 6, new Vector3(0, 6, 0)).night > 0.9)

  court.dispose()
  assert.equal(scene.children.length, 0)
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
    assert.ok(Math.abs(p.y - 1.62 - highFloor(p.x, p.z)) < 0.035)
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
  const scopeRes = interactAt(high, 1.2, -27.4, [highlandScopePos[0], highlandScopePos[1] + 1.44, highlandScopePos[2]])
  assert.equal(scopeRes.kind, 'telescope')

  // Weather observatory door, 4 rotating logs, beacon light toggle.
  assert.equal(high.terrain.canWalk(4.2, -3.5), false)
  interactAt(high, 2.7, -3.5, [cabinDoorHinge[0], cabinDoorHinge[1] + 1.15, cabinDoorHinge[2] + 0.69])
  high.update(1.2, 1.2, new Vector3(2.7, 30.68, -3.5))
  for (let x = 2.8; x <= 6.2; x += 0.1) {
    assert.ok(high.terrain.canWalk(x, -3.5), `Observatory doorway blocked at x=${x}`)
  }

  const readLog = () =>
    interactAt(high, 6.4, -3.5, [logbookPos[0], logbookPos[1] + 0.86, logbookPos[2]]).text
  const logs = Array.from({ length: 4 }, readLog)
  assert.equal(new Set(logs).size, 4)
  assert.equal(readLog(), logs[0])

  assert.equal(high.beaconLit(), true)
  interactAt(high, 6.4, -4.6, [beaconSwitchPos[0], beaconSwitchPos[1] + 1.2, beaconSwitchPos[2]])
  assert.equal(high.beaconLit(), false)
  interactAt(high, 6.4, -4.6, [beaconSwitchPos[0], beaconSwitchPos[1] + 1.2, beaconSwitchPos[2]])
  assert.equal(high.beaconLit(), true)

  // Close door from inside & verify collision restores.
  interactAt(high, 5.8, -3.5, [cabinDoorHinge[0] + 0.69, cabinDoorHinge[1] + 1.15, cabinDoorHinge[2]])
  high.update(1.2, 2.4, new Vector3(5.8, 30.68, -3.5))
  assert.equal(high.terrain.canWalk(4.2, -3.5), false)

  // Weather transitions.
  assert.equal(high.cycleWeather(), '霞光金顶')
  assert.equal(high.cycleWeather(), '星夜云潮')
  assert.ok(high.update(6, 6, new Vector3(0, 34, 0)).night > 0.9)

  high.dispose()
  assert.equal(scene.children.length, 0)
})

test('多场景注册与循环加载卸载不残留对象', () => {
  assert.equal(scenes.length, 4)
  const scene = new Scene()
  for (const desc of scenes) {
    const inst = desc.create(scene)
    assert.ok(scene.children.length > 0)
    inst.update(0.05, 0.5, new Vector3(inst.terrain.spawn.x, inst.terrain.spawn.y + 1.62, inst.terrain.spawn.z))
    inst.dispose()
    assert.equal(scene.children.length, 0)
  }
})
