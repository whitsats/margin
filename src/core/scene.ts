import type * as T from 'three'
import type { Stamp } from './journal'

/** Eye level in metres above the local walking surface. */
export const eyeHeight = {
  standing: 1.68,
  seated: 1.29,
  reading: 1.3,
} as const

export type Surface = 'grass' | 'wood' | 'stone' | 'snow' | 'gravel'

export type SoundEvent = {
  kind: 'chime' | 'bell' | 'whistle' | 'water' | 'snow' | 'rustle' | 'clack' | 'marimba' | 'sizzle'
    | 'skip' | 'mist' | 'sweep' | 'blow' | 'pop'
  /** Optional MIDI note or phrase index for pitched acoustic events. */
  note?: number
}

/** A close-up with a steady camera. The ray passes through the actual finger/mouse position. */
export interface Pastime {
  hint: string
  /** Minimum width of the work area, relative to the standard lens height. */
  minAspect?: number
  gesture(phase: 'start' | 'move' | 'end', ray: T.Ray): { stamp?: Stamp; sound?: SoundEvent } | void
  cancel(): void
}

export interface RestSpot {
  exitLabel: string
  pastime?: Pastime
  /** Tower and reclining views share the rest controls but have no seat below the eye. */
  posture?: 'reclining' | 'standing'
  /** A desk shares its page sequence with the standing interaction. */
  reading?: { label: string; read: () => string }
  /** Optional gentle secondary action while seated or reclining (e.g. sway hammock or swing). */
  extra?: { label: string; use: () => Action }
  /** Point above the dock ladder used on the way to a moving seat. */
  boarding?: T.Vector3
  /** Update a moving seat and return its heading change, preserving free look. */
  advance?: (dt: number, clock: number, eye: T.Vector3) => number
  leave?: () => void
}

export type Action = { stamp?: Stamp } & (
  | { kind: 'sit' | 'telescope'; eye: T.Vector3; yaw: number; pitch: number; rest?: RestSpot }
  | { kind: 'note'; text: string }
  | { kind: 'toast'; text: string; sound?: SoundEvent }
)

export interface Focus {
  label: string
  use: () => Action
}

export interface SpawnPoint {
  x: number
  y: number
  z: number
  yaw?: number
  pitch?: number
}

export interface TerrainQuery {
  readonly spawn: SpawnPoint
  prepareStep?(feet: T.Vector3, clock: number): void
  ground(x: number, z: number): number
  floor(x: number, z: number): number
  surface(x: number, z: number): Surface
  canWalk(x: number, z: number): boolean
}

export type AmbientKind = 'ocean' | 'snow' | 'courtyard' | 'highland'

export interface AudioFrame {
  fireDistance: number
  fireLit: boolean
  radioDistance: number
  radioChannel: number
  waterDistance: number
  chimeDistance: number
  trainProximity: number
  trainSpeed?: number
  windStrength: number
  night: number
}

export interface SceneUpdate {
  night: number
  audio: AudioFrame
  dynamicShadows?: boolean
  event?: SoundEvent
}

export interface ScopeView {
  name: string
  /** Live world coordinate and desired diameter of the circular field, in metres. */
  point: T.Vector3
  span: number
  /** Optional framing when the focus is off-centre in the wide view. */
  closeup?: { point: T.Vector3; span: number }
}

export interface SceneInstance {
  readonly scopeViews?: readonly ScopeView[]
  readonly terrain: TerrainQuery
  readonly ambient: AmbientKind
  introCamera(camera: T.PerspectiveCamera, clock: number, reduced: boolean): void
  cycleWeather(): string
  setTimeFlow(enabled: boolean): void
  target(eye: T.Vector3, direction: T.Vector3): Focus | null
  update(dt: number, clock: number, eye: T.Vector3): SceneUpdate
  dispose(): void
}

export interface ScenicStop {
  name: string
  x: number
  z: number
  lookAt: readonly [number, number, number]
}

// Keep startup, previews and paced transitions on the very same construction path.
export function staged<S>(steps: (scene: T.Scene) => Generator<void, S>) {
  function create(scene: T.Scene): S {
    const work = steps(scene)
    let part = work.next()
    while (!part.done) part = work.next()
    return part.value
  }
  return Object.assign(create, { steps })
}

export async function buildInSlices<S>(work: Generator<void, S>, signal: AbortSignal): Promise<S> {
  // Paint the selection before starting. Microtasks alone would starve input and rendering.
  await new Promise(requestAnimationFrame)
  // Queue ordinary tasks, not boosted continuations that can starve other timers.
  // A channel also avoids the minimum delay on a long chain of nested timeouts.
  const channel = new MessageChannel()
  try {
    for (;;) {
      await new Promise<void>((resolve) => {
        channel.port1.onmessage = () => resolve()
        channel.port2.postMessage(null)
      })
      signal.throwIfAborted()
      const deadline = performance.now() + 8
      do {
        const part = work.next()
        if (part.done) return part.value
      } while (performance.now() < deadline)
    }
  } finally {
    channel.port1.close()
    channel.port2.close()
  }
}

export interface SceneDescriptor {
  readonly id: string
  readonly name: string
  readonly english: string
  readonly subtitle: string
  readonly stops: readonly ScenicStop[]
  readonly returnLabel: string
  readonly themeColor: string
  readonly background: string
  create: ReturnType<typeof staged<SceneInstance>>
}

export function silentAudioFrame(night: number): AudioFrame {
  return {
    fireDistance: 999,
    fireLit: false,
    radioDistance: 999,
    radioChannel: 0,
    waterDistance: 999,
    chimeDistance: 999,
    trainProximity: 0,
    windStrength: 0.4,
    night,
  }
}
