import type { Walker } from '../player'

const deadZone = 6
const fullTilt = 38
const tapDuration = 230
const doubleTapGap = 320

/** One thumb owns the stick. A normal drag has the full range from still to walking. */
export function bindStick(pad: HTMLElement, player: Walker, active: () => boolean) {
  const nub = pad.querySelector('i')!
  let thumb: number | undefined
  let x = 0,
    y = 0
  let lastTap = -Infinity
  let tapStarted = -Infinity
  let run = false

  function reset() {
    thumb = undefined
    lastTap = -Infinity
    tapStarted = -Infinity
    run = false
    player.moveX = player.moveY = 0
    player.stickRunning = false
    nub.style.transform = ''
    pad.classList.remove('running')
  }

  function move(e: PointerEvent) {
    if (thumb !== e.pointerId) return
    if (!active() || player.mode === 'telescope') return reset()
    const dx = e.clientX - x
    const dy = e.clientY - y
    const radius = Math.hypot(dx, dy)
    const amount = Math.min(1, Math.max(0, (radius - deadZone) / (fullTilt - deadZone)))
    if (amount > 0) {
      tapStarted = -Infinity
      if (player.mode === 'sit') player.stand()
    }
    const scale = amount / Math.max(radius, 1)
    player.moveX = dx * scale
    player.moveY = -dy * scale
    player.stickRunning = run && amount > 0
    pad.classList.toggle('running', player.stickRunning)
    nub.style.transform = `translate(${player.moveX * 28}px, ${-player.moveY * 28}px)`
  }

  pad.onpointerdown = (e) => {
    if (thumb !== undefined || !active() || player.mode === 'telescope' || e.button !== 0) return
    pad.setPointerCapture(e.pointerId)
    thumb = e.pointerId
    const { left, top, width, height } = pad.getBoundingClientRect()
    x = left + width / 2
    y = top + height / 2
    // Landing anywhere on the thumb cap starts at rest. Pressing the outer ring
    // still walks in that direction immediately, even for a short step.
    const centered = Math.hypot(e.clientX - x, e.clientY - y) <= nub.offsetWidth / 2
    if (centered) {
      x = e.clientX
      y = e.clientY
    }
    run = centered && e.timeStamp - lastTap <= doubleTapGap
    tapStarted = centered && !run ? e.timeStamp : -Infinity
    lastTap = -Infinity
    move(e)
  }
  pad.onpointermove = move
  pad.onpointerup = (e) => {
    if (thumb !== e.pointerId) return
    const tapped = e.timeStamp - tapStarted <= tapDuration && Math.hypot(e.clientX - x, e.clientY - y) <= deadZone
    reset()
    if (tapped) lastTap = e.timeStamp
  }
  pad.onpointercancel = pad.onlostpointercapture = (e) => {
    if (thumb === e.pointerId) reset()
  }
  return reset
}
