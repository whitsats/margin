import type * as T from 'three'

export type Surface = 'grass' | 'wood' | 'stone' | 'snow' | 'gravel'

export type SoundEvent = { kind: 'chime' } | { kind: 'bell' } | { kind: 'whistle' }

export type Action =
  | { kind: 'sit' | 'telescope'; eye: T.Vector3; yaw: number; pitch: number }
  | { kind: 'note'; text: string }
  | { kind: 'toast'; text: string; sound?: SoundEvent }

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
  windStrength: number
  night: number
}

export interface SceneUpdate {
  night: number
  audio: AudioFrame
  event?: SoundEvent
}

export interface SceneInstance {
  readonly terrain: TerrainQuery
  readonly ambient: AmbientKind
  introCamera(camera: T.PerspectiveCamera, clock: number, reduced: boolean): void
  cycleWeather(): string
  target(eye: T.Vector3, direction: T.Vector3): Focus | null
  update(dt: number, clock: number, eye: T.Vector3): SceneUpdate
  dispose(): void
}

export interface SceneDescriptor {
  readonly id: string
  readonly name: string
  readonly english: string
  readonly subtitle: string
  readonly returnLabel: string
  readonly themeColor: string
  readonly background: string
  create(scene: T.Scene): SceneInstance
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
