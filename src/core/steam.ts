import * as T from 'three'
import { softDisc } from './halo'
import type { Point } from './model'

// All thin wisps share one point cloud, including their fade as they cool.
export function steam(scene: T.Object3D, sources: Point[], height = 0.29) {
  const n = 22
  const geometry = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(n * sources.length * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(n * sources.length * 4), 4)
  geometry.setAttribute('position', coords)
  geometry.setAttribute('color', colors)
  const mat = new T.PointsMaterial({
    map: softDisc,
    vertexColors: true,
    color: 0xffedd6,
    size: height * 0.61,
    transparent: true,
    depthWrite: false,
  })
  const points = new T.Points(geometry, mat)
  points.frustumCulled = false
  points.name = 'steam'
  scene.add(points)
  return (time: number, active = true) => {
    points.visible = active
    if (!active) return
    sources.forEach(([x, y, z], i) => {
      for (let j = 0; j < n; j++) {
        const k = i * n + j
        const t = (j / n + time * 0.374 + i * 0.367) % 1
        const phase = i * 4 + t * 9 - time * 2.3
        coords.setXYZ(
          k,
          x + height * t * (0.11 + 0.17 * Math.sin(phase)),
          y + t * height,
          z + height * t * 0.082 * Math.cos(phase * 1.3),
        )
        colors.setXYZW(k, 1, 1, 1, 0.123 * (1 - t) * Math.min(1, t * 8))
      }
    })
    coords.needsUpdate = colors.needsUpdate = true
  }
}
