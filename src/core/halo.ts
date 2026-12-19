import {
  AdditiveBlending,
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  Points,
  PointsMaterial,
} from 'three'

/** Soft radial disc texture shared across additive light halos without external requests. */
function makeHaloTexture() {
  const size = 64
  const rgba = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const r = (Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) * 2) / size
      rgba.set([255, 255, 255, 255 * Math.pow(Math.max(0, 1 - r), 2.8)], 4 * (y * size + x))
    }
  const texture = new DataTexture(rgba, size, size)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.userData.shared = true
  texture.needsUpdate = true
  return texture
}

export const softDisc = makeHaloTexture()

export function haloDots(coords: number[], size: number, color: number, soft = true) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(coords, 3))
  const material = new PointsMaterial({
    color,
    size,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    map: soft ? softDisc : null,
    toneMapped: false,
  })
  return new Points(geometry, material)
}
