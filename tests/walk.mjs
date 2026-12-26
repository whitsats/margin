import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Scene, PerspectiveCamera, Vector3 } from 'three'

// Load the same TypeScript modules used in the browser, without a DOM or a GPU.
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())
const { createIslandScene, pathX, floor } = await server.ssrLoadModule('/src/scenes/island/index.ts')
const { Walker } = await server.ssrLoadModule('/src/player/index.ts')
const { eyeHeight } = await server.ssrLoadModule('/src/core/scene.ts')
const { ViewMotion } = await server.ssrLoadModule('/src/player/viewMotion.ts')
const { timestamp } = await server.ssrLoadModule('/src/camera/roll.ts')
const { fitViewport, scopeLens } = await server.ssrLoadModule('/src/camera/framing.ts')
const { bindStick } = await server.ssrLoadModule('/src/ui/stick.ts')

const scene = new Scene()
const island = createIslandScene(scene)
const items = island.items
const blocked = (x, z) => island.worldBlocked(x, z) || items.collides(x, z)

test('手机横屏收窄两侧视野，地址栏伸缩和旋转不会拉伸画面或改变望远镜倍率', () => {
  const lens = new PerspectiveCamera(67)
  for (const [width, height] of [[844, 390], [844, 294], [720, 360], [390, 844]]) {
    lens.fov = 67
    fitViewport(lens, width, height, true)
    const projection = lens.projectionMatrix.elements
    assert.ok(Math.abs(projection[0] * width - projection[5] * height) < 1e-9, 'square pixels')
    if (width > height) {
      const horizontal = (Math.atan(1 / projection[0]) * 360) / Math.PI
      assert.ok(horizontal > 89 && horizontal < 90)
    } else assert.equal(lens.zoom, 1)
    for (const angle of [1.15, 34, 52]) {
      lens.fov = scopeLens(angle, lens.zoom)
      assert.ok(Math.abs(lens.getEffectiveFOV() - angle) < 1e-9)
    }
  }
  fitViewport(lens, 2560, 1080, false)
  assert.equal(lens.zoom, 1)
})

function touchWalk() {
  const camera = new PerspectiveCamera()
  const walker = new Walker(camera, island.terrain, () => {})
  const nub = { offsetWidth: 48, style: {} }
  const pad = {
    querySelector: () => nub,
    getBoundingClientRect: () => ({ left: 30, top: 200, width: 106, height: 106 }),
    setPointerCapture() {},
    classList: { toggle() {}, remove() {} },
  }
  const reset = bindStick(pad, walker, () => true)
  function send(type, timeStamp, dx = 0, dy = 0, pointerId = 1) {
    pad['on' + type]({ timeStamp, clientX: 83 + dx, clientY: 253 + dy, button: 0, pointerId })
  }
  return { camera, walker, send, reset }
}

test('手机摇杆：拇指落在摇杆头上不漂移，轻推慢走，拖出外圈保持普通步速', () => {
  const { camera, walker, send } = touchWalk()
  send('pointerdown', 0, 8, -3)
  send('pointermove', 10, 10, -5)
  walker.update(0.2, 0.2)
  assert.equal(camera.position.z, 53)
  send('pointermove', 20, 8, -20)
  assert.ok(walker.moveY > 0 && walker.moveY < 1)
  for (const distance of [48, 49, 53, 100, 250]) {
    send('pointermove', 30 + distance, 8, -3 - distance)
    assert.ok(Math.abs(walker.moveY - 1) < 1e-6)
    assert.equal(walker.stickRunning, false)
    assert.equal(walker.keys.size, 0)
  }
  for (let i = 0; i < 30; i++) walker.update(1 / 60, i / 60)
  const start = camera.position.z
  for (let i = 30; i < 90; i++) walker.update(1 / 60, i / 60)
  assert.ok(Math.abs(start - camera.position.z - 2.05) < 0.001)
  send('pointermove', 1600, 100, -100)
  assert.ok(Math.abs(Math.hypot(walker.moveX, walker.moveY) - 1) < 1e-6)
  send('pointerup', 1650)
  assert.equal(Math.hypot(walker.moveX, walker.moveY), 0)
})

