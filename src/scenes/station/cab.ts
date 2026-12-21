import * as T from 'three'
import { Model, iron } from '../../core/model'
import { Coach, Glazing, frontZ, pitch, paint } from './coach'
import { cabDesk } from './saloon'

const { ivory, brass, roof, rubber, bronze } = paint

// Painted enamel route boards, shared by both ends and all three coaches.
export function plates(parent: T.Group) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#102832'
  ctx.fillRect(0, 0, 1024, 512)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.strokeStyle = '#ebba6d'
  ctx.lineWidth = 6
  ctx.strokeRect(8, 8, 1008, 238)
  ctx.strokeRect(8, 264, 1008, 239)
  ctx.fillStyle = '#ffdb8b'
  ctx.font = 'bold 112px "Microsoft YaHei", sans-serif'
  ctx.fillText('云  岭', 375, 135)
  ctx.font = '55px Georgia,serif'
  ctx.fillText('YUNLING', 739, 139)
  ctx.font = 'bold 89px "Microsoft YaHei",sans-serif'
  ctx.fillText('白 雪      —      云 岭', 512, 391)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const mat = new T.MeshBasicMaterial({ map: texture })
  const cab = new T.PlaneGeometry(0.972, 0.242)
  const side = new T.PlaneGeometry(0.796, 0.197)
  for (const g of [cab, side]) {
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5 + (g === cab ? 0.5 : 0))
  }
  for (const d of [-1, 1]) {
    const end = new T.Mesh(cab, mat)
    end.position.set(0, 2.877, d * (frontZ + 0.087))
    end.rotation.y = d > 0 ? 0 : Math.PI
    parent.add(end)
    for (let i = -1; i <= 1; i++) {
      const plaque = new T.Mesh(side, mat)
      plaque.position.set(d * 1.409, 1.283, i * pitch)
      plaque.rotation.y = (d * Math.PI) / 2
      parent.add(plaque)
    }
  }
}

