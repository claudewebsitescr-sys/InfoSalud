/*
 * Voz de bienvenida de InfoSalud.
 *
 * Es una sola frase continua (suena más natural que dos frases separadas):
 *   "Bienvenido a InfoSalud, aprende a usar la tecnología
 *    a favor de la medicina."
 *
 * Eventos para sincronizar la portada:
 *   - onStart: la voz empieza a hablar          → aparece el título
 *   - onMarca: la voz llega a "aprende a usar"  → aparece el subtítulo
 *
 * Si existe /public/audio/voz-bienvenida.mp3 (locución grabada) se usa ese
 * archivo; si no, la voz en español más natural del navegador.
 */
import { fileExists } from './backgroundMusic.js'

export const FRASES = {
  bienvenida: {
    texto: 'Bienvenido a InfoSalud, aprende a usar la tecnología a favor de la medicina.',
    archivo: '/audio/voz-bienvenida.mp3',
    // Palabra donde aparece el subtítulo
    marca: 'aprende',
    // Milisegundos desde que empieza la voz hasta mostrar el subtítulo.
    // Bájalo para que salga antes, súbelo para que salga después.
    marcaMs: 800,
    maxMs: 10000,
  },
}

const archivos = {}
const existe = (url) => (archivos[url] ??= fileExists(url))

let vocesPromesa = null

function cargarVoces() {
  const synth = window.speechSynthesis
  const voces = synth.getVoices()
  if (voces.length) return Promise.resolve(voces)
  return new Promise((resolve) => {
    const listo = () => resolve(synth.getVoices())
    synth.addEventListener('voiceschanged', listo, { once: true })
    setTimeout(listo, 1500)
  })
}

function puntuar(voz) {
  const nombre = voz.name.toLowerCase()
  const idioma = voz.lang.toLowerCase().replace('_', '-')
  let p = 0
  if (/natural|neural|online|premium|enhanced/.test(nombre)) p += 6
  if (nombre.includes('google')) p += 4
  // Acento latinoamericano primero, más cercano al de Costa Rica
  if (/es-(cr|mx|co|419|us|pa)/.test(idioma)) p += 3
  else if (idioma === 'es-es') p += 1
  if (!voz.localService) p += 1
  return p
}

function elegirVoz(voces) {
  const espanol = voces.filter((v) => v.lang?.toLowerCase().startsWith('es'))
  return espanol.sort((a, b) => puntuar(b) - puntuar(a))[0] || null
}

/**
 * Debe llamarse dentro de un clic o toque: "despierta" el motor de voz
 * (obligatorio en Safari/iPhone y Chrome) para que después hable sin demora.
 */
let vozDesbloqueada = false
export function desbloquearVoz() {
  if (vozDesbloqueada || !('speechSynthesis' in window)) return
  vozDesbloqueada = true
  const silencio = new SpeechSynthesisUtterance(' ')
  silencio.volume = 0
  window.speechSynthesis.speak(silencio)
}

/** Carga por adelantado las voces y comprueba el MP3, para que no haya demora al hablar. */
export function precargarVoz() {
  Object.values(FRASES).forEach((f) => existe(f.archivo))
  if ('speechSynthesis' in window) vocesPromesa ??= cargarVoces()
}

/**
 * Dice una frase. Devuelve { terminado, stop }:
 *  - terminado: promesa que se resuelve al acabar (o al agotarse el tiempo máximo)
 *  - stop(): corta la voz
 */
export function hablar(clave, { onStart, onMarca } = {}) {
  const { texto, archivo, marca, marcaMs, maxMs } = FRASES[clave]
  let resolver
  const terminado = new Promise((r) => (resolver = r))
  let hecho = false
  let detener = () => {}
  let empezo = false
  let marcado = false
  let relojMarca = 0

  const marcar = () => {
    if (marcado) return
    marcado = true
    clearTimeout(relojMarca)
    onMarca?.()
  }
  const empezar = () => {
    if (empezo) return
    empezo = true
    onStart?.()
    // Respaldo por tiempo: algunas voces no informan por qué palabra van
    relojMarca = setTimeout(marcar, marcaMs)
  }
  const fin = () => {
    if (hecho) return
    hecho = true
    clearTimeout(limite)
    empezar()
    marcar()
    resolver()
  }
  const limite = setTimeout(fin, maxMs)

  ;(async () => {
    if (await existe(archivo)) {
      if (hecho) return
      const audio = new Audio(archivo)
      audio.addEventListener('playing', empezar, { once: true })
      audio.addEventListener('ended', fin, { once: true })
      audio.addEventListener('error', fin, { once: true })
      detener = () => audio.pause()
      audio.play().catch(fin)
      return
    }

    if (!('speechSynthesis' in window)) {
      empezar()
      setTimeout(fin, 3000)
      return
    }

    const synth = window.speechSynthesis
    const voz = elegirVoz(await (vocesPromesa ??= cargarVoces()))
    if (hecho) return
    const frase = new SpeechSynthesisUtterance(texto)
    frase.lang = voz?.lang || 'es-MX'
    if (voz) frase.voice = voz
    frase.rate = 1
    frase.pitch = 1
    frase.volume = 1
    frase.onstart = empezar
    frase.onend = fin
    frase.onerror = fin
    // Sincronía exacta cuando la voz informa la palabra que está diciendo
    const indiceMarca = texto.toLowerCase().indexOf(marca)
    frase.onboundary = (e) => {
      if (e.charIndex >= indiceMarca - 1) marcar()
    }
    detener = () => synth.cancel()
    synth.cancel()
    synth.speak(frase)
  })()

  return {
    terminado,
    stop() {
      detener()
      fin()
    },
  }
}
