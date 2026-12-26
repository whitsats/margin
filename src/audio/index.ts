import type { AmbientKind, AudioFrame, SoundEvent, Surface } from '../core/scene'

const random = (min: number, max: number) => min + Math.random() * (max - min)
const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const near = (distance: number, radius: number) => 1 / (1 + (distance / radius) ** 2)

// Dmaj9, Bm7, Gmaj9, A6/9 for Lo-Fi radio channel.
const chords = [
  [38, 54, 57, 61, 64],
  [35, 54, 57, 59, 62],
  [31, 47, 54, 57, 62],
  [33, 52, 54, 59, 61],
]

const melodies: Record<AmbientKind, number[]> = {
  ocean: [74, 81, 76, 69, 71, 78, 76, 62, 69, 74, 71, 66, 64, 69, 76, 73],
  snow: [65, 69, 72, 77, 74, 69, 65, 62, 69, 72, 76, 74, 69, 67, 65, 60],
  courtyard: [62, 64, 67, 69, 71, 74, 69, 67, 64, 67, 71, 69, 64, 62, 57, 62],
  highland: [67, 74, 79, 78, 74, 71, 67, 74, 81, 79, 74, 71, 69, 74, 78, 71],
}

class Mixer {
  readonly ctx = new AudioContext()
  readonly master = this.gain(this.ctx.destination, 0)
  readonly oceanBed = this.gain(this.master, 1)
  readonly snowBed = this.gain(this.master, 0)
  readonly courtyardBed = this.gain(this.master, 0)
  readonly highlandBed = this.gain(this.master, 0)
  readonly fire = this.gain(this.master, 0)
  readonly breeze = this.gain(this.master, 0)
  readonly piano = this.gain(this.master, 0)
  readonly insects = this.gain(this.master, 0)
  readonly stream = this.gain(this.master, 0)
  readonly train = this.gain(this.master, 0)
  readonly music = this.gain(this.master, 1)
  private readonly noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 4, this.ctx.sampleRate)

  constructor() {
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)

    // Ocean: independent stereo surf and wind.
    for (const pan of [-0.74, 0.74]) {
      const side = this.ctx.createStereoPanner()
      side.pan.value = pan
      side.connect(this.oceanBed)
      this.bed(side, 340, 0.18, 0.07, 0.054 + pan * 0.012)
      this.bed(side, 1500, 0.051, 0.035, 0.104 + pan * 0.009)
    }
    // Snow: deep hushed winter mountain wind.
    for (const pan of [-0.62, 0.62]) {
      const side = this.ctx.createStereoPanner()
      side.pan.value = pan
      side.connect(this.snowBed)
      this.bed(side, 220, 0.13, 0.05, 0.045 + pan * 0.01)
      this.bed(side, 920, 0.038, 0.025, 0.075 - pan * 0.01)
    }
    // Courtyard: gentle foliage breeze + brook shimmer.
    for (const pan of [-0.58, 0.58]) {
      const side = this.ctx.createStereoPanner()
      side.pan.value = pan
      side.connect(this.courtyardBed)
      this.bed(side, 460, 0.085, 0.035, 0.08 + pan * 0.015)
      this.bed(side, 1800, 0.028, 0.018, 0.14 - pan * 0.01)
    }
    // Highland: wide sweeping mountain wind across the ridge.
    for (const pan of [-0.82, 0.82]) {
      const side = this.ctx.createStereoPanner()
      side.pan.value = pan
      side.connect(this.highlandBed)
      this.bed(side, 410, 0.17, 0.08, 0.068 + pan * 0.016)
      this.bed(side, 1320, 0.055, 0.038, 0.092 - pan * 0.012)
    }

    this.bed(this.fire, 780, 0.18, 0.045, 1.52)
    this.bed(this.breeze, 2100, 0.13, 0.08, 0.144)
    this.bed(this.stream, 1150, 0.14, 0.055, 0.31)
    this.bed(this.train, 165, 0.28, 0.08, 1.9)

    const echo = this.ctx.createDelay()
    echo.delayTime.value = 0.43
    this.music.connect(echo)
    const tail = this.gain(this.master, 0.24)
    echo.connect(tail)
    tail.connect(echo)
  }

  private gain(out: AudioNode, level: number) {
    const g = this.ctx.createGain()
    g.gain.value = level
    g.connect(out)
    return g
  }

  fade(bus: GainNode, volume: number, seconds = 0.08) {
    bus.gain.setTargetAtTime(volume, this.ctx.currentTime, seconds)
  }

  private filteredNoise(out: AudioNode, frequency: number, type: BiquadFilterType) {
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = 0.75
    filter.connect(out)
    const source = this.ctx.createBufferSource()
    source.buffer = this.noise
    source.connect(filter)
    return source
  }

  private bed(out: AudioNode, hz: number, level: number, depth: number, rate: number) {
    const gain = this.gain(out, level)
    const lfo = this.ctx.createOscillator()
    lfo.frequency.value = rate
    const amount = this.ctx.createGain()
    amount.gain.value = depth
    lfo.connect(amount).connect(gain.gain)
    lfo.start()
    const source = this.filteredNoise(gain, hz, 'lowpass')
    source.loop = true
    source.start(0, random(0, 4))
  }

  private envelope(out: AudioNode, at: number, level: number, length: number, attack: number) {
    const env = this.gain(out, 0)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, at + length)
    return env
  }

  tone(
    out: AudioNode,
    at: number,
    hz: number,
    level: number,
    length: number,
    end = hz,
    attack = 0.006,
    type: OscillatorType = 'sine',
  ) {
    const osc = this.ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), at + length * 0.78)
    osc.connect(this.envelope(out, at, level, length, attack))
    osc.start(at)
    osc.stop(at + length)
  }

  rustle(out: AudioNode, at: number, hz: number, level: number, length: number, attack = 0.002) {
    const sound = this.filteredNoise(this.envelope(out, at, level, length, attack), hz, 'bandpass')
    sound.start(at, random(0, 3))
    sound.stop(at + length)
  }

  beat(at: number, index: number) {
    const chord = chords[Math.floor(index / 4) % chords.length]
    if (index % 4 === 0) {
      chord.slice(1).forEach((midi, i) => {
        const time = at + i * 0.026
        this.tone(this.piano, time, pitch(midi), 0.033, 4.1, pitch(midi), 0.025)
        this.tone(this.piano, time, pitch(midi + 12), 0.008, 1.5)
      })
    }
    if (index % 2 === 0) {
      this.tone(this.piano, at, pitch(chord[0]), 0.07, 1.9)
      this.tone(this.piano, at, 116, 0.075, 0.32, 45)
    } else {
      this.rustle(this.piano, at + 0.022, 1350, 0.105, 0.27)
    }
    this.rustle(this.piano, at + 0.455, 6100, 0.035, 0.14)
  }
}

