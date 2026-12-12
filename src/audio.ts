type Sound =
  | 'tap'
  | 'buy'
  | 'reward'
  | 'unlock'
  | 'open'
  | 'bubble'
  | 'perfect'
  | 'hatch'
  | 'dive'
  | 'prestige'
  | 'close'

// Each current carries a bass note and a shifting three-note voicing over it.
const chords = [
  [38, 57, 64, 66],
  [35, 54, 62, 69],
  [31, 54, 59, 62],
  [33, 52, 59, 62],
  [42, 57, 61, 64],
  [35, 57, 62, 66],
  [31, 54, 62, 69],
  [33, 52, 59, 64],
]
const scale = [62, 64, 66, 69, 71, 74, 76, 78, 81]
const phrases = [
  [3, 5, 6, 4],
  [6, 5, 3],
  [4, 3, 1, 0],
  [1, 3, 4],
  [5, 4, 3, 1, 3],
]
const cues = {
  buy: [66, 74],
  reward: [69, 74, 78, 81],
  unlock: [50, 57, 64, 66, 74],
  open: [62, 69],
  close: [69, 62],
  perfect: [74, 78, 81, 86],
  hatch: [62, 69, 71, 74, 78, 86],
  dive: [74, 69, 64, 57, 50],
  prestige: [38, 50, 57, 62, 66, 69, 76, 78, 81, 86],
}
const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12)
const drift = () => Math.random() * 2 - 1

