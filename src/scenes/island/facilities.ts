import { MeshBasicMaterial, PointLight, Vector3, type Mesh, type Scene } from 'three'
import { InteractionList } from '../../core/interact'
import { Model, type Point } from '../../core/model'
import type { Action, Focus } from '../../core/scene'
import { buildCabin, cabin, hinge } from './cabin'
import { fireEffects } from './fire'
import { buildOutdoors, fireBase, posts, radioBase, scope, scopeYaw, seats } from './outdoors'

const channels = ['收音机已关闭', '海风与鸟鸣', '柔和的 Lo-Fi 和弦', '夜晚的虫鸣']
const notes = [
  '把鞋里的沙倒回海里，\n把今天剩下的时间还给自己。',
  '风把晾衣绳吹成一条弧线。\n这封信，就写到这里吧。',
  '晚饭前还有一点光，\n够我们坐在门口，\n等一朵云慢慢散开。',
  '潮水退去，石头缝里\n留着一小片会动的天。',
]

const raised = (p: Point, height: number) => new Vector3(p[0], p[1] + height, p[2])
const toast = (text: string): Action => ({ kind: 'toast', text })

export class Facilities {
  readonly fire = raised(fireBase, 0.419)
  readonly radio = raised(radioBase, 1.02)
  lit = true
  channel = 0

  private readonly door: Mesh
  private readonly doorPoint = raised(hinge, 1.168)
  private readonly lamp = new PointLight(0xffb465, 4, 5.1)
  private readonly animateFire: ReturnType<typeof fireEffects>
  private readonly interactions = new InteractionList()
  private doorAngle = 0
  private page = 0

  constructor(scene: Scene) {
    const wood = new Model(),
      lamp = new Model(),
      bulbs = new Model()
    this.door = buildCabin(wood, lamp).build(scene)
    this.door.position.set(...hinge)
    const lights = buildOutdoors(wood, bulbs)
    wood.build(scene)
    lamp.build(scene, false, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
    this.lamp.position.set(-8.742, 12.77, -0.81)
    scene.add(this.lamp)
    this.animateFire = fireEffects(scene, this.fire, bulbs, lights)

    const insideCabin = (eye: Vector3) => Math.abs(eye.x - cabin[0]) < 3.2 && Math.abs(eye.z - cabin[2]) < 2.4

    this.interactions.add(
      {
        point: this.fire,
        range: 3.55,
        radius: 0.85,
        when: (eye) => !insideCabin(eye),
        label: () => (this.lit ? '熄灭营火与串灯' : '点亮营火与串灯'),
        use: () => {
          this.lit = !this.lit
          return toast(this.lit ? '营火与串灯已点亮' : '营火与串灯已熄灭')
        },
      },
      {
        point: this.radio,
        range: 2.76,
        radius: 0.475,
        when: (eye) => !insideCabin(eye),
        label: () => (this.channel ? '切换频道' : '打开收音机'),
        use: () => {
          this.channel = (this.channel + 1) % channels.length
          return toast(channels[this.channel])
        },
      },
      {
        point: this.doorPoint,
        range: 2.83,
        radius: 0.86,
        label: () => (this.doorAngle ? '关上木门' : '推开木门'),
        use: (eye) => {
          if (this.doorAngle && Math.abs(eye.z - hinge[2]) < 0.41 && Math.abs(eye.x - cabin[0]) < 1.07) {
            return toast('离开门槛再关门吧')
          }
          this.doorAngle = this.doorAngle ? 0 : (eye.z < hinge[2] ? -0.5 : 0.5) * Math.PI
          return toast(this.doorAngle ? '木门已打开' : '木门已关上')
        },
      },
      {
        point: new Vector3(-7.885, 12.355, -0.715),
        range: 2.67,
        radius: 0.46,
        when: insideCabin,
        label: () => '读一读纸条',
        use: () => ({ kind: 'note', text: notes[this.page++ % notes.length] }),
      },
      {
        point: raised(scope, 1.44),
        range: 2.87,
        radius: 0.575,
        when: (eye) => !insideCabin(eye),
        label: () => '使用望远镜',
        use: () => ({
          kind: 'telescope',
          yaw: scopeYaw,
          pitch: -0.24,
          eye: raised(scope, 2.15).addScaledVector(new Vector3(-Math.sin(scopeYaw), 0, -Math.cos(scopeYaw)), 1.29),
        }),
      },
    )
    for (const { position, yaw } of seats) {
      this.interactions.add({
        point: raised(position, 0.701),
        range: 2.97,
        radius: 0.844,
        when: (eye) => !insideCabin(eye),
        label: () => '坐下歇一会儿',
        use: () => ({ kind: 'sit', eye: raised(position, 1.244), yaw, pitch: -0.12 }),
      })
    }
    this.update(0, 0, 0)
  }

  update(dt: number, time: number, night: number) {
    this.door.rotation.y += (this.doorAngle - this.door.rotation.y) * (1 - Math.exp(-8 * dt))
    this.doorPoint.x = hinge[0] + 0.72 * Math.cos(this.door.rotation.y)
    this.doorPoint.z = hinge[2] - 0.72 * Math.sin(this.door.rotation.y)
    this.lamp.intensity = 3.18 + 2.4 * night
    this.animateFire(time, night, this.lit)
  }

  target(eye: Vector3, direction: Vector3): Focus | null {
    return this.interactions.target(eye, direction)
  }

  collides(x: number, z: number): boolean {
    if (z > 12 || z < -37 || (z < -3 && z > -31)) return false
    for (const { position, yaw } of seats) {
      const dx = x - position[0],
        dz = z - position[2]
      const sin = Math.sin(yaw),
        cos = Math.cos(yaw)
      if (Math.abs(dx * cos - dz * sin) < 1.36 && Math.abs(dx * sin + dz * cos) < 0.66) return true
    }
    if (z < -31) return Math.hypot(x - scope[0], z - scope[2]) < 0.826
    if (Math.hypot(x - this.fire.x, z - this.fire.z) < 1.22) return true
    if (Math.hypot(x - this.radio.x, z - this.radio.z) < 0.83) return true
    for (const post of posts) if (Math.hypot(x - post[0], z - post[2]) < 0.38) return true
    const u = x - cabin[0],
      v = z - cabin[2],
      w = Math.abs(u)
    if (w > 3.64 || v < -2.83 || v > 3.84) return false
    if (w > 2.81 && Math.abs(v) < 2.8) return true
    if (Math.abs(v + 2.4) < 0.399 || (Math.abs(v - 2.4) < 0.403 && w > 0.399)) return true
    if (Math.hypot(w - 2.99, v - 3.42) < 0.413) return true
    if (Math.abs(v + 1.818) < 0.746 && w < 1.38) return true
    if (Math.abs(v + 1.08) < 1.46 && Math.abs(u - 2.36) < 0.91) return true
    if (Math.abs(v - 1.49) < 0.94 && Math.abs(u + 2.765) < 0.535) return true
    const dx = x - hinge[0],
      dz = z - hinge[2]
    const cos = Math.cos(this.door.rotation.y),
      sin = Math.sin(this.door.rotation.y)
    const end = Math.max(0, Math.min(1.44, dx * cos - dz * sin))
    return Math.hypot(dx - end * cos, dz + end * sin) < 0.382
  }
}
