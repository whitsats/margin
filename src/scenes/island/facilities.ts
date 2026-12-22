import { ContactShadows } from '../../core/shade'
import { deskActions, stoolClearance, writingStool } from '../../core/desk'
import { print } from '../../core/prints'
import { MeshBasicMaterial, PointLight, Vector3, type Mesh, type Scene } from 'three'
import { InteractionList } from '../../core/interact'
import { CraftModel } from '../../core/surface'
import { bark, oak, pine, Model, type Point } from '../../core/model'
import { eyeHeight, type Action, type Focus } from '../../core/scene'
import { buildCabin, cabin, hinge, letterDesk } from './cabin'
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
  readonly interactions = new InteractionList()
  private doorAngle = 0
  private page = 0

  static *build(scene: Scene) {
    const wood = new CraftModel({
      woods: new Set([oak, pine, bark, 0xba7951, 0xc18059, 0xb4744a, 0xc78049, 0x3d7570, 0x326761, 0x53877b]),
      stones: new Set([0xa48a74, 0x796863, 0x988e81, 0x8c7763]),
      plasters: new Set([0xffebc8]),
      weaves: new Set([0x72a3a1, 0xffefd2, 0xd9b878]),
    })
    const lamp = new Model(true),
      bulbs = new Model(true)
    const door = (yield* buildCabin(wood, lamp)).build(scene)
    door.position.set(...hinge)
    yield
    const shade = new ContactShadows()
    const lights = yield* buildOutdoors(wood, bulbs, shade)
    writingStool(wood, shade, letterDesk)
    yield
    wood.mount(scene)
    const boards = 11.549
    shade.foot([-8, 11.5, 1.58], 3.33, 3.05, 0.38, 0.51)
    shade.foot([-8, boards, -1.4], 3.2, 0.104, 0.21, 0.4)
    shade.foot([-10.85, boards, 2.49], 0.225, 0.62, 0.21, 0.56)
    shade.foot([-8, boards, 1.36], 1.45, 1.165, 0.076, 0.38)
    for (const s of [-1, 1]) {
      shade.foot([-8 + s * 2.99, boards, 4.42], 0.12, 0.12, 0.162, 0.55)
      shade.foot([-8 + s * 3.2, boards, 1], 0.104, 2.4, 0.21, 0.4)
      shade.foot([-8 + s * 1.96, boards, 3.4], 1.24, 0.104, 0.21, 0.4)
      for (const dz of [-1.055, 1.055])
        shade.foot([-5.64 + s * 0.552, boards, -0.08 + dz], 0.056, 0.061, 0.137, 0.61)
      for (const z of [-1.15, -0.5]) shade.foot([-8 + s * 0.96, boards, z], 0.055, 0.055, 0.15, 0.59)
    }
    shade.add([-5.64, boards, -0.08], 0.757, 1.35, 0.68)
    shade.add([-8, boards, -0.818], 1.22, 0.54, 0.47)
    shade.add([-8.742, 12.335, -0.93], 0.172, 0.172, 0.6, 0, true)
    shade.add([-7.23, 12.335, -0.975], 0.216, 0.167, 0.62)
    shade.add([-7.27, 12.335, -0.584], 0.09, 0.09, 0.58, 0, true)
    shade.add([-8.423, 12.335, -1.042], 0.091, 0.091, 0.62, 0, true)
    shade.mount(scene)
    print(scene, 'harbour', [cabin[0], cabin[1] + 1.793, cabin[2] - 2.237], 0.95, 0.588)
    print(scene, 'letter', [cabin[0] + 0.115, cabin[1] + 0.849, cabin[2] - 1.715], 0.384, 0.451, -0.146, true)
    lamp.build(scene, false, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
    return new Facilities(scene, door, bulbs, lights)
  }

  private constructor(scene: Scene, door: Mesh, bulbs: Model, lights: number[]) {
    this.door = door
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
      ...deskActions(letterDesk, insideCabin, {
        label: '读一读纸条',
        read: () => notes[this.page++ % notes.length],
      }),
      {
        point: new Vector3(-5.64, 12.2, -0.08),
        range: 2.8,
        radius: 0.68,
        when: insideCabin,
        label: () => '躺下歇一会儿',
        use: () => ({
          kind: 'sit',
          eye: new Vector3(-5.64, cabin[1] + 1.1, -0.89),
          yaw: 2.86,
          pitch: 0.1,
          rest: { exitLabel: '从床上起身', posture: 'reclining' },
        }),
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
          eye: raised(scope, 4.65).addScaledVector(new Vector3(-Math.sin(scopeYaw), 0, -Math.cos(scopeYaw)), 1.29),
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
        use: () => ({
          kind: 'sit',
          eye: raised(position, eyeHeight.seated),
          yaw,
          pitch: position[2] < 0 ? 0.01 : -0.12,
        }),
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
    if (Math.hypot(x - letterDesk.seat[0], z - letterDesk.seat[2]) < stoolClearance) return true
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
