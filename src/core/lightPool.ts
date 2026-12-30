import * as T from 'three'

interface VirtualLight {
  light: T.PointLight
  anchor: T.Object3D
  parented: boolean
  worldPos: T.Vector3
  score: number
  fade: number
}

/**
 * Keeps the active WebGL NUM_POINT_LIGHTS constant and small (e.g. 5-6) even in
 * valleys with 10-16 local lamps, avoiding both 16-light per-pixel fragment loops
 * and dynamic shader recompilation. Existing scene code continues mutating its
 * original PointLight instances seamlessly.
 */
export function poolPointLights(scene: T.Scene, maxLights: number) {
  const sources: T.PointLight[] = []
  scene.traverse((obj) => {
    if (obj instanceof T.PointLight && !obj.castShadow) sources.push(obj)
  })
  if (sources.length <= maxLights) {
    return {
      update(_eye: T.Vector3) {},
      dispose() {},
    }
  }

  const virtuals: VirtualLight[] = sources.map((light) => {
    const parent = light.parent ?? scene
    const anchor = new T.Object3D()
    anchor.name = light.name
    anchor.position.copy(light.position)
    parent.add(anchor)
    parent.remove(light)
    return {
      light,
      anchor,
      parented: parent !== scene,
      worldPos: light.position.clone(),
      score: 0,
      fade: 1,
    }
  })

  const pool = Array.from({ length: maxLights }, (_, i) => {
    const p = new T.PointLight(0xffffff, 0, 1, 2)
    p.name = `pooled-light-${i}`
    scene.add(p)
    return p
  })

  const order = virtuals.slice()

  return {
    update(eye: T.Vector3) {
      for (const v of virtuals) {
        if (v.parented) {
          v.anchor.updateWorldMatrix(true, false)
          v.worldPos.setFromMatrixPosition(v.anchor.matrixWorld)
        } else {
          v.worldPos.copy(v.anchor.position)
        }
        const intensity = v.light.intensity
        if (intensity <= 0.001) {
          v.score = 0
          v.fade = 0
          continue
        }
        const dist = eye.distanceTo(v.worldPos)
        const reach = v.light.distance > 0 ? v.light.distance : 25
        const fadeOut = reach + 34
        if (dist >= fadeOut) {
          v.score = 0
          v.fade = 0
          continue
        }
        v.fade = dist > reach + 18 ? 1 - (dist - (reach + 18)) / 16 : 1
        const excess = Math.max(0, dist - reach * 0.72)
        v.score = (intensity * v.fade) / (1 + excess * excess * 0.14)
      }
      order.sort((a, b) => b.score - a.score)
      for (let i = 0; i < maxLights; i++) {
        const slot = pool[i]
        const src = order[i]
        if (!src || src.score <= 0) {
          slot.intensity = 0
          continue
        }
        slot.position.copy(src.worldPos)
        slot.color.copy(src.light.color)
        slot.intensity = src.light.intensity * src.fade
        slot.distance = src.light.distance
        slot.decay = src.light.decay
      }
    },
    dispose() {
      for (const v of virtuals) v.light.dispose()
    },
  }
}
