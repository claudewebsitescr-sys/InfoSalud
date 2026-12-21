/*
 * Música de fondo de InfoSalud.
 *
 * 1. Si existe /public/audio/fondo.mp3 se reproduce ese archivo en bucle.
 * 2. Si no existe, se genera en el navegador una pieza ambiental suave
 *    (acordes tipo "pad" con reverberación y notas sueltas), sin derechos
 *    de autor ni archivos pesados.
 *
 * Ambos modos exponen la misma interfaz: start(), setLevel(0..1), dispose().
 */

export const AUDIO_FILE = '/audio/fondo.mp3'

// Volumen máximo real: la música debe quedarse en segundo plano.
const MAX_FILE_VOLUME = 0.85
const MAX_SYNTH_GAIN = 1.2

export async function fileExists(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' })
    const type = res.headers.get('content-type') || ''
    return res.ok && type.startsWith('audio')
  } catch {
    return false
  }
}

/* ---------------- Modo archivo ---------------- */

function createFilePlayer(url) {
  const audio = new Audio(url)
  audio.loop = true
  audio.preload = 'auto'
  audio.volume = 0
  let target = 0
  let raf = 0

  // Fundido suave al cambiar el volumen
  const fadeTo = (value) => {
    target = value
    cancelAnimationFrame(raf)
    const step = () => {
      const diff = target - audio.volume
      if (Math.abs(diff) < 0.005) {
        audio.volume = target
        return
      }
      audio.volume = Math.min(1, Math.max(0, audio.volume + diff * 0.08))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }

  return {
    async start() {
      await audio.play()
    },
    setLevel(level) {
      fadeTo(level * MAX_FILE_VOLUME)
    },
    suspend() {
      audio.pause()
    },
    resume() {
      return audio.play().catch(() => {})
    },
    dispose() {
      cancelAnimationFrame(raf)
      audio.pause()
      audio.src = ''
    },
  }
}

/* ---------------- Modo generativo ---------------- */

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12)

// Progresión cálida y tranquila: Fmaj9 – Am7 – Dm9 – Csus2/E
const PROGRESION = [
  [41, 53, 57, 60, 64, 67],
  [45, 52, 57, 60, 64, 67],
  [38, 50, 57, 60, 64, 65],
  [40, 48, 55, 60, 62, 67],
]
const DURACION_ACORDE = 9 // segundos

function createImpulse(ctx, seconds, decay) {
  const rate = ctx.sampleRate
  const length = Math.floor(rate * seconds)
  const impulse = ctx.createBuffer(2, length, rate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
    }
  }
  return impulse
}

function createSynthPlayer() {
  const AC = window.AudioContext || window.webkitAudioContext
  const ctx = new AC()

  const master = ctx.createGain()
  master.gain.value = 0

  const bus = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 1600
  tone.Q.value = 0.4

  const reverb = ctx.createConvolver()
  reverb.buffer = createImpulse(ctx, 5, 2.8)
  const wet = ctx.createGain()
  wet.gain.value = 0.7
  const dry = ctx.createGain()
  dry.gain.value = 0.45

  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -20
  comp.ratio.value = 3

  bus.connect(tone)
  tone.connect(dry).connect(master)
  tone.connect(reverb).connect(wet).connect(master)
  master.connect(comp).connect(ctx.destination)

  // Movimiento lento del filtro para que el sonido "respire"
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  lfo.frequency.value = 0.05
  lfoGain.gain.value = 500
  lfo.connect(lfoGain).connect(tone.frequency)
  lfo.start()

  const playPadNote = (midi, when, dur) => {
    const f = midiToHz(midi)
    const env = ctx.createGain()
    const peak = midi < 48 ? 0.05 : 0.028
    env.gain.setValueAtTime(0, when)
    env.gain.linearRampToValueAtTime(peak, when + 3.2)
    env.gain.setValueAtTime(peak, when + dur - 1)
    env.gain.linearRampToValueAtTime(0, when + dur + 3.5)
    env.connect(bus)

    ;[-6, 6].forEach((detune, i) => {
      const osc = ctx.createOscillator()
      osc.type = i === 0 ? 'sine' : 'triangle'
      osc.frequency.value = f
      osc.detune.value = detune
      osc.connect(env)
      osc.start(when)
      osc.stop(when + dur + 4)
    })
  }

  const playBell = (midi, when) => {
    const f = midiToHz(midi)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, when)
    env.gain.linearRampToValueAtTime(0.045, when + 0.02)
    env.gain.exponentialRampToValueAtTime(0.0001, when + 3.2)
    env.connect(bus)

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = f
    const over = ctx.createOscillator()
    over.type = 'sine'
    over.frequency.value = f * 2.01
    const overGain = ctx.createGain()
    overGain.gain.value = 0.18
    osc.connect(env)
    over.connect(overGain).connect(env)
    osc.start(when)
    over.start(when)
    osc.stop(when + 3.4)
    over.stop(when + 3.4)
  }

  let index = 0
  let nextTime = 0
  let timer = 0

  const scheduleChord = (when) => {
    const acorde = PROGRESION[index % PROGRESION.length]
    acorde.forEach((n) => playPadNote(n, when, DURACION_ACORDE))

    // Notas sueltas, espaciadas y aleatorias, una octava arriba
    const agudas = acorde.slice(2).map((n) => n + 12)
    for (let t = 1.5; t < DURACION_ACORDE; t += 1.5) {
      if (Math.random() < 0.45) {
        const nota = agudas[Math.floor(Math.random() * agudas.length)]
        playBell(nota, when + t + Math.random() * 0.3)
      }
    }
    index++
  }

  const tick = () => {
    while (nextTime < ctx.currentTime + 1.5) {
      scheduleChord(nextTime)
      nextTime += DURACION_ACORDE
    }
  }

  return {
    async start() {
      // Sin interacción previa, el navegador puede dejar el audio en pausa:
      // en ese caso se avisa con un error para mostrar la pantalla de entrada.
      await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 400))])
      if (ctx.state !== 'running') throw new Error('Reproducción bloqueada por el navegador')
      if (!timer) {
        nextTime = ctx.currentTime + 0.1
        tick()
        timer = window.setInterval(tick, 500)
      }
    },
    setLevel(level) {
      master.gain.setTargetAtTime(level * MAX_SYNTH_GAIN, ctx.currentTime, 0.35)
    },
    suspend() {
      return ctx.suspend()
    },
    resume() {
      return ctx.resume()
    },
    dispose() {
      window.clearInterval(timer)
      ctx.close()
    },
  }
}

export async function createBackgroundMusic() {
  if (await fileExists(AUDIO_FILE)) {
    return createFilePlayer(AUDIO_FILE)
  }
  return createSynthPlayer()
}
