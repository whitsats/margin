import * as T from 'three'

function disposeMaterial(material: T.Material) {
  for (const value of Object.values(material)) {
    if (value instanceof T.Texture && !value.userData?.shared) {
      value.dispose()
    }
  }
  if (material instanceof T.ShaderMaterial) {
    for (const uniform of Object.values(material.uniforms)) {
      const value = uniform?.value
      if (value instanceof T.Texture && !value.userData?.shared) {
        value.dispose()
      }
    }
  }
  material.dispose()
}

/** Recursively releases scene-owned GPU resources while keeping shared primitives intact. */
export function disposeScene(scene: T.Scene, extras: (T.BufferGeometry | T.Material | T.Texture)[] = []) {
  const geometries = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  const textures = new Set<T.Texture>()
  for (const extra of extras) {
    if (extra instanceof T.BufferGeometry) geometries.add(extra)
    else if (extra instanceof T.Material) materials.add(extra)
    else textures.add(extra)
  }
  scene.traverse((obj) => {
    if (obj instanceof T.Light) obj.dispose()
    if (obj instanceof T.InstancedMesh) obj.dispose()
    if ('geometry' in obj && obj.geometry instanceof T.BufferGeometry) {
      geometries.add(obj.geometry)
    }
    if ('material' in obj && obj.material) {
      const mat = obj.material
      if (Array.isArray(mat)) {
        for (const item of mat) if (item instanceof T.Material) materials.add(item)
      } else if (mat instanceof T.Material) {
        materials.add(mat)
      }
    }
  })
  for (const g of geometries) if (!g.userData?.shared) g.dispose()
  for (const m of materials) if (!m.userData?.shared) disposeMaterial(m)
  for (const t of textures) if (!t.userData?.shared) t.dispose()
  scene.clear()
  scene.fog = null
  scene.background = null
}
