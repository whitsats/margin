import * as T from 'three'
import type { Point } from '../../core/model'

// Flat enough to float on the water, with a raised fold along each of the five veins.
// The outline is mirrored about the midrib; the two halves curl by different amounts.
export function buildMapleLeafGeo() {
  const left: Point[] = [
    [0, 0, -0.041],
    [-0.019, 0.003, -0.03],
    [-0.031, 0.004, -0.034],
    [-0.029, 0.005, -0.027],
    [-0.051, 0.007, -0.026],
    [-0.048, 0.007, -0.02],
    [-0.074, 0.016, -0.013],
    [-0.051, 0.007, -0.006],
    [-0.056, 0.008, 0.001],
    [-0.03, 0.005, 0.001],
    [-0.058, 0.009, 0.016],
    [-0.053, 0.009, 0.02],
    [-0.075, 0.016, 0.035],
    [-0.066, 0.015, 0.035],
    [-0.082, 0.024, 0.058],
    [-0.048, 0.011, 0.045],
    [-0.049, 0.013, 0.055],
    [-0.032, 0.009, 0.036],
    [-0.031, 0.008, 0.045],
    [-0.016, 0.005, 0.023],
    [-0.021, 0.009, 0.053],
    [-0.014, 0.009, 0.048],
    [-0.013, 0.014, 0.074],
    [-0.009, 0.014, 0.067],
    [0, 0.025, 0.104],
  ]
  const pos = [0, 0.007, -0.015]
  const colors = [1.06, 0.96, 0.8]
  const idx: number[] = []
  const n = (left.length - 1) * 2
  for (let i = 0; i < n; i++) {
    const j = i < left.length ? i : n - i
    const [x, y, z] = left[j]
    const vein = j === 6 || j === 14 || j === 24
    pos.push(i === j ? x : -x, i === j ? y : y * 0.62, z)
    colors.push(...(vein ? [1.32, 1.48, 1.11] : [0.87, 0.74, 0.66]))
    idx.push(0, 1 + i, 1 + ((i + 1) % n))
  }
  // Thin tapered petiole.
  const stem = pos.length / 3
  pos.push(-0.0024, 0.002, -0.033, 0.0024, 0.002, -0.033, 0.006, 0.003, -0.089)
  colors.push(0.8, 0.7, 0.5, 0.8, 0.7, 0.5, 0.38, 0.35, 0.25)
  idx.push(stem, stem + 1, stem + 2)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
