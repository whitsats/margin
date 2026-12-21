import { smooth } from './shapes'

// Leave a cell for slope sampling inside the last row of rendered triangles.
export const terrainEdge = 116
export const withinTerrain = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < terrainEdge - 1

// The two valleys close behind the last stand of trees. Keep the same contour
// for the mesh, slope tests and the outer limit, including the flat rail bed.
function ridgeDistance(x: number, z: number) {
  return Math.hypot(x, z) + 2.6 * Math.sin(x * 0.093) + 2 * Math.cos(z * 0.114)
}

export const valleyRim = (x: number, z: number) => 18 * smooth(86, 96, ridgeDistance(x, z))
export const inValley = (x: number, z: number) => ridgeDistance(x, z) < 93
