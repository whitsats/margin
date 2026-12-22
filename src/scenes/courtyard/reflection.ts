import * as T from 'three'

// The large canopy silhouettes are enough in a moving reflection. Keep the
// near-leaf buffers, individual grass blades and underwater objects out of it.
const reflectionLayer = 1
export function pondMirror(height: number) {
  const target = new T.WebGLRenderTarget(512, 512, {
    colorSpace: T.SRGBColorSpace,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  // The framebuffer owns its attachment. Scene disposal releases the pair together.
  target.texture.userData.shared = true
  const reflected = new T.PerspectiveCamera()
  reflected.layers.set(reflectionLayer)
  const projection = new T.Matrix4()
  const strength = { value: 0 }
  const surface = new T.Plane(new T.Vector3(0, 1, 0), -height + 0.012)
  const plane = new T.Plane()
  const clip = new T.Vector4()
  const q = new T.Vector4()
  const eye = new T.Vector3()
  const look = new T.Vector3()
  const previousEye = new T.Vector3()
  const previousLook = new T.Vector3()
  let lastTime = -Infinity
  let lastFov = 0
  let lastAspect = 0
  let initialized = false

  function attach(pond: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>, clock: { value: number }) {
    pond.material.addEventListener('dispose', () => target.dispose())
    pond.onBeforeRender = (renderer, scene, camera) => {
      if (!(camera instanceof T.PerspectiveCamera) || camera === reflected) return
      eye.setFromMatrixPosition(camera.matrixWorld)
      const distance = Math.hypot(eye.x, eye.z + 2.5)
      strength.value =
        (1 - T.MathUtils.smoothstep(distance, 17, 30)) * T.MathUtils.smoothstep(eye.y - height, 0.02, 0.24)
      if (!strength.value) return

      // Reproject the last reflected image in world space between updates.
      // When standing still only the wind and light need refreshing.
      camera.getWorldDirection(look)
      if (
        Math.abs(clock.value - lastTime) < 0.11 &&
        previousEye.distanceToSquared(eye) < 0.0025 &&
        previousLook.dot(look) > 0.995 &&
        camera.fov === lastFov &&
        camera.aspect === lastAspect
      )
        return
      if (!initialized) {
        scene.traverse((object) => {
          if (
            object === pond ||
            object instanceof T.InstancedMesh ||
            object.name === 'koi' ||
            object.name === 'water-plants'
          )
            return
          if (object instanceof T.Light || object instanceof T.Mesh || object instanceof T.Points)
            object.layers.enable(reflectionLayer)
        })
        initialized = true
      }
      previousEye.copy(eye)
      previousLook.copy(look)
      lastTime = clock.value
      lastFov = camera.fov
      lastAspect = camera.aspect

      reflected.position.copy(eye)
      reflected.position.y = 2 * height - eye.y
      reflected.up.setFromMatrixColumn(camera.matrixWorld, 1)
      reflected.up.y *= -1
      look.y *= -1
      reflected.lookAt(look.add(reflected.position))
      reflected.aspect = camera.aspect
      reflected.fov =
        2 * T.MathUtils.radToDeg(Math.atan(1.09 * Math.tan(T.MathUtils.degToRad(camera.getEffectiveFOV()) * 0.5)))
      reflected.updateProjectionMatrix()
      reflected.updateMatrixWorld()

      // Move the near clip plane onto the pond. Nothing under the water
      // (including the sloping bed) should obscure the reflected bridge.
      plane.copy(surface).applyMatrix4(reflected.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      q.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(reflected.projectionMatrixInverse)
      const divisor = clip.dot(q)
      if (divisor <= 0.001) {
        strength.value = 0
        lastTime = -Infinity
        return
      }
      clip.multiplyScalar(2 / divisor)
      const p = reflected.projectionMatrix.elements
      p[2] = clip.x
      p[6] = clip.y
      p[10] = clip.z + 1
      p[14] = clip.w
      reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert()
      projection.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)

      const previous = renderer.getRenderTarget()
      const shadows = renderer.shadowMap.autoUpdate
      const dirty = renderer.shadowMap.needsUpdate
      try {
        renderer.shadowMap.autoUpdate = false
        renderer.shadowMap.needsUpdate = false
        renderer.setRenderTarget(target)
        renderer.render(scene, reflected)
      } finally {
        renderer.setRenderTarget(previous)
        renderer.shadowMap.autoUpdate = shadows
        renderer.shadowMap.needsUpdate = dirty
      }
    }
  }
  return {
    attach,
    uniforms: {
      reflectedGarden: { value: target.texture },
      mirrorMatrix: { value: projection },
      mirrorStrength: strength,
    },
  }
}
