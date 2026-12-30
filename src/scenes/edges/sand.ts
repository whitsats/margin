import * as T from 'three'
import { bark, brass, oak, pine } from '../../core/model'
import { CraftModel } from '../../core/surface'
import { smooth } from '../../core/shapes'
import type { Site } from './site'
import type { Tabletop } from './pastimes'

const width = 1.44,
  depth = 0.99,
  top = 0.674
const scale = 320,
  cols = Math.round(width * scale),
  rows = Math.round(depth * scale)
const rocks = [
  [-0.365, -0.096, 0.12, 0.2],
  [-0.226, -0.164, 0.085, 0.094],
  [0.348, 0.139, 0.107, 0.135],
] as const

function tray(site: Site) {
  const m = new CraftModel({ woods: new Set([oak, bark, pine]), stones: new Set([0x5e625c, 0x838076]) })
  site.foot(0, 0, 0.9, 0.81)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      const x = s * 0.583,
        z = k * 0.388,
        h = site.foot(x, z, 0.17, 0.215)
      m.box(bark, [x, (h + 0.51) * 0.5, z], [0.11, 0.67 - h, 0.111])
      m.box(brass, [x, 0.48, z], [0.113, 0.021, 0.114])
      m.box(0x838076, [x, h, z], [0.18, 0.159, 0.181])
    }
    m.box(oak, [s * 0.583, 0.265, 0], [0.051, 0.054, 0.78])
    m.box(bark, [0, 0.652, s * (depth / 2 + 0.026)], [1.556, 0.111, 0.061])
    m.box(oak, [s * (width / 2 + 0.026), 0.652, 0], [0.061, 0.111, depth])
    m.box(pine, [0, 0.699, s * (depth / 2 + 0.009)], [1.468, 0.023, 0.021])
    m.box(pine, [s * (width / 2 + 0.01), 0.699, 0], [0.021, 0.023, depth])
    for (const k of [-1, 1]) {
      m.box(brass, [0.745 * k, 0.65, 0.52 * s], [0.073, 0.083, 0.071])
      m.lump(bark, [0.745 * k, 0.65, 0.557 * s], [0.007, 0.007, 0.003])
    }
  }
  m.box(oak, [0, 0.585, 0], [1.51, 0.084, 1.05])
  m.box(oak, [0, 0.262, 0], [1.17, 0.06, 0.074])
  for (const [idx, [x, z, r, h]] of rocks.entries()) {
    // Sculpted layered Zen garden stone with secondary shoulder crag & organic moss bed.
    m.bead(0x69783a, [x, top + 0.006, z], [r * 1.12, 0.026, r * 0.88], [0, 0.31 + idx, 0], 1, 0.12)
    m.lump(0x5e625c, [x, top + h * 0.34, z], [r * 0.96, h * 0.72, r * 0.76], [0.16, 0.42 + idx * 1.1, -0.14], 2)
    m.lump(
      0x6b6f67,
      [x + r * 0.36 * (idx % 2 ? -1 : 1), top + h * 0.2, z + r * 0.18],
      [r * 0.56, h * 0.44, r * 0.52],
      [-0.12, 1.2 + idx, 0.16],
      2,
    )
    for (let j = 0; j < 10; j++) {
      const a = j * 2.399 + idx
      const ms = 0.016 + ((j * 7) % 5) * 0.0055
      m.bead(
        j % 3 ? 0x738439 : 0x94a24f,
        [x + (0.76 + (j % 3) * 0.12) * r * Math.cos(a), top + 0.012, z + (0.62 + (j % 2) * 0.14) * r * Math.sin(a)],
        [ms * 1.2, ms * 0.65, ms],
        [0.14, a, 0.06],
        0,
        0.12,
      )
    }
  }
  m.mount(site.frame)
  const rake = new CraftModel({ woods: new Set([oak, pine, bark]), weaves: new Set([0x8b3a24]) })
  rake.box(pine, [0, 0.034, 0], [0.204, 0.023, 0.021])
  for (let i = -2; i <= 2; i++) rake.rod(oak, [i * 0.042, 0.036, 0], [i * 0.042, -0.003, 0], 0.007, 0.0038, 10)
  rake.rod(oak, [0, 0.038, 0], [0, 0.282, 0.36], 0.012, 0.009, 12)
  rake.bead(brass, [0, 0.284, 0.363], [0.01, 0.01, 0.01], undefined, 0, 0.1)
  // Crossed rattan lashing securing the handle to the rake head.
  for (const s of [-1, 1]) {
    rake.curve(
      0x8b3a24,
      [
        [s * 0.024, 0.046, -0.012],
        [0, 0.052, 0.016],
        [-s * 0.024, 0.024, 0.012],
        [0, 0.021, -0.014],
      ],
      0.0035,
      12,
      true,
    )
  }
  for (const t of [0.04, 0.79, 0.91])
    rake.rod(bark, [0, 0.038 + 0.244 * t, 0.36 * t], [0, 0.044 + 0.244 * t, 0.36 * t + 0.009], 0.013, 0.013, 10)
  const tool = rake.mount(site.frame, false)
  tool.name = 'garden-rake'
  return tool
}

