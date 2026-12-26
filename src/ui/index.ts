import type { Walker } from '../player'
import { bindStick } from './stick'

export function get<E extends HTMLElement = HTMLElement>(selector: string) {
  return document.querySelector<E>(selector)!
}
let timer: number
export function dismiss() {
  clearTimeout(timer)
  get('#toast').classList.remove('visible')
}
export function announce(message: string, duration = 2100, receipt?: string) {
  const el = get('#toast')
  el.textContent = message
  if (receipt) {
    const line = document.createElement('small')
    line.textContent = receipt
    el.append(line)
  }
  el.classList.add('visible')
  clearTimeout(timer)
  timer = window.setTimeout(dismiss, duration)
}

export function mobileFullscreen() {
  const button = get<HTMLButtonElement>('#fullscreen')
  const label = get('#fullscreen span')
  const root = document.documentElement
  if (!document.fullscreenEnabled || !root.requestFullscreen || !document.exitFullscreen) {
    // A home-screen launch can hide the browser bar even without the Fullscreen API.
    const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
    if (!location.protocol.startsWith('http') || standalone) return
    label.textContent = '全屏说明'
    button.onclick = () =>
      announce('这里无法直接全屏。可在分享或菜单中选择「添加到主屏幕」，再从桌面打开余白。', 5500)
  } else {
    const sync = () => {
      const active = document.fullscreenElement === root
      button.setAttribute('aria-pressed', String(active))
      label.textContent = active ? '退出全屏' : '全屏'
    }
    // Android's back gesture can leave fullscreen without a button click.
    document.addEventListener('fullscreenchange', sync)
    sync()
    button.onclick = async () => {
      button.disabled = true
      try {
        // Request the entire page during the tap so the touch controls and album stay in view.
        if (document.fullscreenElement) await document.exitFullscreen()
        else await root.requestFullscreen({ navigationUI: 'hide' })
      } catch {
        announce(
          document.fullscreenElement ? '无法退出全屏，请使用系统返回手势' : '浏览器未允许全屏，请稍后再试',
        )
      } finally {
        sync()
        button.disabled = false
      }
    }
  }
  button.hidden = false
  return button
}

function setHint(button: HTMLElement, label?: string) {
  if (button.hidden === !!label) button.hidden = !label
  if (label) {
    const text = button.querySelector('span')!
    if (text.textContent !== label) text.textContent = label
  }
}

export function prompt(action?: string, reading?: string) {
  setHint(get('#action'), action)
  setHint(get('#read'), reading)
}

export function controls(
  canvas: HTMLCanvasElement,
  player: Walker,
  active: () => boolean,
  command: (code: string) => void,
  look: (dx: number, dy: number) => void,
  zoom: (delta: number) => void,
  capture: () => void,
  gesture: (phase: 'start' | 'move' | 'end', x: number, y: number) => boolean,
) {
  for (const button of document.querySelectorAll<HTMLButtonElement>('#hud button')) {
    button.onclick = () => command(button.dataset.code!)
    // After a canvas drag some mobile browsers suppress the next synthetic
    // click. Accept a release inside the same button exactly once.
    button.addEventListener('touchend', (e) => {
      if (!player.pastime || !e.cancelable) return
      e.preventDefault()
      const finger = e.changedTouches[0]
      if (button.contains(document.elementFromPoint(finger.clientX, finger.clientY))) button.click()
    }, { passive: false })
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
    playing = false,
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
    playing = gesture('start', x, y)
    distance = 0
  }
  canvas.onpointermove = (e) => {
    if (!active() || drag !== e.pointerId) return
    if (playing) {
      gesture('move', e.clientX, e.clientY)
      return
    }
    const dx = e.clientX - x,
      dy = e.clientY - y
    distance += Math.abs(dx) + Math.abs(dy)
    look(dx * 1.6, dy * 1.6)
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointerup = (e) => {
    if (drag !== e.pointerId) return
    if (active()) {
      if (playing) gesture('end', e.clientX, e.clientY)
      else if (distance < 6) capture()
    }
    drag = undefined
    playing = false
  }
  const resetStick = bindStick(get('#stick'), player, active)
  function resetDrag() {
    if (playing) player.pastime?.cancel()
    drag = undefined
    playing = false
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e: PointerEvent) => {
    if (e.pointerId === drag) resetDrag()
  }

  return () => {
    resetStick()
    resetDrag()
  }
}
