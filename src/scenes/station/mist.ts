import * as T from 'three'
import type { InteractionList } from '../../core/interact'
import type { Pastime } from '../../core/scene'
import { inWaitingRoom } from './terrain'

export const windowPoint = new T.Vector3(-2.46, 4.49, -5.35)
const width = 1.68,
  height = 1.04
const cols = 504,
  rows = 312

// Red holds the amount wiped away. A segment brush keeps fast finger strokes
// continuous without depending on pointer event frequency or a DOM canvas.
function condensation() {
  const mask = new Uint8Array(cols * rows)
  const texture = new T.DataTexture(mask, cols, rows, T.RedFormat)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  let previous: T.Vector2 | undefined
  let rest = 0,
    damp = 0,
    dirty = false,
    breath = false

  function wipe(u: number, v: number) {
    const point = new T.Vector2(u * cols, v * rows)
    const a = previous ?? point
    previous = point
    const n = Math.max(1, Math.ceil(a.distanceTo(point) / 4))
    for (let i = 1; i <= n; i++) {
      const x = T.MathUtils.lerp(a.x, point.x, i / n)
      const y = T.MathUtils.lerp(a.y, point.y, i / n)
      for (let j = Math.max(0, Math.floor(y - 10)); j < Math.min(rows, y + 10); j++) {
        for (let k = Math.max(0, Math.floor(x - 10)); k < Math.min(cols, x + 10); k++) {
          const d = (x - k) ** 2 + (y - j) ** 2
          const index = j * cols + k
          mask[index] = Math.max(mask[index], 255 * (1 - T.MathUtils.smoothstep(d, 37, 100)))
        }
      }
    }
    dirty = texture.needsUpdate = true
    rest = 4
    breath = false
  }
  function update(dt: number) {
    if (!dirty) return
    rest -= dt
    if (rest > 0) return
    damp += dt * (breath ? 430 : 19)
    if (damp < 2) return
    const fade = Math.floor(damp)
    damp -= fade
    dirty = false
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue
      mask[i] = Math.max(0, mask[i] - fade)
      if (mask[i]) dirty = true
    }
    texture.needsUpdate = true
  }
  return {
    texture,
    wipe,
    update,
    lift() {
      previous = undefined
    },
    fog() {
      previous = undefined
      rest = 0
      breath = true
    },
  }
}

export function buildMistedWindow(scene: T.Scene, interactions: InteractionList) {
  const mist = condensation()
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { wiped: { value: mist.texture }, night: { value: 0 }, warmth: { value: 1 } },
    vertexShader: `
      varying vec2 pane;
      void main() {
        pane = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D wiped;
      uniform float night, warmth;
      varying vec2 pane;
      float hash(vec2 p) { return fract(52.982 * fract(dot(p, vec2(.06711, .005837)))); }
      void main() {
        vec2 uv = pane;
        vec2 p = uv * vec2(1.615, 1.);
        vec2 edge = min(uv, 1. - uv);
        float rim = 1. - smoothstep(.0, .18, min(edge.x * 1.615, edge.y));
        float grain = hash(floor(p * 730.));
        float film = .69 + .2*rim + .08*(grain-.5) + .024*sin(uv.x*26.+sin(uv.y*18.));
        vec3 tint = mix(vec3(.79,.85,.86), vec3(.36,.53,.65), night);
        tint += vec3(.24,.11,.028)*warmth*pow(1.-uv.x, 3.)*(1.-uv.y);
        // Tiny water beads catch a bright edge under the platform lamps.
        vec2 cell = p * vec2(61., 48.);
        float seed = hash(floor(cell));
        vec2 q = fract(cell) - .24 - .5 * vec2(seed, hash(floor(cell)+3.));
        float d = length(q) / (.042 + .11*seed);
        float bead = (1. - smoothstep(.47,1.,d)) * smoothstep(.38,.9,seed);
        tint += bead * (q.y < -.015 ? .28 : -.135);
        float finger = texture2D(wiped,uv).r;
        float lip = texture2D(wiped,uv+vec2(0.,.006)).r - finger;
        tint += vec3(.52,.68,.74)*lip;
        gl_FragColor = vec4(tint, .028 + film * (1.-finger));
        #include <colorspace_fragment>
      }`,
  })
  const glass = new T.Mesh(new T.PlaneGeometry(width, height), material)
  glass.name = 'platform-condensation'
  glass.position.copy(windowPoint)
  glass.rotation.y = -Math.PI / 2
  glass.renderOrder = 10
  scene.add(glass)
  const pane = new T.Plane(new T.Vector3(-1, 0, 0), windowPoint.x)
  const hit = new T.Vector3()
  let drawing = false,
    touched = false
  const pastime: Pastime = {
    hint: '在雾窗上拖动画画，等雾慢慢回来',
    cancel() {
      drawing = false
      mist.lift()
    },
    gesture(phase, ray) {
      if (phase === 'start') {
        drawing = true
        touched = false
        mist.lift()
      }
      if (!drawing) return
      if (phase === 'end') drawing = false
      if (!ray.intersectPlane(pane, hit)) return
      const u = (hit.z - windowPoint.z) / width + 0.5
      const v = (hit.y - windowPoint.y) / height + 0.5
      if (u < 0 || u > 1 || v < 0 || v > 1) return mist.lift()
      mist.wipe(u, v)
      if (touched) return
      touched = true
      return { stamp: 'mist', sound: { kind: 'mist' } }
    },
  }
  interactions.add({
    point: windowPoint,
    radius: 0.76,
    range: 3.15,
    when: (eye) => inWaitingRoom(eye.x, eye.z),
    label: () => '在雾窗上画画',
    use: () => ({
      kind: 'sit',
      eye: new T.Vector3(-3.49, windowPoint.y, windowPoint.z),
      yaw: -Math.PI / 2,
      pitch: 0,
      rest: {
        posture: 'standing',
        exitLabel: '离开窗边',
        pastime,
        extra: {
          label: '哈一口气',
          use: () => {
            mist.fog()
            return { kind: 'toast', text: '玻璃上又蒙了一层薄雾', sound: { kind: 'mist' } }
          },
        },
      },
    }),
  })
  return (dt: number, night: number, lit: boolean) => {
    mist.update(dt)
    material.uniforms.night.value = night
    material.uniforms.warmth.value = T.MathUtils.damp(material.uniforms.warmth.value, lit ? 1 : 0, 3, dt)
  }
}
