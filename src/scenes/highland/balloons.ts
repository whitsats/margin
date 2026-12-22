import { staged } from '../../core/scene'
import * as T from 'three'
import { Model, iron } from '../../core/model'
import { basket } from './passengers'

// The canopy is sewn from twelve bulging panels. Each shares the same
// profile, including the narrow neck above the burner and the crown vent.
function envelope(red: number, accent: number) {
  const profile = [
    [0.78, -6.3],
    [1.02, -5.67],
    [1.68, -4.9],
    [2.42, -4.05],
    [3.02, -3.18],
    [3.55, -2.18],
    [3.89, -1.08],
    [4.03, 0],
    [3.94, 1.03],
    [3.59, 2],
    [2.96, 2.85],
    [2.08, 3.48],
    [1.1, 3.8],
    [0.06, 3.91],
  ]
  const colors: number[] = [],
    pos: number[] = [],
    index: number[] = []
  const panels = 12,
    subdivisions = 6
  const shade = new T.Color()
  for (let i = 0; i < panels; i++) {
    for (let j = 0; j < profile.length - 1; j++) {
      const base = pos.length / 3
      for (let h = 0; h < 2; h++) {
        const [radius, y] = profile[j + h]
        for (let k = 0; k <= subdivisions; k++) {
          const u = k / subdivisions
          const a = ((i + u) * 2 * Math.PI) / panels
          const seam = Math.sin(u * Math.PI)
          const r = radius * (0.96 + 0.04 * seam)
          pos.push(r * Math.sin(a), y, r * Math.cos(a))
          const tint = j === 1 || j === 10 ? accent : j === 0 || j === 12 || i % 2 === 0 ? red : 0xffebbc
          shade.set(tint).multiplyScalar((0.78 + 0.22 * seam) * (0.84 + (0.18 * y) / 4))
          colors.push(shade.r, shade.g, shade.b)
          if (h || k === subdivisions) continue
          const p = base + k,
            q = p + subdivisions + 1
          index.push(p, p + 1, q, q, p + 1, q + 1)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xf27730 }))
}

function* balloon(
  scene: T.Scene,
  x: number,
  y: number,
  z: number,
  scale: number,
  phase: number,
  paint: number,
  band: number,
) {
  const canopy = envelope(paint, band)
  canopy.name = 'balloon-envelope'
  canopy.scale.setScalar(scale)
  const rig = new Model(true)
  rig.tube(paint, [0, 3.89, 0], 0.46, 0.54, 0.08, 24)
  rig.tube(iron, [0, -6.31, 0], 0.8, 0.78, 0.095, 18)
  rig.build(canopy, false)
  yield
  const cabin = yield* basket(canopy, phase > 1)
  scene.add(canopy)
  const update = (time: number, night: number) => {
    const drift = time * 0.032 + phase
    canopy.position.set(x + 10 * Math.sin(drift), y + 2.8 * Math.sin(drift * 1.68), z + 6 * Math.cos(drift))
    canopy.rotation.set(0.018 * Math.sin(time * 0.31 + phase), drift * 0.32, 0.025 * Math.sin(time * 0.28 + phase))
    const pulse = Math.max(0, Math.sin(time * 0.74 + phase)) ** 6
    canopy.material.emissiveIntensity = 0.022 + night * (0.09 + 0.21 * pulse)
    cabin.update(time, pulse)
  }
  return { update, point: cabin.point, closeup: cabin.closeup, position: canopy.position }
}

export const balloonFlight = staged(launchBalloons)

function* launchBalloons(scene: T.Scene) {
  const near = yield* balloon(scene, -29, 53, -68, 1.05, 0.52, 0xcc4631, 0xe9a63c)
  yield
  const far = yield* balloon(scene, 29, 64, -93, 0.84, 2.75, 0x398286, 0xb85b36)
  function update(time: number, night: number) {
    far.update(time, night)
    near.update(time, night)
  }
  update(0, 0)
  return { near, far, update }
}