test('手机摇杆：只有双击后推住才轻跑，其他手指、松手和中断不会留下跑步状态', () => {
  const { camera, walker, send, reset } = touchWalk()
  send('pointerdown', 0)
  send('pointerup', 70)
  send('lostpointercapture', 71)
  send('pointerdown', 160)
  send('pointermove', 210, 0, -60)
  send('pointerdown', 220, 42, 0, 2)
  send('pointercancel', 230, 42, 0, 2)
  assert.equal(walker.stickRunning, true)
  assert.ok(Math.abs(walker.moveY - 1) < 1e-6)
  assert.equal(walker.keys.size, 0)
  for (let i = 0; i < 30; i++) walker.update(1 / 60, i / 60)
  const start = camera.position.z
  for (let i = 30; i < 60; i++) walker.update(1 / 60, i / 60)
  assert.ok(Math.abs((start - camera.position.z) * 2 - 3.9) < 0.001)
  send('pointerup', 1300)
  assert.equal(walker.stickRunning, false)
  send('pointerdown', 1350)
  send('pointermove', 1400, 0, -64)
  assert.equal(walker.stickRunning, false)
  send('pointerup', 1420)
  walker.keys.add('ShiftRight')
  for (const end of ['pointercancel', 'lostpointercapture', 'pause']) {
    send('pointerdown', 2000)
    send('pointerup', 2040)
    send('pointerdown', 2100)
    send('pointermove', 2150, 0, -80)
    assert.equal(walker.stickRunning, true)
    if (end === 'pause') reset()
    else send(end, 2200)
    send('pointermove', 2300, 0, -80)
    assert.equal(walker.stickRunning, false)
    assert.equal(walker.moveY, 0)
    assert.ok(walker.keys.has('ShiftRight'))
  }
})

test('海岬灯塔：完整路线可从栈道走到望远镜旁', () => {
  const camera = new PerspectiveCamera()
  const sounds = new Set()
  const walker = new Walker(camera, island.terrain, (s) => sounds.add(s))
  const p = camera.position
  walker.keys.add('KeyW')
  walker.keys.add('ShiftLeft')
  for (let i = 0; i < 2600 && p.z > -32.58; i++) {
    const dx = pathX(p.z - 0.4) - p.x
    walker.yaw = -Math.atan2(dx, 0.4)
    walker.update(1 / 60, i / 60)
    assert.ok(Math.abs(p.y - eyeHeight.standing - floor(p.x, p.z)) < 0.025)
  }
  assert.ok(p.z <= -32.58, 'Stopped at ' + p.toArray().join(', '))
  assert.ok(sounds.has('wood') && sounds.has('stone'))
  const scope = island.target(p, new Vector3(4, 25.94, -34).sub(p).normalize())
  const action = scope.use()
  assert.equal(action.kind, 'telescope')
  const saved = p.clone()
  walker.pose(action.kind, action.eye, action.yaw, action.pitch)
  walker.stand()
  assert.ok(saved.distanceTo(p) < 0.025)
})

test('海岬灯塔：木栈道护栏、跳跃、落地与返回起点', () => {
  const camera = new PerspectiveCamera()
  const walker = new Walker(camera, island.terrain, () => {})
  const spawn = camera.position.clone()
  assert.equal(spawn.y, 3.2 + 1.68)
  walker.keys.add('KeyD')
  walker.jump()
  walker.update(0.2, 0)
  assert.ok(camera.position.y > 5)
  for (let i = 0; i < 80; i++) walker.update(0.05, i / 20)
  assert.ok(camera.position.x <= -36.86)
  assert.ok(Math.abs(camera.position.y - spawn.y) < 0.025)
  walker.reset()
  assert.ok(camera.position.distanceTo(spawn) < 0.001)
})

