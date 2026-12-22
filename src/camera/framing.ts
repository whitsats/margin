import type { PerspectiveCamera } from 'three'

// A fixed 67° vertical lens goes past 120° horizontally on a phone with
// the browser bar visible. Keep the real aspect and crop about the centre
// once the horizontal view reaches that of a 3:2 frame (about 90°).
export function fitViewport(camera: PerspectiveCamera, width: number, height: number, touch: boolean) {
  camera.aspect = width / height
  camera.zoom = touch ? Math.max(1, camera.aspect / 1.5) : 1
  camera.updateProjectionMatrix()
}

// Telescope framing is measured against the inscribed circle, independent
// of the crop used when walking. Convert its vertical angle back to lens FOV.
export function scopeLens(vertical: number, zoom: number) {
  return zoom === 1 ? vertical : (360 / Math.PI) * Math.atan(zoom * Math.tan((vertical * Math.PI) / 360))
}
