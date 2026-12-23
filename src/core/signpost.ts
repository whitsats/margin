import * as T from 'three'
import { postCap, postFoot } from './details'
import { bark, brass, iron, oak, pine, type Point } from './model'
import { printedSheet } from './printedSheet'
import type { ContactShadows } from './shade'
import { CraftModel } from './surface'

export interface SignArm {
  label: string
  /** World-space point this arm points toward. */
  target: readonly [number, number]
  height?: number
}

function paintPlank(c: CanvasRenderingContext2D, label: string, pointRight: boolean) {
  const w = 512,
    h = 152
  // Warm planed cedar background with subtle horizontal grain.
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#c89b6a')
  grad.addColorStop(0.5, '#be8d5b')
  grad.addColorStop(1, '#a87849')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)

  c.globalAlpha = 0.14
  for (let y = 4; y < h; y += 5) {
    c.fillStyle = y % 10 === 0 ? '#5b3923' : '#f3d9ad'
    c.fillRect(0, y, w, 1.5)
  }
  c.globalAlpha = 1

  // Cream inset border leaving a clean tip margin.
  c.strokeStyle = '#f6e4be'
  c.lineWidth = 4
  c.strokeRect(14, 14, w - 28, h - 28)

  // Directional chevron on the pointed side.
  const dir = pointRight ? 1 : -1
  const tipX = pointRight ? w - 42 : 42
  c.strokeStyle = '#3d281c'
  c.lineWidth = 6
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(tipX - dir * 32, h * 0.5)
  c.lineTo(tipX, h * 0.5)
  c.moveTo(tipX - dir * 16, h * 0.5 - 15)
  c.lineTo(tipX, h * 0.5)
  c.lineTo(tipX - dir * 16, h * 0.5 + 15)
  c.stroke()

  // Crisp serif lettering.
  c.fillStyle = '#332016'
  c.font = '600 50px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const textX = pointRight ? w * 0.44 : w * 0.56
  c.fillText(label, textX, h * 0.52)
}

/**
 * Handcrafted timber trail signpost with pointed directional planks and painted lettering.
 * Mounts directly to `scene` so textures and geometries dispose cleanly on scene swap.
 */
export function buildSignpost(
  scene: T.Scene,
  x: number,
  z: number,
  ground: (x: number, z: number) => number,
  arms: readonly SignArm[],
  options: { snow?: boolean; shade?: ContactShadows; name?: string } = {},
) {
  const y = ground(x, z)
  const base: Point = [x, y, z]
  const m = new CraftModel({
    woods: new Set([oak, pine, bark, 0x8b603c]),
    stones: new Set([0x7c7b73]),
  })
  const snow = 0xebf3fc
  const top = 1.92
  m.at(base, 0, () => {
    m.box(oak, [0, top * 0.5 - 0.08, 0], [0.135, top + 0.16, 0.135])
    postFoot(m, [0, 0, 0], 0.14)
    postCap(m, [0, top, 0], 0.145, options.snow)
    // Natural base stones or snow mound grounding the post.
    if (options.snow) {
      m.lump(snow, [0, 0.04, 0], [0.34, 0.13, 0.31], undefined, 1, 0.08)
    } else {
      m.stone(0x7c7b73, [0.16, 0.04, 0.12], [0.15, 0.08, 0.13], 0.4)
      m.stone(0x7c7b73, [-0.15, 0.03, -0.1], [0.13, 0.07, 0.11], 1.8)
    }
  })

  const plaques = new T.Group()
  plaques.name = options.name ?? 'trail-signpost'
  plaques.position.set(x, y, z)

  arms.forEach((arm, index) => {
    const h = arm.height ?? (index === 0 ? 1.58 : 1.27)
    const dx = arm.target[0] - x
    const dz = arm.target[1] - z
    const yaw = Math.atan2(-dz, dx)
    const len = 0.72
    const cx = 0.24
    m.at(base, yaw, () => {
      // Chamfered plank backing + tapered triangular arrow tip along +X.
      m.box(bark, [cx, h, 0], [len, 0.225, 0.042])
      m.box(0x8b603c, [cx + len * 0.5 + 0.045, h, 0], [0.155, 0.155, 0.038], [0, 0, Math.PI * 0.25])
      // Iron strap & brass pins fastening the arm to the square post.
      m.box(iron, [0, h, 0], [0.156, 0.036, 0.156])
      for (const s of [-1, 1]) m.rod(brass, [0.02, h, s * 0.02], [0.02, h, s * 0.034], 0.013)
      if (options.snow) {
        m.lump(snow, [cx + 0.03, h + 0.125, 0], [len * 0.47, 0.042, 0.046], undefined, 1, 0.06)
      }
    })

    const mapFront = printedSheet(512, 152, (c) => paintPlank(c, arm.label, true))
    const mapBack = printedSheet(512, 152, (c) => paintPlank(c, arm.label, false))
    const board = new T.Group()
    board.position.y = h
    board.rotation.y = yaw
    const plane = new T.PlaneGeometry(len - 0.025, 0.2)
    const front = new T.Mesh(
      plane,
      new T.MeshLambertMaterial({ map: mapFront, color: 0xffffff }),
    )
    front.position.set(cx, 0, 0.0235)
    const back = new T.Mesh(
      plane,
      new T.MeshLambertMaterial({ map: mapBack, color: 0xffffff }),
    )
    back.position.set(cx, 0, -0.0235)
    back.rotation.y = Math.PI
    board.add(front, back)
    plaques.add(board)
  })

  m.mount(scene)
  scene.add(plaques)
  options.shade?.foot(base, 0.2, 0.2, 0.24, 0.52, 0, true, ground)
}