function use(x, z, point) {
  assert.ok(!blocked(x, z), 'Blocked viewpoint ' + [x, z])
  const eye = new Vector3(x, floor(x, z) + eyeHeight.standing, z)
  const focus = island.target(eye, new Vector3(...point).sub(eye).normalize())
  assert.ok(focus, 'No target at ' + point)
  return focus.use()
}

test('海岬灯塔：营火、收音机、长椅均可互动', () => {
  for (const lit of [false, true]) {
    use(-15.1, 7.8, items.fire.toArray())
    assert.equal(items.lit, lit)
    items.update(0.05, 3, 1)
    for (const effect of ['campfire-flames', 'campfire-coals'])
      assert.equal(scene.getObjectByName(effect).visible, lit)
    assert.equal(scene.getObjectByName('campfire-wood').visible, true)
  }
  for (const channel of [1, 2, 3, 0]) {
    use(-11.2, 7.9, items.radio.toArray())
    assert.equal(items.channel, channel)
  }
  assert.equal(use(-15.7, 0.1, [-14, 12.2, 0]).kind, 'sit')
})

test('海岬灯塔：开门进屋，四张纸条依次轮换，关门后恢复碰撞', () => {
  assert.ok(blocked(-8, 3.4))
  use(-8, 5.5, [-8, 12.66, 3.4])
  items.update(1, 1, 0)
  for (let z = 5.5; z >= 1; z -= 0.05) assert.ok(!blocked(-8, z))
  const read = () => use(-8, 1, [-7.885, 12.355, -0.715]).text
  const notes = Array.from({ length: 4 }, read)
  assert.equal(new Set(notes).size, 4)
  assert.equal(read(), notes[0])
  use(-8, 1, [-8.72, 12.67, 2.68])
  items.update(1, 2, 0)
  assert.ok(blocked(-8, 3.4))
})

test('海岬灯塔：在书桌落座读纸条，躺到床上看窗外，两处起身都能回到原地', () => {
  const camera = new PerspectiveCamera()
  const walker = new Walker(camera, island.terrain, () => {})
  const rest = (x, z, lookAt) => {
    assert.ok(walker.visit({ x, z, lookAt }))
    const origin = camera.position.clone()
    const a = use(x, z, lookAt)
    assert.equal(a.kind, 'sit')
    walker.pose(a.kind, a.eye, a.yaw, a.pitch, a.rest)
    assert.ok(camera.position.y < origin.y)
    return origin
  }
  assert.ok(blocked(-7.94, -0.02))
  const desk = rest(-8.65, 1.21, [-7.94, 12.05, -0.02])
  assert.ok(Math.abs(camera.position.y - 12.355 - 0.5) < 0.03)
  const page = new Vector3(-7.885, 12.355, -0.715).sub(camera.position).normalize()
  assert.ok(camera.getWorldDirection(new Vector3()).dot(page) > 0.99)
  assert.equal(walker.reading.label, '读一读纸条')
  const first = walker.reading.read()
  assert.notEqual(walker.reading.read(), first)
  walker.stand()
  assert.equal(walker.reading, undefined)
  assert.ok(camera.position.distanceTo(desk) < 1e-5)

  const bedside = rest(-6.8, 1.7, [-5.64, 12.2, -0.08])
  assert.ok(Math.abs(camera.position.y - 12.6) < 0.02)
  assert.equal(walker.exitLabel, '从床上起身')
  assert.equal(walker.reading, undefined)
  assert.ok(camera.getWorldDirection(new Vector3()).z > 0.9)
  walker.look(120, 0)
  walker.stand()
  assert.ok(camera.position.distanceTo(bedside) < 1e-5)
  assert.ok(island.terrain.canWalk(camera.position.x, camera.position.z))
})