export function cab(body: Coach, glass: Glazing, inside: Coach, lights: Model, dir: number) {
  const yaw = dir > 0 ? 0 : Math.PI
  const z = dir * frontZ
  cabDesk(inside, lights, z, dir)
  body.at([0, 0, z], yaw, () => {
    body.box(ivory, [0, 2.181, -0.048], [0.146, 0.935, 0.092])
    for (const s of [-1, 1]) {
      body.wall(s * 1.0025 - 0.0525, s * 1.0025 + 0.0525, 0.092)
      body.at([s * 0.509, 2.184, 0], 0, () => {
        body.rim(roof, 1.007, 1.003, 0.04, 0.075, 0.144)
        body.rim(bronze, 0.872, 0.869, 0.03, 0.023, 0.105)
        body.box(rubber, [0, 0.274, 0.043], [0.842, 0.027, 0.019])
        body.rod(rubber, [-0.29, 0.449, 0.092], [0.063, -0.051, 0.089], 0.013, 0.009, 10)
        body.rod(iron, [-0.17, -0.177, 0.089], [0.3, 0.073, 0.089], 0.016, 0.016, 9)
        body.roundel(brass, -0.29, 0.449, 0.056, 0.036, 0.082)
      })
      const x = s * 0.804
      body.roundel(rubber, x, 1.252, 0.024, 0.238, 0.113)
      body.roundel(bronze, x, 1.252, 0.089, 0.219, 0.069)
      body.roundel(brass, x, 1.252, 0.129, 0.202, 0.028)
      body.roundel(iron, x, 1.252, 0.146, 0.172, 0.017)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        body.roundel(0xffdc9b, x + 0.185 * Math.sin(a), 1.252 + 0.185 * Math.cos(a), 0.147, 0.007, 0.011)
      }
      body.roundel(rubber, s * 1.079, 1.535, 0.028, 0.057, 0.064)
      body.roundel(0xaf3030, s * 1.079, 1.535, 0.066, 0.043, 0.016)
      // Steps, brake hoses and paired buffers below the enamel apron.
      body.roundel(rubber, s * 0.794, 0.693, 0.129, 0.113, 0.246)
      body.roundel(iron, s * 0.794, 0.693, 0.274, 0.129, 0.088)
      body.curve(
        rubber,
        [
          [s * 0.191, 0.89, 0.082],
          [s * 0.33, 0.435, 0.194],
          [s * 0.496, 0.453, 0.188],
          [s * 0.499, 0.754, 0.022],
        ],
        0.03,
        14,
      )
      body.roundel(brass, s * 0.191, 0.89, 0.076, 0.054, 0.112)
      body.box(roof, [s * 0.563, 0.383, 0.198], [1.131, 0.329, 0.075], [0.225, -s * 0.174, 0])
      body.box(0x74818a, [s * 0.563, 0.226, 0.158], [1.136, 0.058, 0.089], [0.225, -s * 0.174, 0])
      body.box(0xc9974a, [s * 0.563, 0.515, 0.237], [1.131, 0.027, 0.074], [0.225, -s * 0.174, 0])
      for (let i = 0; i < 3; i++) body.box(0x475867, [s * (0.41 + i * 0.22), 1.004, 0.022], [0.148, 0.026, 0.024])
      body.rod(brass, [s * 0.24, 1.258, 0.035], [s * 0.524, 1.258, 0.035], 0.013)
      body.rod(brass, [s * 0.246, 1.194, 0.036], [s * 0.445, 1.194, 0.036], 0.009)
    }
    // The ridge at sunset on the locomotive badge.
    body.roundel(brass, 0, 1.24, 0.036, 0.219, 0.048)
    body.roundel(0x184454, 0, 1.24, 0.067, 0.195, 0.023)
    body.curve(
      ivory,
      [
        [-0.157, 1.21, 0.088],
        [-0.059, 1.3, 0.088],
        [0.027, 1.232, 0.088],
        [0.089, 1.274, 0.088],
        [0.152, 1.2, 0.088],
      ],
      0.012,
      16,
    )
    body.roundel(brass, 0.051, 1.337, 0.081, 0.032, 0.015)
    body.box(rubber, [0, 0.706, 0.163], [0.324, 0.192, 0.332])
    body.box(iron, [0, 0.706, 0.384], [0.21, 0.139, 0.169])
    body.box(roof, [0.085, 0.704, 0.458], [0.093, 0.158, 0.118])
    body.box(roof, [0, 2.872, -0.042], [1.13, 0.331, 0.225])
    body.box(0x975833, [0, 2.877, 0.072], [1.021, 0.269, 0.025])
  })
  for (const side of [-1, 1]) {
    glass.pane([side * 0.509, 2.184, z], yaw, 0.878, 0.873)
    lights.tube(dir > 0 ? 0xffedaf : 0xc9341b, [side * 0.804, 1.252, z + dir * 0.16], 0.153, 0.153, 0.023, 36, [
      Math.PI / 2,
      0,
      0,
    ])
    lights.tube(dir > 0 ? 0xfffada : 0xff5a37, [side * 0.804, 1.252, z + dir * 0.177], 0.114, 0.114, 0.017, 36, [
      Math.PI / 2,
      0,
      0,
    ])
  }
}

export function gangway(m: Coach, z: number) {
  // Joined rubber bellows wrap continuously around the corridor, with no
  // slits of sky between the ribs as the train passes the platform.
  m.box(rubber, [0, 1.735, z], [1.462, 2.09, 0.746])
  for (let k = -3; k <= 3; k++) {
    m.profile(
      0x37424a,
      [0, 1.735, z + k * 0.099],
      [
        [-0.049, 1.43, 2.072, 0.208],
        [-0.007, 1.671, 2.244, 0.208],
        [0.007, 1.671, 2.244, 0.208],
        [0.05, 1.43, 2.072, 0.208],
      ],
    )
  }
  m.box(iron, [0, 0.614, z], [0.42, 0.182, 0.82])
  for (const s of [-1, 1]) {
    m.curve(
      rubber,
      [
        [s * 0.672, 0.69, z - 0.36],
        [s * 0.68, 0.394, z],
        [s * 0.672, 0.69, z + 0.36],
      ],
      0.033,
      14,
    )
    m.box(ivory, [0, 2.182, z + s * 0.411], [2.11, 0.964, 0.102])
    for (const d of [-1, 1]) {
      m.rod(brass, [d * 0.996, 0.917, z + s * 0.284], [d * 0.996, 2.511, z + s * 0.284], 0.019, 0.019, 10)
      for (const h of [0.917, 2.511])
        m.rod(bronze, [d * 0.996, h, z + s * 0.284], [d * 0.996, h, z + s * 0.368], 0.022)
    }
  }
}
