import { Vector3 } from 'three'
import { cushion } from './details'
import type { Interactable } from './interact'
import { bark, brass, oak, pine, type Model, type Point } from './model'
import { eyeHeight, type RestSpot } from './scene'
import { offsetPoint, type ContactShadows } from './shade'

export type Desk = { seat: Point; page: Point; cloth: number }
export const stoolClearance = 0.49

function facing({ seat, page }: Desk) {
  return Math.atan2(seat[0] - page[0], seat[2] - page[2])
}

// Low, splayed legs leave room for the reader's knees under the desk.
export function writingStool(m: Model, shade: ContactShadows, desk: Desk) {
  const { seat, cloth } = desk
  const yaw = facing(desk)
  shade.add(seat, 0.31, 0.28, 0.48, yaw)
  m.at(seat, yaw, () => {
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const foot: Point = [side * 0.205, 0, end * 0.181]
        const joint: Point = [side * 0.164, 0.383, end * 0.14]
        m.rod(oak, foot, joint, 0.024, 0.035, 12)
        m.tube(bark, [foot[0], 0.013, foot[2]], 0.026, 0.025, 0.026, 14)
        m.tube(brass, [foot[0], 0.029, foot[2]], 0.025, 0.026, 0.006, 14)
        shade.foot(offsetPoint(seat, yaw, foot[0], foot[2]), 0.026, 0.026, 0.084, 0.61, 0, true)
      }
      m.rod(oak, [side * 0.19, 0.137, -0.17], [side * 0.19, 0.137, 0.17], 0.014)
      m.rod(pine, [-0.19, 0.18, side * 0.162], [0.19, 0.18, side * 0.162], 0.016)
      m.box(oak, [0, 0.35, side * 0.14], [0.33, 0.061, 0.036])
      m.box(oak, [side * 0.163, 0.35, 0], [0.036, 0.061, 0.28])
    }
    m.box(bark, [0, 0.389, 0], [0.479, 0.028, 0.421])
    m.box(oak, [0, 0.417, 0], [0.503, 0.056, 0.45])
    cushion(m, [0, 0.467, 0], 0, [0.478, 0.092, 0.425], cloth, 0xefcd92)
  })
}

export function deskActions(
  desk: Desk,
  inside: NonNullable<Interactable['when']>,
  reading: NonNullable<RestSpot['reading']>,
): Interactable[] {
  const [x, y, z] = desk.seat
  const page = new Vector3(...desk.page)
  const eye = new Vector3(x, y + eyeHeight.reading, z)
  const pitch = Math.atan2(page.y - eye.y, Math.hypot(page.x - x, page.z - z))
  return [
    {
      point: page,
      range: 2.75,
      radius: 0.48,
      when: inside,
      label: () => reading.label,
      use: () => ({ kind: 'note', text: reading.read() }),
    },
    {
      point: new Vector3(x, y + 0.5, z),
      range: 2.55,
      radius: 0.28,
      when: inside,
      label: () => '在书桌前坐下',
      use: () => ({ kind: 'sit', eye, yaw: facing(desk), pitch, rest: { exitLabel: '起身', reading } }),
    },
  ]
}