// Each texel records height. Lighting comes from the two neighbouring
// heights, so broad ridges and crossed furrows keep their relief at any angle.
function sandBed(site: Site) {
  const data = new Uint8Array(cols * rows)
  const texture = new T.DataTexture(data, cols, rows, T.RedFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = i / scale - width / 2,
        z = depth / 2 - j / scale
      const ring = Math.hypot(x + 0.334, z + 0.115)
      const dist = Math.min(ring, Math.hypot(x - 0.348, z - 0.139))
      const near = smooth(0.341, 0.246, dist)
      const waves = Math.cos((z + 0.046 * Math.cos(6 * x)) * 0.95 * 150)
      const rings = Math.cos(dist * 150)
      data[j * cols + i] = 128 + 47 * T.MathUtils.lerp(waves, rings, near)
    }
  const mat = new T.MeshLambertMaterial({ map: texture, color: 0xffe4b1 })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 uv=vMapUv;
      vec2 stepUV=1./vec2(${cols}.,${rows}.);
      float h=texture2D(map,uv).r;
      vec2 offset=stepUV*vec2(1.,1.35);
      float slope=texture2D(map,uv+offset).r-texture2D(map,uv-offset).r;
      float grain=fract(52.982*fract(dot(floor(uv*vec2(970.,670.)),vec2(.0671,.00583))));
      float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
      float light=.92+.22*(h-.5)+.68*slope+.15*(grain-.5);
      vec2 p=(uv-.5)*vec2(1.44,-.99);
      float rock=min(length(p-vec2(-.354,-.108))-.127,length(p-vec2(.348,.139))-.11);
      diffuseColor.rgb*=light*(.74+.26*smoothstep(.0,.037,edge))*(.62+.38*smoothstep(-.03,.052,rock));
    `,
    )
  }
  const plane = new T.Mesh(new T.PlaneGeometry(width, depth), mat)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = top
  plane.name = 'raked-sand'
  plane.receiveShadow = true
  site.frame.add(plane)
  return { data, texture }
}

export function sandGarden(site: Site): Tabletop {
  const rake = tray(site)
  const { data, texture } = sandBed(site)
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -top)
  const hit = new T.Vector3(),
    previous = new T.Vector2(),
    cursor = new T.Vector2()
  let drag = false,
    yaw = 0,
    reset = -1,
    hush = 0
  function rest() {
    yaw = 0.93
    rake.position.set(0.214, top + 0.002, -0.328)
    rake.rotation.y = yaw
  }
  rest()
  function place(x: number, z: number, angle: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    // The outside teeth must stay inside the wooden rim, even when turning.
    const limitX = width / 2 - 0.018 - 0.102 * Math.abs(c)
    const limitZ = depth / 2 - 0.018 - 0.102 * Math.abs(s)
    x = T.MathUtils.clamp(x, -limitX, limitX)
    z = T.MathUtils.clamp(z, -limitZ, limitZ)
    let lift = 0
    for (const [u, v, r, h] of rocks) {
      const across = (u - x) * c - (v - z) * s
      const along = (u - x) * s + (v - z) * c
      const distance = Math.hypot(Math.max(0, Math.abs(across) - 0.102), along)
      lift = Math.max(lift, (h + 0.035) * smooth(r + 0.073, r - 0.013, distance))
      const handle = T.MathUtils.clamp(along, 0, 0.36)
      const clearance = h - (0.244 * handle) / 0.36
      lift = Math.max(lift, clearance * smooth(r + 0.052, r * 0.51, Math.hypot(across, along - handle)))
    }
    rake.position.set(x, top + lift + 0.004, z)
    rake.rotation.y = angle
    return 1 - smooth(0.001, 0.017, lift)
  }
  function comb(x: number, z: number, angle: number, pressure: number) {
    const dx = Math.cos(angle),
      dz = -Math.sin(angle)
    const cx = (x + width / 2) * scale,
      cy = (depth / 2 - z) * scale
    for (let j = Math.max(0, Math.floor(cy - 36)); j <= Math.min(rows - 1, cy + 36); j++) {
      for (let i = Math.max(0, Math.floor(cx - 36)); i <= Math.min(cols - 1, cx + 36); i++) {
        const side = ((i - cx) * dx - (j - cy) * dz) / scale
        const forward = ((i - cx) * dz + (j - cy) * dx) / scale
        if (Math.abs(side) > 0.11 || Math.abs(forward) > 0.018) continue
        const influence = smooth(0.018, 0.006, Math.abs(forward)) * smooth(0.11, 0.088, Math.abs(side))
        const h = 128 - 86 * Math.cos((side * 2 * Math.PI) / 0.042)
        const k = j * cols + i
        data[k] = T.MathUtils.lerp(data[k], h, influence * pressure)
      }
    }
  }
  return {
    label: '耙一方白沙',
    exit: '放下木耙',
    focus: 0.69,
    eye: [0, 1.798, 0.984],
    pitch: -0.916,
    minAspect: 1.11,
    hint: '在白沙上拖动木耙，留下五道波纹',
    extra: {
      label: '抚平白沙',
      use() {
        drag = false
        rest()
        reset = 0
        return { kind: 'toast', text: '沙面又平整了', sound: { kind: 'sweep' } }
      },
    },
    cancel() {
      drag = false
    },
    leave: rest,
    gesture(phase, ray) {
      const drawing = drag
      if (phase !== 'move') drag = false
      if (!ray.intersectPlane(plane, hit)) return
      cursor.set(
        T.MathUtils.clamp(hit.x, -width / 2, width / 2),
        T.MathUtils.clamp(hit.z, -depth / 2, depth / 2),
      )
      if (phase === 'start') {
        drag = Math.abs(hit.x) <= width / 2 && Math.abs(hit.z) <= depth / 2
        if (!drag) return
        previous.copy(cursor)
        reset = -1
        place(cursor.x, cursor.y, yaw)
        return
      }
      if (!drawing) return
      const distance = previous.distanceTo(cursor)
      if (distance > 0.001) {
        const direction = Math.atan2(cursor.x - previous.x, cursor.y - previous.y)
        const diff = direction - yaw
        const turn = 0.5 * Math.atan2(Math.sin(2 * diff), Math.cos(2 * diff))
        const n = Math.ceil(distance / 0.006)
        for (let k = 1; k <= n; k++) {
          const x = T.MathUtils.lerp(previous.x, cursor.x, k / n),
            z = T.MathUtils.lerp(previous.y, cursor.y, k / n)
          const angle = yaw + (turn * k) / n
          const pressure = place(x, z, angle)
          if (pressure > 0) comb(rake.position.x, rake.position.z, angle, pressure)
        }
        yaw += turn
        texture.needsUpdate = true
        previous.copy(cursor)
      }
      if (hush <= 0 && distance > 0.002 && rake.position.y < top + 0.016) {
        hush = 0.247
        return { sound: { kind: 'sweep' } }
      }
    },
    update(dt) {
      hush -= dt
      if (reset < 0) return
      const start = Math.floor(reset * rows)
      reset = Math.min(1, reset + dt * 1.68)
      data.fill(128, start * cols, Math.floor(reset * rows) * cols)
      texture.needsUpdate = true
      if (reset === 1) reset = -1
    },
  }
}
