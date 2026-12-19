import type { Walker } from '../player'

export function get<E extends HTMLElement = HTMLElement>(selector: string) {
  return document.querySelector<E>(selector)!
}
let timer: number
export function dismiss() {
  clearTimeout(timer)
  get('#toast').classList.remove('visible')
}
export function announce(message: string) {
  const el = get('#toast')
  el.textContent = message
  el.classList.add('visible')
  clearTimeout(timer)
  timer = window.setTimeout(dismiss, 2100)
}
export function prompt(label?: string) {
  const button = get('#action')
  if (button.hidden === !!label) button.hidden = !label
  const text = get('#action span')
  if (label && text.textContent !== label) text.textContent = label
}

export function controls(
  canvas: HTMLCanvasElement,
  player: Walker,
  active: () => boolean,
  command: (code: string) => void,
  look: (dx: number, dy: number) => void,
  zoom: (delta: number) => void,
  capture: () => void,
) {
  for (const button of document.querySelectorAll<HTMLButtonElement>('#hud button')) {
    button.onclick = () => command(button.dataset.code!)
  }
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (!event.repeat) command(event.code)
    if (active() && event.code === 'Space') event.preventDefault()
  })
  window.addEventListener('keyup', (e) => player.keys.delete(e.code))
  document.addEventListener('mousemove', (event) => {
    if (active() && document.pointerLockElement === canvas) look(event.movementX, event.movementY)
  })
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (!active()) return
      event.preventDefault()
      zoom(Math.sign(event.deltaY) * 3.5)
    },
    { passive: false },
  )

  // A drag also works when the browser or the embed doesn't grant pointer lock.
  let drag: number | undefined,
    x = 0,
    y = 0,
    distance = 0
  canvas.onpointerdown = (e) => {
    if (!active() || e.button !== 0) return
    if (document.pointerLockElement === canvas) {
      capture()
      return
    }
    if (drag !== undefined) return
    canvas.setPointerCapture(e.pointerId)
    drag = e.pointerId
    x = e.clientX
    y = e.clientY
    distance = 0
  }
  canvas.onpointermove = (e) => {
    if (!active() || drag !== e.pointerId) return
    const dx = e.clientX - x,
      dy = e.clientY - y
    distance += Math.abs(dx) + Math.abs(dy)
    look(dx * 1.6, dy * 1.6)
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointerup = (e) => {
    if (drag === e.pointerId && distance < 6 && active()) capture()
    drag = undefined
  }
  canvas.onpointercancel = () => {
    drag = undefined
  }

  const pad = get('#stick'),
    nub = get('#stick i')
  const move = (e: PointerEvent) => {
    if (!pad.hasPointerCapture(e.pointerId) || !active() || player.mode === 'telescope') return
    if (player.mode === 'sit') player.stand()
    const { left, top, width } = pad.getBoundingClientRect()
    const dx = e.clientX - left - width / 2,
      dy = e.clientY - top - width / 2
    const radius = Math.hypot(dx, dy)
    if (radius > 48) player.keys.add('ShiftRight')
    else player.keys.delete('ShiftRight')
    player.moveX = dx / Math.max(radius, 32)
    player.moveY = -dy / Math.max(radius, 32)
    nub.style.transform = 'translate(' + player.moveX * 28 + 'px,' + -player.moveY * 28 + 'px)'
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    move(e)
  }
  pad.onpointermove = move
  pad.onlostpointercapture = () => {
    player.moveX = player.moveY = 0
    player.keys.delete('ShiftRight')
    nub.style.transform = ''
  }
}