test('落座后低头和转身都看不到身下的凳面，起身后能直接看脚下', () => {
  const camera = new PerspectiveCamera(67, 1.8)
  const walker = new Walker(camera, island.terrain, () => {})
  const a = use(-8.65, 1.21, [-7.94, 12.05, -0.02])
  walker.pose(a.kind, a.eye, a.yaw, a.pitch, a.rest)
  const seat = new Vector3(a.eye.x, 12.07, a.eye.z)
  for (const fov of [57, 67, 78]) {
    camera.fov = fov
    camera.updateProjectionMatrix()
    for (let i = 0; i < 16; i++) {
      walker.look(Math.PI / (8 * 0.0021), 900)
      walker.update(0.05, 3.5)
      camera.updateMatrixWorld()
      for (const x of [-0.26, 0.26]) for (const z of [-0.24, 0.24]) {
        const corner = seat.clone().add(new Vector3(x, 0, z)).project(camera)
        assert.ok(corner.y < -1 || corner.z > 1)
      }
    }
  }
  walker.stand()
  walker.look(0, 900)
  walker.update(0, 0)
  assert.ok(camera.getWorldDirection(new Vector3()).y < -0.99)
})

test('海岬灯塔：乘船穿过海蚀拱，转头后保持视角，随时能回栈道', () => {
  const camera = new PerspectiveCamera()
  const walker = new Walker(camera, island.terrain, () => {})
  walker.keys.add('KeyW')
  for (let i = 1; i <= 60; i++) walker.update(1 / 60, i / 60)
  const pier = camera.position.clone()
  const boat = scene.getObjectByName('coastal-launch')
  const board = () => {
    const focus = island.target(camera.position, new Vector3(-41.02, 3.98, 48.72).sub(camera.position).normalize())
    const a = focus.use()
    assert.equal(a.stamp, 'boat')
    assert.equal(a.kind, 'sit')
    walker.pose(a.kind, a.eye, a.yaw, a.pitch, a.rest)
    assert.equal(walker.exitLabel, '回到栈道')
  }
  board()
  const mooring = boat.position.clone()
  walker.look(100, -90)
  const relativeYaw = walker.yaw - boat.rotation.y
  const startPitch = walker.pitch
  let archDistance = Infinity
  for (let i = 1; i <= 168 * 4; i++) {
    const yaw = walker.yaw
    walker.update(0.25, 1 + i * 0.25)
    assert.ok(Math.abs(walker.yaw - yaw) < 0.15)
    assert.ok(Math.abs(Math.sin(walker.yaw - boat.rotation.y - relativeYaw)) < 1e-6)
    assert.equal(walker.pitch, startPitch)
    assert.ok(camera.position.y > 1.4 && camera.position.y < 1.8)
    const { x, z } = boat.position
    archDistance = Math.min(archDistance, Math.hypot(x + 60, z - 11))
    for (const dx of [-1.2, 1.2]) {
      for (const dz of [-2.85, 2.85]) assert.ok(island.terrain.ground(x + dx, z + dz) < 0)
    }
  }
  assert.ok(archDistance < 0.5 && boat.position.distanceTo(mooring) < 0.1)
  walker.update(8, 177)
  assert.ok(boat.position.distanceTo(mooring) > 10)
  walker.stand()
  assert.ok(boat.position.distanceTo(mooring) < 0.1 && camera.position.distanceTo(pier) < 0.03)
  board()
  walker.update(5, 182)
  walker.reset()
  assert.ok(boat.position.distanceTo(mooring) < 0.1)
  assert.equal(walker.mode, 'walk')
})