export class Soundscape {
  private mixer?: Mixer
  private paused = false
  private muted = false
  private ambient: AmbientKind = 'ocean'
  private channel = 0
  private nextPop = 0
  private nextBird = 0
  private nextCricket = 0
  private nextNote = 0
  private nextBeat = 0
  private nextClack = 0
  private nextChime = 0
  private note = 0
  private beat = 0
  private untilMix = 0

  unlock() {
    if (typeof AudioContext === 'undefined') return
    this.mixer ??= new Mixer()
    const { ctx } = this.mixer
    if (ctx.state !== 'running')
      void ctx.resume().catch(() => {
        /* Retry on the next gesture. */
      })
    this.volume()
    this.untilMix = 0
  }

  private volume() {
    const m = this.mixer
    if (m) m.fade(m.master, this.paused || this.muted ? 0 : 0.85, 0.035)
  }

  setAmbient(kind: AmbientKind) {
    this.ambient = kind
    this.channel = 0
    this.note = 0
    this.untilMix = 0
  }

  setPaused(paused: boolean) {
    this.paused = paused
    this.volume()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.volume()
  }

  setChannel(index: number) {
    if (this.channel === index) return
    this.channel = index
    this.untilMix = this.nextBird = this.nextCricket = this.nextBeat = this.beat = 0
  }

