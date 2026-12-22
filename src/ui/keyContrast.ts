import type { WebGLRenderer, WebGLRenderTarget } from 'three'

// Keep one ink colour across similar backgrounds. A key over a dark rail
// or a patch of snow can still switch independently of its neighbours.
export function hintLevels(levels: number[]) {
  const sorted = levels.slice().sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median = (sorted[middle] + sorted[Math.ceil(sorted.length / 2) - 1]) / 2
  return levels.map((level) => Math.max(level - 21, Math.min(level + 21, median)))
}

// Read one narrow strip from the resolved sRGB render target. The HUD itself
// never enters the measurement, and a bright glint cannot change all four keys.
export function keyContrast(renderer: WebGLRenderer, row: HTMLElement) {
  const buttons = Array.from(row.querySelectorAll('button'))
  const touch = matchMedia('(pointer: coarse)')
  let next = 0
  let pending = false
  let pixels = new Uint8Array(0)

  return (now: number, target?: WebGLRenderTarget) => {
    if (!target || row.hidden || touch.matches || pending || now < next) return
    next = now + 260
    const rect = row.getBoundingClientRect()
    const sx = target.width / innerWidth,
      sy = target.height / innerHeight
    const x = Math.max(0, Math.floor(rect.left * sx))
    const width = Math.min(target.width, Math.ceil(rect.right * sx)) - x
    const height = Math.min(target.height, Math.max(1, Math.round(8 * sy)))
    const centre = (innerHeight - rect.bottom + rect.height * 0.5) * sy
    const y = Math.max(0, Math.min(target.height - height, Math.round(centre - height * 0.5)))
    if (width < 1 || rect.height < 1) return
    const ranges = buttons.map((button) => {
      const box = button.getBoundingClientRect()
      return [Math.max(0, Math.round(box.left * sx) - x), Math.min(width, Math.round(box.right * sx) - x)]
    })
    const length = 4 * width * height
    if (pixels.length !== length) pixels = new Uint8Array(length)
    pending = true
    renderer
      .readRenderTargetPixelsAsync(target, x, y, width, height, pixels)
      .then(() => {
        const levels = ranges.map(([left, right]) => {
          if (right <= left) return 140
          let sum = 0
          for (let v = 0; v < height; v++)
            for (let u = left; u < right; u++) {
              const j = (v * width + u) * 4
              sum += 0.2126 * pixels[j] + 0.7152 * pixels[j + 1] + 0.0722 * pixels[j + 2]
            }
          return sum / (height * (right - left))
        })
        // Separate thresholds keep the ink steady as surf or branches pass.
        hintLevels(levels).forEach((level, i) => {
          if (level > 155 || level < 127) buttons[i].classList.toggle('dark-ink', level > 155)
        })
      })
      .catch(() => {
        // Let a transient context loss recover. CSS shadows also work unaided.
        next = performance.now() + 5000
      })
      .finally(() => {
        pending = false
      })
  }
}