test('登船沿梯口下降，落座前船不离岸，返航不会拉着视角穿过海面', () => {
  const camera = new PerspectiveCamera()
  let dissolves = 0
  const motion = new ViewMotion(camera, () => dissolves++)
  const walker = new Walker(camera, island.terrain, () => {}, motion)
  const board = () => {
    walker.visit({ x: -39, z: 51, lookAt: [-41.02, 3.98, 48.72] })
    const a = island.target(camera.position, camera.getWorldDirection(new Vector3())).use()
    walker.pose(a.kind, a.eye, a.yaw, a.pitch, a.rest)
  }
  board()
  const boat = scene.getObjectByName('coastal-launch')
  const origin = boat.position.clone()
  const pier = camera.position.clone()
  assert.ok(motion.active)
  for (let i = 1; i <= 108; i++) {
    const last = camera.position.clone()
    walker.update(1 / 60, i / 60)
    assert.ok(camera.position.distanceTo(last) < 0.13)
    if (camera.position.y < 4) assert.ok(camera.position.x < -41.8)
    assert.equal(boat.position.x, origin.x)
    assert.equal(boat.position.z, origin.z)
  }
  walker.update(0.1, 1.9)
  assert.ok(!motion.active && camera.position.y < 1.7)
  assert.equal(dissolves, 0)
  walker.update(32, 33.9)
  walker.stand()
  assert.equal(dissolves, 1)
  assert.ok(camera.position.distanceTo(pier) < 1e-6)
  board()
  walker.update(0.6, 0.6)
  walker.reset()
  assert.ok(!motion.active && walker.mode === 'walk')
  assert.ok(camera.position.distanceTo(new Vector3(-39, 3.2 + eyeHeight.standing, 53)) < 0.001)
})

test('落座与起身不会跳帧，跨越正负半圈时取短转角，移动鼠标可以随时环顾', () => {
  const camera = new PerspectiveCamera()
  const motion = new ViewMotion(camera, () => assert.fail('短距离不应触发转场'))
  const walker = new Walker(camera, island.terrain, () => {}, motion)
  walker.yaw = Math.PI - 0.1
  walker.update(0, 0)
  const start = camera.position.clone()
  const seat = start.clone().add(new Vector3(0.4, -0.52, -0.8))
  walker.pose('sit', seat, -Math.PI + 0.1, -0.08)
  assert.ok(camera.position.distanceTo(start) < 1e-6)
  walker.update(0.5, 0.5)
  assert.ok(camera.position.y < start.y && camera.position.y > seat.y)
  assert.ok(camera.getWorldDirection(new Vector3()).z > 0.97)
  walker.look(100, 0)
  walker.update(0.8, 1.3)
  assert.ok(camera.position.distanceTo(seat) < 0.013)
  assert.ok(Math.abs(camera.rotation.y - (-Math.PI + 0.1 - 0.21)) < 1e-6)
  const before = camera.position.clone()
  walker.stand()
  assert.ok(camera.position.distanceTo(before) < 1e-6)
  walker.update(1, 2.3)
  assert.ok(camera.position.distanceTo(start) < 1e-6)
})

test('海岬灯塔：塔门可达，登塔后在外廊看海', () => {
  const a = use(10, -34.4, [10, 26.25, -36.1])
  assert.equal(a.stamp, 'beacon')
  assert.equal(a.rest.exitLabel, '回到塔下')
  assert.ok(a.eye.y > 37 && a.pitch < 0)
})

test('海岬灯塔：天色平滑过渡并循环，导出文件名使用本地日期时间', () => {
  const eye = new Vector3(-39, 3.2 + eyeHeight.standing, 53)
  assert.equal(island.update(0, 0, eye).night, 0)
  island.cycleWeather()
  const first = island.update(0.1, 0.1, eye).night
  assert.ok(first > 0 && first < 0.5)
  island.cycleWeather()
  assert.ok(island.update(6, 6, eye).night > 0.99)
  island.cycleWeather()
  assert.ok(island.update(6, 12, eye).night < 0.01)
  const time = new Date(2026, 0, 2, 3, 4, 5)
  assert.equal(timestamp(time.getTime()).filename, 'margin-20260102-030405.png')
})