  play(event: SoundEvent) {
    const m = this.mixer
    if (!m || this.muted || this.paused || m.ctx.state !== 'running') return
    const t = m.ctx.currentTime
    if (event.kind === 'chime') {
      const notes = [1174.66, 1479.98, 1760, 2349.32]
      for (let i = 0; i < 4; i++) {
        const hz = notes[(i + Math.floor(Math.random() * 2)) % notes.length] * random(0.996, 1.004)
        m.tone(m.music, t + i * random(0.07, 0.14), hz, 0.032 - i * 0.004, 2.9, hz, 0.008)
        m.tone(m.music, t + i * 0.1, hz * 2.02, 0.008, 1.4, hz * 2.02, 0.005)
      }
    } else if (event.kind === 'bell') {
      // Deep mountain bronze bell with partials echoing through the delay tail.
      const base = 220
      const partials: [number, number, number][] = [
        [1, 0.095, 5.4],
        [2.01, 0.045, 3.8],
        [2.98, 0.025, 2.5],
        [4.12, 0.013, 1.6],
      ]
      for (const [ratio, gain, len] of partials) {
        m.tone(m.music, t, base * ratio, gain, len, base * ratio * 0.996, 0.004)
      }
    } else if (event.kind === 'skip') {
      const n = event.note ?? 0
      m.rustle(m.master, t, 1550 + 110 * n, 0.14 / (1 + 0.21 * n), 0.22)
      m.tone(m.master, t, 350 + n * 62, 0.06 / (1 + 0.23 * n), 0.115, 730 + n * 100, 0.003)
    } else if (event.kind === 'sweep') {
      m.rustle(m.master, t, random(1800, 2500), 0.098, 0.3, 0.034)
      m.rustle(m.master, t + 0.05, 4050, 0.04, 0.18, 0.02)
    } else if (event.kind === 'mist' || event.kind === 'blow') {
      m.rustle(m.master, t, event.kind === 'mist' ? 860 : 1450, 0.08, 0.58, 0.12)
    } else if (event.kind === 'pop') {
      const hz = random(540, 910)
      m.tone(m.master, t, hz, 0.048, 0.085, hz * 2.6, 0.003)
      m.rustle(m.master, t, 4400, 0.045, 0.07)
    } else if (event.kind === 'water') {
      m.rustle(m.master, t, 720, 0.085, 0.62, 0.062)
      for (let i = 0; i < 6; i++) {
        const hz = random(390, 920)
        m.tone(m.master, t + i * 0.043, hz, 0.023 - i * 0.002, 0.13, hz * 1.85, 0.008)
      }
    } else if (event.kind === 'snow') {
      m.rustle(m.master, t, 490, 0.17, 0.45, 0.07)
      m.rustle(m.master, t + 0.15, 2100, 0.07, 0.34, 0.06)
      m.tone(m.master, t + 0.2, 132, 0.05, 0.25, 54)
    } else if (event.kind === 'rustle') {
      m.rustle(m.master, t, 1750, 0.084, 0.59, 0.08)
      m.rustle(m.master, t + 0.23, 3100, 0.067, 0.68, 0.15)
    } else if (event.kind === 'whistle') {
      // Distant melancholy train horn / whistle.
      m.tone(m.music, t, 311.13, 0.036, 2.4, 309, 0.24, 'triangle')
      m.tone(m.music, t + 0.04, 466.16, 0.024, 2.2, 463, 0.26, 'sine')
    } else if (event.kind === 'clack') {
      // Crisp hollow bamboo knock against wet river stone (shishi-odoshi), followed by soft splash.
      m.tone(m.music, t, 540, 0.078, 0.28, 498, 0.002, 'triangle')
      m.tone(m.music, t, 1140, 0.042, 0.14, 1080, 0.001, 'sine')
      m.rustle(m.master, t, 1480, 0.16, 0.055, 0.001)
      m.rustle(m.master, t + 0.025, 860, 0.045, 0.24, 0.02)
    } else if (event.kind === 'marimba') {
      // Gentle mountain wooden marimba phrase echoing across the valley.
      const phrases = [
        [67, 71, 74, 79, 76],
        [74, 71, 69, 67, 74],
        [64, 67, 71, 74, 71],
        [79, 76, 74, 71, 67],
      ]
      const seq = phrases[(event.note ?? 0) % phrases.length]
      seq.forEach((midi, i) => {
        const at = t + i * 0.235
        const hz = pitch(midi)
        m.tone(m.music, at, hz, 0.046, 1.55, hz, 0.004, 'sine')
        m.tone(m.music, at, hz * 3.98, 0.011, 0.14, hz * 3.95, 0.002, 'triangle')
        m.rustle(m.master, at, 1600, 0.028, 0.035, 0.001)
      })
    } else if (event.kind === 'sizzle') {
      // Warm charcoal crackle & ember puff when stoking the brazier.
      m.rustle(m.master, t, 2400, 0.12, 0.42, 0.02)
      for (let i = 0; i < 4; i++) {
        const at = t + 0.05 + i * random(0.06, 0.11)
        m.rustle(m.master, at, random(1800, 4200), random(0.09, 0.17), 0.045, 0.001)
        m.tone(m.master, at, random(420, 760), 0.032, 0.045, 160, 0.001)
      }
    }
  }

