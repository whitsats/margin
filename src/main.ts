import { softLight } from './core/softLight'
import * as T from 'three'
import { Soundscape } from './audio'
import { FilmCamera } from './camera'
import { fitViewport, scopeLens } from './camera/framing'
import { disposeScene } from './core/dispose'
import { buildInSlices, type Action, type SceneDescriptor, type SceneInstance } from './core/scene'
import { Journal, stamps } from './core/journal'
import { Walker } from './player'
import { ViewMotion } from './player/viewMotion'
import { findScene, scenes } from './scenes'
import { keyContrast } from './ui/keyContrast'
import { journalView } from './ui/journal'
import { announce, controls, dismiss, get, mobileFullscreen, prompt } from './ui'

type Screen = 'intro' | 'walk' | 'album' | 'pause' | 'note' | 'journal'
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
  let scene = new T.Scene()
  const camera = new T.PerspectiveCamera(67, innerWidth / innerHeight, 0.045, 630)
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false, // The scene render target owns the multisample buffer.
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const drawView = softLight(renderer)
  const gl = renderer.getContext() as WebGL2RenderingContext
  let previewFrame: WebGLSync | null = null
  let revealAfterDraw = false

  // Let the GPU finish the previous view while the CPU builds the next one.
  // A zero timeout keeps the menu responsive even when the GPU is behind.
  function previewBusy() {
    if (!previewFrame) return false
    if (gl.clientWaitSync(previewFrame, 0, 0) === gl.TIMEOUT_EXPIRED) return true
    gl.deleteSync(previewFrame)
    previewFrame = null
    return false
  }

  const audio = new Soundscape()
  const journal = new Journal()
  const book = journalView(journal, scenes)
  let beforeJournal: 'pause' | 'walk' = 'walk'
  let currentDescriptor = readInitialScene()
  let activeScene: SceneInstance = currentDescriptor.create(scene)
  audio.setAmbient(activeScene.ambient)

  // A single still dissolves over the new view on long transitions. Keep
  // WebGL's preserveDrawingBuffer off, and release the copy at the end.
  const dissolve = () => {
    if (screen !== 'walk' || switching) return
    const still = document.createElement('canvas')
    const context = still.getContext('2d')
    if (!context) return
    const ratio = Math.min(1, 1600 / Math.max(canvas.width, canvas.height))
    still.width = Math.round(canvas.width * ratio)
    still.height = Math.round(canvas.height * ratio)
    drawView(scene, camera)
    context.drawImage(canvas, 0, 0, still.width, still.height)
    still.className = 'departing'
    canvas.after(still)
    const fade = still.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 620,
      easing: 'ease-in-out',
      fill: 'forwards',
    })
    fade.onfinish = () => still.remove()
  }
  const motion = reduced ? undefined : new ViewMotion(camera, dissolve)
  const player = new Walker(camera, activeScene.terrain, (s, r) => audio.step(s, r), motion)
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
    flowing = true,
    shutter = false,
    exposing = false,
    dragHint = false
  let switching: { dest: SceneDescriptor; controller: AbortController } | undefined
  let filmFov = 57,
    scopeFov = 34,
    clock = 0
  const focus = new T.Vector3()
  let subjectIndex = -1
  let followSubject = false
  let autoZoom = false
  let movingShadowsUntil = 0,
    changed = true
  const shadowAnchor = new T.Vector3()
  let interactionEscape = -Infinity
  let resumeLook = false

  const isWalking = () => screen === 'walk'
  const paused = () => screen === 'pause' || screen === 'journal'
  const telescope = () => player.mode === 'telescope'
  const target = () =>
    motion?.active ? null : activeScene.target(camera.position, camera.getWorldDirection(direction))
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

  function applySceneSwap(desc: SceneDescriptor, enterWalk: boolean, world: T.Scene, instance: SceneInstance) {
    player.stand()
    activeScene.dispose()
    currentDescriptor = desc
    scene = world
    activeScene = instance
    activeScene.setTimeFlow(flowing && enterWalk)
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

  function loading(dest?: SceneDescriptor) {
    enter.disabled = !!dest || first
    veil.classList.toggle('active', !!dest)
    for (const nav of [placesNav, pausePlaces]) {
      nav.setAttribute('aria-busy', String(!!dest))
      for (const button of nav.querySelectorAll('button')) {
        button.classList.toggle('arriving', button.dataset.scene === dest?.id)
      }
    }
  }

  function cancelSwitch() {
    if (!switching) return
    switching.controller.abort()
    switching = undefined
    loading()
  }

  async function switchScene(desc: SceneDescriptor, enterWalk: boolean) {
    if (switching?.dest === desc) return
    if (desc === currentDescriptor) {
      cancelSwitch()
      if (enterWalk) show('walk')
      return
    }
    switching?.controller.abort()
    const controller = new AbortController()
    switching = { dest: desc, controller }
    loading(desc)
    // Keep the last rendered frame and its world intact until the replacement is complete.
    const world = new T.Scene()
    let instance: SceneInstance | undefined
    try {
      instance = await buildInSlices(desc.create.steps(world), controller.signal)
      while (previewBusy()) {
        await new Promise(requestAnimationFrame)
        controller.signal.throwIfAborted()
      }
      await drawView.prepare(world, camera, controller.signal)
      controller.signal.throwIfAborted()
      applySceneSwap(desc, enterWalk, world, instance)
    } catch (error) {
      if (scene !== world) {
        if (instance) instance.dispose()
        else disposeScene(world)
      }
      if (!controller.signal.aborted) {
        console.error(error)
        announce('场景未能载入，请重试')
      }
    } finally {
      if (switching?.controller === controller) {
        switching = undefined
        if (scene === world) revealAfterDraw = true
        else loading()
      }
    }
  }

  function lock() {
    if (touch || player.pastime || document.pointerLockElement === canvas) return
    const fallback = () => {
      if (!dragHint && isWalking()) announce('点击画面恢复鼠标视角，或按住鼠标拖动')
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
    resetControls()
    const pastime = player.pastime
    if (pastime) unlock()
    const hint = get('#pastime-hint')
    hint.hidden = !pastime
    hint.textContent = pastime?.hint ?? ''
    get('#hud').classList.toggle('playing', !!pastime)
    canvas.classList.toggle('playing', !!pastime && !photo)
    get('#hud').hidden = !isWalking() || photo
    get('#keys').hidden = telescope()
    get('#stick').hidden = telescope() || !!pastime
    get('#scope').hidden = !telescope()
    film.setActive(photo && isWalking())
    prompt()
  }
  function show(next: Screen, requestLock = true) {
    const previous = screen
    screen = next
    if (previewFrame) {
      gl.deleteSync(previewFrame)
      previewFrame = null
    }
    player.clear()
    shutter = false
    if (previous === 'intro') {
      activeScene.setTimeFlow(flowing)
      get('#intro').classList.add('leaving')
      window.setTimeout(() => (get('#intro').hidden = true), 660)
    }
    get('#pause').hidden = screen !== 'pause'
    get('#journal').hidden = screen !== 'journal'
    if (screen === 'journal') {
      beforeJournal = previous === 'pause' ? 'pause' : 'walk'
      book.open(currentDescriptor.id)
    } else if (previous === 'journal' && screen === 'pause') get('#open-journal').focus()
    if (fullscreen) fullscreen.hidden = screen !== 'pause' && screen !== 'intro'
    get('#paper').hidden = screen !== 'note'
    if (previous === 'album' || next === 'album') film.setAlbum(next === 'album')
    hud()
    if (isWalking()) {
      audio.unlock()
      if (requestLock) lock()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    } else if (next !== 'note') {
      unlock()
    }
    audio.setPaused(paused())
  }
  function nextView() {
    const views = activeScene.scopeViews
    if (!views?.length) return
    if (!reduced && !document.querySelector('canvas.departing')) dissolve()
    subjectIndex = (subjectIndex + 1) % views.length
    followSubject = autoZoom = true
    announce(views[subjectIndex].name)
  }
  function leaveView() {
    const relock = !!player.pastime
    player.stand()
    hud()
    if (relock) lock()
  }
  // Escape can arrive as a key event, a browser unlock, or both in either
  // order. Dismiss only the top interaction, even when reading while seated.
  function escapeInteraction() {
    const now = performance.now()
    if (now - interactionEscape < 250) return true
    if (screen === 'note') show('walk', false)
    else if (isWalking() && player.mode !== 'walk' && !photo) leaveView()
    else return false
    interactionEscape = now
    return true
  }
  // Leave enough travel beyond a tracked composition to inspect the
  // passengers, even when the second balloon has drifted further away.
  const minScopeFov = 1.15
  function zoom(delta: number) {
    if (!isWalking()) return
    if (telescope()) {
      autoZoom = false
      scopeFov = T.MathUtils.clamp(scopeFov * Math.exp(delta * 0.044), minScopeFov, 52)
    }
    if (photo) filmFov = T.MathUtils.clamp(filmFov + delta, 24, 78)
  }
  function shoot() {
    if (isWalking() && photo && !exposing) shutter = true
  }
  function openPage(text: string, receipt?: string) {
    get('#fold span').textContent = text
    get('#fold small').textContent = receipt ? receipt + '　·　合上' : '合上'
    show('note')
  }
  function use() {
    if (player.mode !== 'walk') {
      leaveView()
      return
    }
    const a = target()?.use()
    if (a) act(a)
  }
  function act(a: Action) {
    const receipt = a.stamp && journal.record(a.stamp) ? `手记收录了「${stamps[a.stamp][1]}」` : undefined
    if (a.kind === 'note') {
      openPage(a.text, receipt)
    } else if (a.kind === 'toast') {
      if (a.sound) audio.play(a.sound)
      announce(a.text, receipt ? 3000 : undefined, receipt)
      movingShadowsUntil = clock + 0.85
    } else {
      scopeFov = 34
      followSubject = autoZoom = false
      subjectIndex = -1
      player.pose(a.kind, a.eye, a.yaw, a.pitch, a.rest)
      hud()
      if (receipt) announce(receipt, 2800)
    }
  }
  function command(code: string) {
    const esc = code === 'Escape'
    if (switching) {
      if (esc) cancelSwitch()
      return
    }
    if (screen === 'intro') return
    if (screen === 'journal') {
      if (esc || code === 'KeyJ') show(beforeJournal)
      return
    }
    if (esc && escapeInteraction()) return
    if (screen === 'album') {
      if (code === 'KeyP' || (esc && !film.handleEscape())) show('walk')
      return
    }
    if (screen === 'note') {
      if (code === 'KeyE' || code === 'KeyR') show('walk')
      return
    }
    if (code === 'KeyJ') {
      show('journal')
      return
    }
    if (screen === 'pause') {
      if (esc) show('walk')
      return
    }
    if (esc) {
      show('pause')
      return
    }
    if (resumeLook && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR'].includes(code)) lock()
    if (code === 'KeyP') {
      show('album')
      return
    }
    if (code === 'KeyE' && !photo) {
      use()
      return
    }
    if (code === 'KeyR' && !photo && !motion?.active) {
      if (player.reading) {
        openPage(player.reading.read())
        return
      }
      if (player.extra) {
        act(player.extra.use())
        return
      }
    }
    if (code === 'KeyT') {
      announce(activeScene.cycleWeather())
      movingShadowsUntil = clock + 5
    }
    if (code === 'Equal') zoom(-4)
    if (code === 'Minus') zoom(4)
    if (telescope()) {
      if (code === 'KeyQ') nextView()
      return
    }
    if (code === 'KeyC') {
      photo = !photo
      hud()
      if (!photo) shutter = false
    }
    if (photo && code === 'KeyQ') film.nextFilter()
    if (code === 'KeyF') shoot()
    if (code === 'Space') player.jump()
    if (['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      if (player.mode === 'sit' && code.startsWith('Key')) leaveView()
      player.keys.add(code)
    }
  }

  mountPlaceButtons()
  syncSceneMeta()
  const fullscreen = touch ? mobileFullscreen() : undefined

  enter.onclick = () => {
    show('walk')
    if (!dragHint) announce(touch ? '左侧摇杆走路，右侧滑动环顾' : 'WASD 漫步　·　移动鼠标环顾')
  }
  get('#open-journal').onclick = () => command('KeyJ')
  get('#close-journal').onclick = () => command('KeyJ')
  get('#resume').onclick = () => {
    cancelSwitch()
    show('walk')
  }
  const flow = get<HTMLButtonElement>('#flow')
  flow.onclick = () => {
    flowing = !flowing
    activeScene.setTimeFlow(flowing)
    flow.setAttribute('aria-pressed', String(flowing))
    flow.textContent = flowing ? '定格天色' : '让天色流转'
    announce(flowing ? '天色慢慢流转，两小时走过一昼夜' : '留住这一刻的光')
  }
  returnBtn.onclick = () => {
    cancelSwitch()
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

  const raycaster = new T.Raycaster()
  const pointer = new T.Vector2()
  const resetControls = controls(
    canvas,
    player,
    isWalking,
    command,
    (x, y) => {
      if (telescope() && (x || y)) followSubject = autoZoom = false
      const k = telescope() ? scopeFov / 35 : photo ? filmFov / 67 : 1
      player.look(x * k, y * k)
    },
    zoom,
    shoot,
    (phase, x, y) => {
      const play = player.pastime
      if (!play || photo) return false
      if (motion?.active) return true
      const rect = canvas.getBoundingClientRect()
      pointer.set(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2)
      raycaster.setFromCamera(pointer, camera)
      const result = play.gesture(phase, raycaster.ray)
      if (result?.sound) audio.play(result.sound)
      if (result?.stamp && journal.record(result.stamp)) {
        announce(`手记收录了「${stamps[result.stamp][1]}」`, 2500)
      }
      return true
    },
  )
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (resumeLook) dismiss()
      resumeLook = false
      interactionEscape = -Infinity
      if (player.pastime || (!isWalking() && screen !== 'note')) unlock()
    } else if (!player.pastime && (isWalking() || screen === 'note')) {
      if (escapeInteraction()) {
        // A native Escape needs a fresh user gesture before re-locking.
        resumeLook = true
        announce('移动或点击画面恢复环顾　·　用 E 离开可保持鼠标锁定')
      } else show('pause')
    }
  })
  canvas.addEventListener('click', () => {
    // Locked clicks are delivered to the canvas, including over the paper.
    if (screen === 'note' && document.pointerLockElement === canvas) {
      show('walk')
      return
    }
    if (!photo && !touch && !document.pointerLockElement && isWalking()) lock()
  })
  window.addEventListener('blur', () => {
    if (isWalking()) show('pause')
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isWalking()) show('pause')
    audio.setPaused(document.hidden || paused())
  })
  const viewport = new T.Vector2()
  function resize() {
    // Chrome can settle the layout after fullscreenchange or rotation.
    // Match both the projection and the drawing buffer to the same CSS box.
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    const ratio = Math.min(devicePixelRatio, 1.75, Math.sqrt(2600000 / (width * height)))
    if (viewport.x === width && viewport.y === height && renderer.getPixelRatio() === ratio) return
    viewport.set(width, height)
    fitViewport(camera, width, height, touch)
    renderer.setDrawingBufferSize(width, height, ratio)
    changed = true
  }
  window.addEventListener('resize', resize)
  if (touch && 'ResizeObserver' in window) new ResizeObserver(resize).observe(canvas)
  resize()

  const overlay = get('#hud')
  const updateKeys = keyContrast(renderer, get('#keys'))
  let resting = false
  let lastShadowTime = 0
  let prev = performance.now(),
    first = true
  function draw(now: number) {
    if (screen === 'intro' && previewBusy()) return
    const dt = T.MathUtils.clamp((now - prev) * 0.001, 0, 0.16)
    prev = now
    if (switching) return
    if (paused() || screen === 'album') {
      if (changed) drawView(scene, camera)
      if (revealAfterDraw) {
        revealAfterDraw = false
        loading()
      }
      changed = false
      return
    }
    clock += dt
    if (screen === 'intro') {
      activeScene.introCamera(camera, clock, reduced)
    } else {
      // Keep the working surface within reach on a tall phone, and restore
      // the usual walking/film lens as soon as the close-up ends.
      const workWidth = player.pastime?.minAspect ?? 0.91
      const workLens = Math.min(117, scopeLens(67, camera.zoom * Math.max(1, workWidth / camera.aspect)))
      const goal = telescope() ? scopeLens(scopeFov, camera.zoom) : photo ? filmFov : player.pastime ? workLens : 67
      camera.fov = reduced ? goal : T.MathUtils.damp(camera.fov, goal, 14, dt)
      player.update(dt, clock)
      if (resting !== (player.mode === 'sit')) {
        resting = player.mode === 'sit'
        overlay.classList.toggle('resting', resting)
      }
      if (photo) film.setFov(camera.getEffectiveFOV())
      else if (player.mode === 'walk') prompt(target()?.label)
      else prompt(player.exitLabel, motion?.active ? undefined : (player.reading?.label ?? player.extra?.label))
    }
    // At long range the regular 4.5 cm near plane loses the depth separation
    // between small details such as the binocular rims and their lenses.
    camera.near = telescope() ? 0.62 : 0.045
    camera.updateProjectionMatrix()
    const eye = camera.position
    const state = activeScene.update(dt, clock, eye)
    // Sample *after* the scene moves. Even one frame of lag at long focal
    // lengths can leave a banking bird outside the visible circle.
    if (telescope() && followSubject && !motion?.active) {
      const view = activeScene.scopeViews?.[subjectIndex]
      if (view) {
        const distance = eye.distanceTo(view.point)
        const diameter = 2 * distance * Math.min(1, camera.aspect)
        if (autoZoom) {
          scopeFov = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan2(view.span, diameter)), minScopeFov, 52)
        }
        if (view.closeup) {
          const { point, span } = view.closeup
          scopeFov = Math.max(scopeFov, T.MathUtils.radToDeg(2 * Math.atan2(span, diameter)))
          const visible = diameter * Math.tan(T.MathUtils.degToRad(camera.getEffectiveFOV() * 0.5))
          const wide = T.MathUtils.smoothstep(visible, span, view.span)
          player.track(focus.lerpVectors(point, view.point, wide))
        } else player.track(view.point)
      }
    }
    if (state.event && isWalking()) audio.play(state.event)
    audio.update(dt, state.audio)
    if (
      changed ||
      clock < movingShadowsUntil ||
      eye.distanceToSquared(shadowAnchor) > 16 ||
      (state.dynamicShadows && clock - lastShadowTime >= 0.125) ||
      (flowing && clock - lastShadowTime > 0.18)
    ) {
      lastShadowTime = clock
      renderer.shadowMap.needsUpdate = true
      shadowAnchor.copy(eye)
    }
    changed = false
    const frame = drawView(scene, camera)
    if (screen === 'intro') previewFrame = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (revealAfterDraw) {
      revealAfterDraw = false
      loading()
    }
    if (!overlay.hidden) updateKeys(now, frame)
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
