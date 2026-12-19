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
const { timestamp } = await server.ssrLoadModule('/src/camera/roll.ts')

const scene = new Scene()
const island = createIslandScene(scene)
const items = island.items
const blocked = (x, z) => island.worldBlocked(x, z) || items.collides(x, z)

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
    assert.ok(Math.abs(p.y - 1.62 - floor(p.x, p.z)) < 0.025)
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
  walker.keys.add('KeyD')
  walker.jump()
  walker.update(0.2, 0)
  assert.ok(camera.position.y > 5)
  for (let i = 0; i < 80; i++) walker.update(0.05, i / 20)
  assert.ok(camera.position.x <= -36.86)
  assert.ok(Math.abs(camera.position.y - 4.82) < 0.025)
  walker.reset()
  assert.ok(camera.position.distanceTo(new Vector3(-39, 4.82, 53)) < 0.001)
})

function use(x, z, point) {
  assert.ok(!blocked(x, z), 'Blocked viewpoint ' + [x, z])
  const eye = new Vector3(x, floor(x, z) + 1.62, z)
  const focus = island.target(eye, new Vector3(...point).sub(eye).normalize())
  assert.ok(focus, 'No target at ' + point)
  return focus.use()
}

test('海岬灯塔：营火、收音机、长椅均可互动', () => {
  for (const lit of [false, true]) {
    use(-15.1, 7.8, items.fire.toArray())
    assert.equal(items.lit, lit)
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

test('海岬灯塔：天色平滑过渡并循环，导出文件名使用本地日期时间', () => {
  const eye = new Vector3(-39, 4.82, 53)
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