  step(surface: Surface, running: boolean) {
    const m = this.mixer
    if (!m || this.muted || this.paused) return
    const t = m.ctx.currentTime
    const power = random(0.84, 1.08) * (running ? 1.25 : 1)
    m.tone(m.master, t, random(92, 110), 0.065 * power, 0.2, 46)
    if (surface === 'grass') {
      m.rustle(m.master, t, 880, 0.19 * power, 0.26, 0.022)
      m.rustle(m.master, t + 0.055, 3100, 0.072 * power, 0.23, 0.035)
    } else if (surface === 'wood') {
      m.tone(m.master, t, random(153, 176), 0.077 * power, 0.24)
      m.tone(m.master, t + 0.038, random(316, 360), 0.035 * power, 0.15)
      m.rustle(m.master, t, 1240, 0.16 * power, 0.13)
    } else if (surface === 'snow') {
      m.rustle(m.master, t, random(1550, 1950), 0.24 * power, 0.22, 0.025)
      m.rustle(m.master, t + 0.042, random(3800, 4700), 0.11 * power, 0.19, 0.028)
    } else if (surface === 'gravel') {
      m.rustle(m.master, t, random(1200, 1650), 0.28 * power, 0.14, 0.008)
      m.rustle(m.master, t + 0.03, random(3200, 4900), 0.14 * power, 0.12, 0.01)
    } else {
      m.rustle(m.master, t, 510, 0.32 * power, 0.16)
      m.rustle(m.master, t + 0.035, random(2400, 3900), 0.113 * power, 0.13)
    }
  }

  shutter() {
    const m = this.mixer
    if (!m || this.muted || this.paused) return
    const t = m.ctx.currentTime
    for (const dt of [0, 0.093]) {
      m.rustle(m.master, t + dt, dt ? 1850 : 3500, 0.37, 0.085)
      m.tone(m.master, t + dt, dt ? 460 : 690, 0.084, 0.078, 115, 0.001)
    }
    m.rustle(m.master, t + 0.012, 790, 0.23, 0.24, 0.035)
  }

