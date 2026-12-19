import * as T from 'three'
import { Soundscape } from './audio'
import { FilmCamera } from './camera'
import type { SceneDescriptor, SceneInstance } from './core/scene'
import { Walker } from './player'
import { findScene, scenes } from './scenes'
import { announce, controls, dismiss, get, prompt } from './ui'

type Screen = 'intro' | 'walk' | 'album' | 'pause' | 'note'
const canvas = get<HTMLCanvasElement>('#island')
const enter = get<HTMLButtonElement>('#enter')
const veil = get('#veil')
const placesNav = get('#places')
const pausePlaces = get('#pause-places')
const subtitleEl = get('#subtitle')
const returnBtn = get<HTMLButtonElement>('#return')
const pauseTitle = get('#pause-title')
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const touch = matchMedia('(pointer:coarse)').matches

function readInitialScene(): SceneDescriptor {
  const params = new URLSearchParams(location.search)
  return findScene(params.get('scene'))
}

function updateUrlScene(id: string) {
  try {
    const url = new URL(location.href)
    if (id === scenes[0].id) url.searchParams.delete('scene')
    else url.searchParams.set('scene', id)
    history.replaceState(null, '', url)
  } catch {
    // Sandboxed or non-http origins may reject history updates.
  }
}

function start() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(67, innerWidth / innerHeight, 0.045, 630)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false

  const audio = new Soundscape()
  let currentDescriptor = readInitialScene()
  let activeScene: SceneInstance = currentDescriptor.create(scene)
  audio.setAmbient(activeScene.ambient)

  const player = new Walker(camera, activeScene.terrain, (s, r) => audio.step(s, r))
  const direction = new T.Vector3()
  const film = new FilmCamera(
    canvas,
    announce,
    () => show('walk'),
    (key) => {
      command(key === '+' ? 'Equal' : key === '-' ? 'Minus' : 'Key' + key)
    },
  )

  let screen: Screen = 'intro'
  let photo = false,
    muted = false,
    shutter = false,
    exposing = false,
    dragHint = false,
    switching = false
  let filmFov = 57,
    scopeFov = 34,
    clock = 0
  let movingShadowsUntil = 0,
    changed = true
  const shadowAnchor = new T.Vector3()
  let ignoreUnlockUntil = 0

  const isWalking = () => screen === 'walk'
  const telescope = () => player.mode === 'telescope'
  const target = () => activeScene.target(camera.position, camera.getWorldDirection(direction))
  const unlock = () => {
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }

  function syncSceneMeta() {
    film.setSceneName(currentDescriptor.name)
    subtitleEl.textContent = currentDescriptor.subtitle
    returnBtn.textContent = currentDescriptor.returnLabel
    pauseTitle.textContent = currentDescriptor.name
    document.body.style.background = currentDescriptor.background
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (metaTheme) metaTheme.content = currentDescriptor.themeColor
    for (const container of [placesNav, pausePlaces]) {
      for (const btn of container.querySelectorAll<HTMLButtonElement>('button')) {
        btn.setAttribute('aria-pressed', String(btn.dataset.scene === currentDescriptor.id))
      }
    }
  }

  function mountPlaceButtons() {
    placesNav.replaceChildren()
    pausePlaces.replaceChildren()
    if (scenes.length <= 1) {
      placesNav.hidden = true
      pausePlaces.hidden = true
      return
    }
    placesNav.hidden = false
    pausePlaces.hidden = false
    for (const desc of scenes) {
      const coverBtn = document.createElement('button')
      coverBtn.type = 'button'
      coverBtn.dataset.scene = desc.id
      coverBtn.textContent = desc.name
      coverBtn.onclick = () => switchScene(desc, false)
      placesNav.append(coverBtn)

      const pauseBtn = document.createElement('button')
      pauseBtn.type = 'button'
      pauseBtn.dataset.scene = desc.id
      pauseBtn.textContent = desc.name
      pauseBtn.onclick = () => switchScene(desc, true)
      pausePlaces.append(pauseBtn)
    }
  }

  function applySceneSwap(desc: SceneDescriptor, enterWalk: boolean) {
    activeScene.dispose()
    currentDescriptor = desc
    activeScene = desc.create(scene)
    audio.setAmbient(activeScene.ambient)
    player.setTerrain(activeScene.terrain)
    photo = false
    shutter = false
    scopeFov = 34
    filmFov = 57
    movingShadowsUntil = clock + 1.5
    changed = true
    updateUrlScene(desc.id)
    syncSceneMeta()
    if (enterWalk) {
      show('walk')
      announce(`已抵达 · ${desc.name}`)
    } else {
      renderer.shadowMap.needsUpdate = true
    }
  }

  function switchScene(desc: SceneDescriptor, enterWalk: boolean) {
    if (switching) return
    if (desc.id === currentDescriptor.id) {
      if (enterWalk) show('walk')
      return
    }
    if (reduced) {
      applySceneSwap(desc, enterWalk)
      return
    }
    switching = true
    veil.classList.add('active')
    window.setTimeout(() => {
      try {
        applySceneSwap(desc, enterWalk)
      } finally {
        requestAnimationFrame(() => {
          veil.classList.remove('active')
          switching = false
        })
      }
    }, 220)
  }

  function lock() {
    if (touch || document.pointerLockElement === canvas) return
    const fallback = () => {
      if (!dragHint && isWalking()) announce('按住鼠标拖动视角')
      dragHint = true
    }
    try {
      if (!canvas.requestPointerLock) {
        fallback()
        return
      }
      canvas.requestPointerLock()?.catch(fallback)
    } catch {
      fallback()
    }
  }
  const hud = () => {
    dismiss()
    get('#hud').hidden = !isWalking() || photo
    get('#keys').hidden = telescope()
    get('#stick').hidden = telescope()
    get('#scope').hidden = !telescope()
    film.setActive(photo && isWalking())
    prompt()
  }
  function show(next: Screen) {
    const previous = screen
    screen = next
    player.clear()
    shutter = false
    if (previous === 'intro') {
      get('#intro').classList.add('leaving')
      window.setTimeout(() => (get('#intro').hidden = true), 660)
    }
    get('#pause').hidden = screen !== 'pause'
    get('#paper').hidden = screen !== 'note'
    if (previous === 'album' || next === 'album') film.setAlbum(next === 'album')
    hud()
    if (isWalking()) {
      audio.unlock()
      lock()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    } else {
      unlock()
    }
    audio.setPaused(screen === 'pause')
  }
  function exitScope() {
    player.stand()
    hud()
  }
  function zoom(delta: number) {
    if (!isWalking()) return
    if (telescope()) scopeFov = T.MathUtils.clamp(scopeFov + delta * 0.72, 9, 52)
    if (photo) filmFov = T.MathUtils.clamp(filmFov + delta, 24, 78)
  }
  function shoot() {
    if (isWalking() && photo && !exposing) shutter = true
  }
  function use() {
    if (player.mode !== 'walk') {
      exitScope()
      return
    }
    const a = target()?.use()
    if (!a) return
    if (a.kind === 'note') {
      get('#fold span').textContent = a.text
      show('note')
    } else if (a.kind === 'toast') {
      if (a.sound) audio.play(a.sound)
      announce(a.text)
      movingShadowsUntil = clock + 0.85
    } else {
      scopeFov = 34
      player.pose(a.kind, a.eye, a.yaw, a.pitch)
      hud()
    }
  }
  function command(code: string) {
    const esc = code === 'Escape'
    if (screen === 'intro') return
    if (screen === 'album') {
      if (code === 'KeyP' || (esc && !film.handleEscape())) show('walk')
      return
    }
    if (screen === 'note') {
      if (esc || code === 'KeyE') show('walk')
      return
    }
    if (screen === 'pause') {
      if (esc) show('walk')
      return
    }
    if (esc) {
      if (telescope()) {
        ignoreUnlockUntil = performance.now() + 250
        exitScope()
      } else show('pause')
      return
    }
    if (code === 'KeyP') {
      show('album')
      return
    }
    if (code === 'KeyE' && !photo) {
      use()
      return
    }
    if (code === 'KeyT') {
      announce(activeScene.cycleWeather())
      movingShadowsUntil = clock + 5
    }
    if (code === 'Equal') zoom(-4)
    if (code === 'Minus') zoom(4)
    if (telescope()) return
    if (code === 'KeyC') {
      photo = !photo
      hud()
      if (!photo) shutter = false
    }
    if (photo && code === 'KeyQ') film.nextFilter()
    if (code === 'KeyF') shoot()
    if (code === 'Space') player.jump()
    if (['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      if (player.mode === 'sit' && code.startsWith('Key')) player.stand()
      player.keys.add(code)
    }
  }

  mountPlaceButtons()
  syncSceneMeta()

  enter.onclick = () => {
    show('walk')
    if (!dragHint) announce(touch ? '左侧移动，右侧滑动环顾' : 'WASD 漫步　·　移动鼠标环顾')
  }
  get('#resume').onclick = () => show('walk')
  returnBtn.onclick = () => {
    player.reset()
    photo = false
    show('walk')
  }
  get('#mute').onclick = () => {
    muted = !muted
    audio.setMuted(muted)
    get('#mute').textContent = muted ? '声音关' : '声音开'
  }
  get('#fold').onclick = () => show('walk')

  controls(
    canvas,
    player,
    isWalking,
    command,
    (x, y) => {
      const k = telescope() ? scopeFov / 35 : photo ? filmFov / 67 : 1
      player.look(x * k, y * k)
    },
    zoom,
    shoot,
  )
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (!isWalking()) unlock()
    } else if (isWalking() && performance.now() > ignoreUnlockUntil) {
      if (telescope()) {
        exitScope()
        announce('拖动环顾，点击恢复鼠标视角')
      } else show('pause')
    }
  })
  canvas.addEventListener('click', () => {
    if (!photo && !touch && !document.pointerLockElement && isWalking()) lock()
  })
  window.addEventListener('blur', () => {
    if (isWalking()) show('pause')
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isWalking()) show('pause')
    audio.setPaused(document.hidden || screen === 'pause')
  })
  function resize() {
    camera.aspect = innerWidth / innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2600000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
    camera.updateProjectionMatrix()
    changed = true
  }
  window.addEventListener('resize', resize)
  resize()

  let prev = performance.now(),
    first = true
  function draw(now: number) {
    const dt = T.MathUtils.clamp((now - prev) * 0.001, 0, 0.16)
    prev = now
    if (screen === 'pause' || screen === 'album') {
      if (changed) renderer.render(scene, camera)
      changed = false
      return
    }
    clock += dt
    if (screen === 'intro') {
      activeScene.introCamera(camera, clock, reduced)
    } else {
      player.update(dt, clock)
      const goal = telescope() ? scopeFov : photo ? filmFov : 67
      camera.fov = reduced ? goal : T.MathUtils.damp(camera.fov, goal, 14, dt)
      if (photo) film.setFov(camera.fov)
      else prompt(telescope() ? '离开望远镜' : player.mode === 'sit' ? '起身' : target()?.label)
    }
    camera.updateProjectionMatrix()
    const eye = camera.position
    const state = activeScene.update(dt, clock, eye)
    if (state.event && isWalking()) audio.play(state.event)
    audio.update(dt, state.audio)
    if (changed || clock < movingShadowsUntil || eye.distanceToSquared(shadowAnchor) > 16) {
      renderer.shadowMap.needsUpdate = true
      shadowAnchor.copy(eye)
    }
    changed = false
    renderer.render(scene, camera)
    if (shutter) {
      shutter = false
      if (isWalking() && photo) {
        exposing = true
        audio.shutter()
        void film.capture().finally(() => {
          exposing = false
        })
      }
    }
    if (first) {
      first = false
      enter.disabled = false
      document.body.classList.add('ready')
    }
  }
  renderer.setAnimationLoop(draw)
}
try {
  start()
} catch (error) {
  console.error(error)
  enter.hidden = true
  const message = get('#error')
  message.textContent = '无法载入场景，请使用支持 WebGL 2 的浏览器并开启硬件加速。'
  message.hidden = false
}
