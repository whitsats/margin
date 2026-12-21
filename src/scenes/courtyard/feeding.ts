import * as T from 'three'
import { brass, pine, type Point } from '../../core/model'
import { mix, random, smooth } from '../../core/shapes'
import { bridgeHeight, waterY } from './terrain'
import { cedar, darkWood, vermilion, type GardenModel } from './timber'

export const feedTrayPos: Point = [1.62, bridgeHeight(-0.19) + 1.05, -0.19]
export const feedingSpot = new T.Vector2(3.6, -1.45)

// A lacquer-and-gold carp inlay, painted at the scale of the front rail.
function carpPanel(scene: T.Scene) {
  if (typeof document === 'undefined') return
  const page = document.createElement('canvas')
  page.width = 1024
  page.height = 160
  const c = page.getContext('2d')
  if (!c) return
  const red = c.createLinearGradient(0, 0, 0, 160)
  red.addColorStop(0, '#7e271e')
  red.addColorStop(0.36, '#c44025')
  red.addColorStop(1, '#8d2818')
  c.fillStyle = red
  c.fillRect(0, 0, 1024, 160)
  const rng = random(392)
  for (let j = 0; j < 350; j++) {
    c.fillStyle = j % 2 ? '#f6ad6517' : '#561f1814'
    c.fillRect(rng() * 1024, rng() * 160, rng() * 230, 1.2)
  }
  const gold = '#f5c567',
    milk = '#fff1cd'
  const draw = (d: string, fill: string) => {
    const p = new Path2D(d)
    c.fillStyle = fill
    c.fill(p)
  }
  c.lineWidth = 2.5
  c.strokeStyle = gold
  c.strokeRect(6, 6, 1012, 148)
  c.save()
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 3; i++) {
      c.stroke(
        new Path2D(
          'M9 ' + (99 + 9 * i) + ' Q90 ' + (15 + i * 6) + ' 162 ' + (75 + i * 9) + ' T330 ' + (72 + i * 6),
        ),
      )
    }
    for (let j = 0; j < 9; j++) {
      c.fillStyle = gold
      c.beginPath()
      c.ellipse(53 + 30 * j, 34 + rng() * 80, 3 + (j % 3), 3 + (j % 3), 0.5, 0, Math.PI * 2)
      c.fill()
    }
    c.translate(1024, 160)
    c.rotate(Math.PI)
  }
  c.restore()
  const fish = (x: number, y: number, s: number, turn: number) => {
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    c.scale(s, s)
    draw('M-89 2Q-127 -20 -148 -56Q-185 -11 -141 3Q-193 6 -178 41Q-133 14 -89 22Z', gold)
    draw('M12 -20Q-6 -57 -45 -42L-8 -14 M43 22Q-11 68 -27 39L24 20', gold)
    draw('M-126 5 C-35 8 -48 -47 53 -32 Q92 -27 100 -4 Q88 22 57 28 Q0 39 -44 21 Q-82 8 -126 22Z', milk)
    draw(
      'M59 -31 Q77 -28 81 -22 Q80 -3 45 -4 Q27 -23 59 -31 M-17 -18 Q4 -34 12 -29 Q39 -14 19 6 Q-9 20 -15 4Z',
      '#dd4220',
    )
    draw('M-87 3Q-61 2 -46 -4Q-36 3 -47 13L-78 14Z', '#24444b')
    c.fillStyle = '#192934'
    c.beginPath()
    c.arc(79, -3, 4, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }
  fish(444, 64, 0.86, -0.26)
  fish(629, 102, 0.72, 2.88)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const panel = new T.Mesh(new T.PlaneGeometry(0.555, 0.086), new T.MeshLambertMaterial({ map }))
  panel.position.set(feedTrayPos[0] - 0.158, feedTrayPos[1] - 0.012, feedTrayPos[2])
  panel.rotation.y = -Math.PI / 2
  panel.name = 'koi-inlay'
  scene.add(panel)
}