  update(dt: number, frame: AudioFrame) {
    const m = this.mixer
    if (!m || this.paused || this.muted || m.ctx.state !== 'running') return
    const t = m.ctx.currentTime
    this.channel = frame.radioChannel
    const radio = near(frame.radioDistance, 7)
    const fire = frame.fireLit ? near(frame.fireDistance, 4) : 0
    const water = near(frame.waterDistance, 9)
    const train = frame.trainProximity

    this.untilMix -= dt
    if (this.untilMix <= 0) {
      this.untilMix = 0.05
      m.fade(m.oceanBed, this.ambient === 'ocean' ? 1 : 0, 0.35)
      m.fade(m.snowBed, this.ambient === 'snow' ? 0.8 + 0.4 * frame.windStrength : 0, 0.35)
      m.fade(m.courtyardBed, this.ambient === 'courtyard' ? 1 : 0, 0.35)
      m.fade(m.highlandBed, this.ambient === 'highland' ? 0.75 + 0.55 * frame.windStrength : 0, 0.35)
      m.fade(m.fire, fire)
      m.fade(m.stream, water * 0.85, 0.2)
      m.fade(m.train, train * 0.9, 0.12)
      m.fade(m.breeze, this.channel === 1 ? radio : 0)
      m.fade(m.piano, this.channel === 2 ? radio : 0)
      m.fade(m.insects, this.channel === 3 ? radio : 0)
      m.fade(m.music, (1 - frame.night * 0.2) * (this.channel ? 1 - 0.88 * radio : 1), 0.35)
    }

    if (fire > 0.035 && t >= this.nextPop) {
      m.rustle(m.fire, t, random(1200, 4900), random(0.14, 0.42), random(0.025, 0.105), 0.001)
      m.tone(m.fire, t, random(380, 760), 0.048, 0.05, 130, 0.001)
      this.nextPop = t + random(0.02, 0.32)
    }

    const speed = frame.trainSpeed ?? 0
    if (train > 0.15 && speed > 0.5 && t >= this.nextClack) {
      // Paired axles roll over the same joint. Lengthen both gaps on approach.
      const interval = Math.max(0.32, Math.min(1.65, 7.9 / speed))
      const g = 0.07 * train
      m.tone(m.train, t, 86, g, 0.14, 48, 0.004)
      m.rustle(m.train, t + 0.01, 480, g * 1.4, 0.09, 0.003)
      m.tone(m.train, t + interval * 0.2, 82, g * 0.85, 0.13, 46, 0.004)
      this.nextClack = t + interval
    }

    if (frame.chimeDistance < 14 && t >= this.nextChime) {
      const atten = near(frame.chimeDistance, 6.5)
      const hz = [1174.66, 1318.51, 1567.98, 1760][Math.floor(Math.random() * 4)]
      m.tone(m.music, t, hz, 0.018 * atten, 2.2, hz, 0.01)
      this.nextChime = t + random(4.5, 9.5)
    }

    if (t >= this.nextNote) {
      const list = melodies[this.ambient]
      const hz = pitch(list[this.note++ % list.length])
      const attack = this.ambient === 'courtyard' ? 0.025 : 0.18
      const decay = this.ambient === 'courtyard' ? 3.8 : 5.5
      m.tone(m.music, t, hz, 0.024, decay, hz, attack)
      m.tone(m.music, t, hz * 2.001, 0.0055, 2.1, hz * 2, 0.05)
      this.nextNote = t + (this.note % 4 === 0 ? 5.4 : random(1.4, 2.8))
    }

    if (radio < 0.02) return
    if (this.channel === 1 && t >= this.nextBird) {
      const hz = random(1600, 2300)
      m.tone(m.breeze, t, hz, 0.028, 0.24, hz * 1.5, 0.045)
      m.tone(m.breeze, t + 0.21, hz * 1.34, 0.021, 0.18, hz * 0.94, 0.02)
      this.nextBird = t + random(1.2, 4.5)
    } else if (this.channel === 2 && t + 0.12 >= this.nextBeat) {
      const at = Math.max(t, this.nextBeat)
      m.beat(at, this.beat++)
      this.nextBeat = at + 60 / 72
    } else if (this.channel === 3 && t >= this.nextCricket) {
      const hz = random(3570, 4100)
      for (let i = 0; i < 5; i++) {
        m.tone(m.insects, t + i * 0.047, hz, 0.012, 0.041, hz * 1.034, 0.009)
      }
      this.nextCricket = t + random(0.46, 1.05)
    }
  }
}