function createGarden(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const mix = ctx.createGain()
  mix.connect(master)

  function noise(seconds: number, decay = 0) {
    const length = Math.floor(seconds * ctx.sampleRate)
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel)
      for (let i = 0; i < length; i++) data[i] = drift() * (decay ? (1 - i / length) ** decay : 1)
    }
    return buffer
  }

  // A soft, dark stereo tail shared by the instruments and the interface.
  const space = ctx.createConvolver()
  space.buffer = noise(2.8, 3.5)
  const damp = ctx.createBiquadFilter()
  damp.frequency.value = 2400
  const wet = ctx.createGain()
  wet.gain.value = 0.32
  mix.connect(space).connect(damp).connect(wet).connect(master)

  const ocean = ctx.createBufferSource()
  ocean.buffer = noise(5.3)
  ocean.loop = true
  const current = ctx.createBiquadFilter()
  current.type = 'bandpass'
  current.frequency.value = 230
  current.Q.value = 0.85
  const swell = ctx.createOscillator()
  swell.frequency.value = 0.082
  const depth = ctx.createGain()
  depth.gain.value = 85
  swell.connect(depth).connect(current.frequency)
  const tide = ctx.createGain()
  tide.gain.value = 0.092
  ocean.connect(current).connect(tide).connect(master)
  ocean.start()
  swell.start()

  function tone(
    time: number,
    hz: number,
    volume: number,
    duration: number,
    pan: number,
    attack = 0.009,
    endHz = hz,
  ) {
    const oscillator = ctx.createOscillator()
    const envelope = ctx.createGain()
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    oscillator.frequency.setValueAtTime(hz, time)
    if (endHz !== hz) oscillator.frequency.exponentialRampToValueAtTime(endHz, time + duration)
    const gain = envelope.gain
    gain.setValueAtTime(0, time)
    gain.linearRampToValueAtTime(volume, time + attack)
    if (attack > 1) {
      // Crossfade the pad with the following chord over four seconds.
      gain.linearRampToValueAtTime(volume * 0.8, time + duration * 0.56)
      gain.linearRampToValueAtTime(0, time + duration)
    } else gain.exponentialRampToValueAtTime(0.00001, time + duration)
    gain.linearRampToValueAtTime(0, time + duration + 0.01)
    oscillator.connect(envelope).connect(stereo).connect(mix)
    oscillator.start(time)
    oscillator.stop(time + duration + 0.02)
  }

  function chime(time: number, note: number, volume: number, duration: number, pan: number) {
    const hz = pitch(note)
    tone(time, hz, volume, duration, pan)
    tone(time, hz * 2.003, volume * 0.26, duration * 0.56, pan)
    tone(time, hz * 3.01, volume * 0.09, duration * 0.29, pan)
  }

  let bar = 0
  let nextBar = 0
  let timer: number | undefined
  function schedule() {
    const untilBar = nextBar - ctx.currentTime - 0.4
    if (untilBar <= 0) score()
    else timer = window.setTimeout(score, untilBar * 1000)
  }

  function score() {
    const t = Math.max(nextBar, ctx.currentTime + 0.02)
    const chord = chords[bar % chords.length]
    chord.forEach((note, i) => {
      const hz = pitch(note)
      const pan = i ? drift() * 0.65 : 0
      tone(t, hz, i ? 0.016 : 0.032, 13, pan, 3.2)
      tone(t, hz * 1.0025, 0.009, 12, -pan, 3.8, hz * 0.999)
    })
    if (bar % 4 !== 3) {
      const motif = phrases[Math.floor(Math.random() * phrases.length)]
      const pan = drift() * 0.42
      motif.forEach((step, i) => {
        const delay = 1.1 + i * 1.46 + drift() * 0.14
        chime(t + delay, scale[step], 0.024 + drift() * 0.006, 3.8, pan)
      })
    }
    const bubble = 370 + Math.random() * 180
    for (let i = 0; i < 3; i++) {
      const hz = bubble * (1 + i * 0.28)
      tone(t + 6.7 + i * 0.27, hz, 0.008 - i * 0.002, 0.29, -0.5, 0.016, hz * 1.7)
    }
    bar++
    nextBar = t + 8.8
    schedule()
  }

  let lastAction = -1
  let lastChime = -1
  let tap = 0
  function play(name: Sound) {
    if (ctx.state !== 'running') return
    const time = ctx.currentTime + 0.005
    // Let a reward ring through rapid collecting without stacking tap voices.
    const brief = name === 'open' || name === 'close' || name === 'buy'
    if (brief || name === 'tap' || name === 'bubble') {
      if (time - lastAction < 0.085) return
      lastAction = time
    } else {
      if (time - lastChime < 0.24) return
      lastChime = time
    }
    if (name === 'tap' || name === 'bubble') {
      const hz = pitch(scale[(tap++ % 5) + 1])
      const pan = drift() * 0.3
      tone(time, hz * 0.72, 0.051, 0.16, pan, 0.007, hz * 1.64)
      if (name === 'bubble') {
        tone(time + 0.07, hz, 0.048, 0.22, -pan, 0.009, hz * 2)
      } else {
        tone(time, hz, 0.028, 0.38, pan)
      }
      return
    }
    const duration = brief ? 0.56 : name === 'prestige' ? 3.3 : 1.7
    const spacing = brief ? 0.065 : name === 'perfect' ? 0.075 : 0.15
    cues[name].forEach((note, i) => {
      const volume = brief && name !== 'buy' ? 0.032 : 0.058 - i * 0.0025
      chime(time + i * spacing, note, volume, duration, drift() * 0.24)
    })
  }

  let enabled = false
  let fadeTimer: number | undefined
  function sync() {
    window.clearTimeout(fadeTimer)
    const audible = enabled && !document.hidden
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(audible ? 1.16 : 0, now, audible ? 0.045 : 0.012)
    if (audible) {
      void ctx.resume().catch(() => {})
      if (timer === undefined) schedule()
    } else {
      window.clearTimeout(timer)
      timer = undefined
      fadeTimer = window.setTimeout(() => {
        void ctx.suspend().catch(() => {})
      }, 90)
    }
  }
  document.addEventListener('visibilitychange', sync)
  return {
    set(enabledNow: boolean) {
      enabled = enabledNow
      sync()
    },
    play(name: Sound) {
      if (enabled && !document.hidden) play(name)
    },
  }
}

let garden: ReturnType<typeof createGarden> | undefined

export function setAudio(enabled: boolean): void {
  if (enabled && !garden) {
    if (typeof AudioContext === 'undefined') return
    let ctx: AudioContext | undefined
    try {
      ctx = new AudioContext()
      garden = createGarden(ctx)
    } catch {
      void ctx?.close().catch(() => {})
      return
    }
  }
  garden?.set(enabled)
}

export function playSound(name: Sound): void {
  garden?.play(name)
}