export function addFeedTray(m: GardenModel, scene: T.Scene) {
  const rnd = random(421)
  carpPanel(scene)
  m.at(feedTrayPos, -Math.PI / 2, () => {
    m.box(cedar, [0, -0.105, 0], [0.64, 0.075, 0.32])
    m.box(0x86542f, [0, -0.047, 0], [0.58, 0.061, 0.266])
    for (const s of [-1, 1]) {
      m.box(brass, [0.23 * s, -0.158, 0], [0.04, 0.095, 0.133])
      m.box(darkWood, [0.305 * s, -0.022, 0], [0.03, 0.115, 0.31])
      m.box(vermilion, [0, -0.022, 0.144 * s], [0.58, 0.115, 0.024])
      m.box(brass, [0, 0.036, 0.144 * s], [0.58, 0.008, 0.026])
      m.rod(cedar, [0.305 * s, 0.033, -0.154], [0.305 * s, 0.033, 0.154], 0.016, 0.016, 12)
      for (const d of [-1, 1]) {
        m.box(brass, [0.303 * s, 0.007, d * 0.15], [0.048, 0.071, 0.018])
        m.lump(0x86502b, [0.303 * s, 0.008, d * 0.16], [0.008, 0.008, 0.003], undefined, 1)
      }
    }
    // Irregular grains settle into a shallow heap, with a hollow under the scoop.
    const hues = [0xd79c56, 0xbc8141, 0xf2c57a, 0xdeac63, 0xffdc96, 0xb47637]
    for (let row = 0; row < 14; row++)
      for (let col = 0; col < 32; col++) {
        const x = (col - 15.5 + rnd() * 0.61 - 0.3) * 0.0175,
          z = (row - 6.5 + rnd() * 0.61 - 0.3) * 0.018
        const hollow = Math.exp(-(((x - 0.124) / 0.059) ** 2 + ((z + 0.01) / 0.064) ** 2))
        const y = 0.008 + 0.013 * (1 - (x / 0.29) ** 2 - (z / 0.164) ** 2) - hollow * 0.026
        const r = 0.006 + rnd() * 0.0045
        m.lump(
          hues[Math.floor(rnd() * hues.length)],
          [x, y + 0.009 * rnd(), z],
          [r * 1.23, r * 0.85, 0.82 * r],
          [rnd(), rnd() * Math.PI, rnd()],
          0,
          0.07,
        )
        if ((col + row) % 2 === 1)
          m.lump(0x995525, [x + 0.006, y - 0.007, z + 0.004], [0.014, 0.013, 0.014], undefined, 0)
      }
    // The bowl and handle share the same local frame, clear of both lips.
    m.at([0.125, 0.013, -0.012], -0.31, () => {
      m.lathe(
        pine,
        [0, 0, 0],
        [
          [0, -0.015],
          [0.032, -0.008],
          [0.05, 0.013],
          [0.055, 0.032],
          [0.05, 0.035],
          [0.044, 0.017],
          [0.027, 0.004],
          [0, 0.002],
        ],
        28,
      )
      m.rod(pine, [-0.037, 0.025, 0], [-0.267, 0.042, 0], 0.014, 0.018, 14)
      m.rod(cedar, [-0.215, 0.038, 0], [-0.251, 0.041, 0], 0.018, 0.019, 14)
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4
        m.lump(hues[j], [0.018 * Math.cos(a), 0.014, 0.018 * Math.sin(a)], [0.01, 0.007, 0.008], [0, a, 0])
      }
    })
  })
}

/** The same elapsed time drives the thrown food, the wave fronts and the shoal. */
export function createFeeding(scene: T.Scene) {
  const rnd = random(3301)
  const age = { value: 30 }
  const count = 24
  const crumbs = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ color: 0xffcb65 }),
    count,
  )
  crumbs.instanceMatrix.setUsage(T.DynamicDrawUsage)
  crumbs.frustumCulled = false
  crumbs.visible = false
  scene.add(crumbs)
  const matrix = new T.Matrix4()
  const grains = Array.from({ length: count }, (_, i) => {
    const a = i * 2.4
    const radius = Math.sqrt(rnd()) * 0.54
    return {
      x: feedingSpot.x + radius * Math.cos(a),
      z: feedingSpot.y + radius * Math.sin(a),
      launch: 0.22 * rnd(),
      flight: 0.75 + 0.2 * rnd(),
      eaten: 3.5 + rnd() * 4.6,
      size: 0.009 + 0.006 * rnd(),
      startX: (rnd() - 0.5) * 0.13,
      startZ: (rnd() - 0.5) * 0.32,
    }
  })

  return {
    age,
    scatter() {
      age.value = 0
    },
    update(dt: number) {
      age.value = Math.min(30, age.value + dt)
      crumbs.visible = age.value < 8.2
      if (!crumbs.visible) return
      const [x, y, z] = feedTrayPos
      for (let i = 0; i < count; i++) {
        const g = grains[i]
        const elapsed = age.value - g.launch
        const t = T.MathUtils.clamp(elapsed / g.flight, 0, 1)
        const drop = smooth(g.eaten - 0.32, g.eaten, age.value)
        const radius = elapsed < 0 ? 0 : g.size * (1 - drop)
        const height = mix(y + 0.04, waterY + 0.008, t) + 4.9 * g.flight ** 2 * t * (1 - t)
        const drift = 0.042 * Math.max(0, elapsed - g.flight)
        matrix.makeScale(radius, radius * 0.81, radius * 1.17)
        matrix.setPosition(
          mix(x + g.startX, g.x, t) + drift,
          height - 0.08 * drop,
          mix(z + g.startZ, g.z, t) + 0.046 * t * Math.sin(3 * drift + i),
        )
        crumbs.setMatrixAt(i, matrix)
      }
      crumbs.instanceMatrix.needsUpdate = true
    },
  }
}
