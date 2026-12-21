import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createBackgroundMusic } from '../lib/backgroundMusic.js'
import { FRASES, desbloquearVoz, hablar, precargarVoz } from '../lib/welcomeVoice.js'
import { SoundContext } from './soundContext.js'

// Cada visita empieza siempre con música y voz a este volumen
const VOLUMEN_INICIAL = 0.8
// Mientras habla la voz, la música baja a este porcentaje
const NIVEL_DURANTE_VOZ = 0.4

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

function SoundProvider({ children }) {
  const [volumen, setVolumen] = useState(VOLUMEN_INICIAL)
  const [silencio, setSilencio] = useState(false)
  const [sonando, setSonando] = useState(false)
  const [hablando, setHablando] = useState(false)

  const musicRef = useRef(null)
  const musicPromesaRef = useRef(null)
  const arrancandoRef = useRef(null)
  const sonandoRef = useRef(false)
  const nivelRef = useRef(0)
  const silencioRef = useRef(silencio)
  const vozRef = useRef(null)
  // Frases que no pudieron decirse porque el navegador aún no deja sonar audio
  const pendientesRef = useRef([])

  // Curva perceptual: el oído percibe el volumen de forma logarítmica
  const nivelBase = silencio ? 0 : volumen * volumen
  const nivel = hablando ? nivelBase * NIVEL_DURANTE_VOZ : nivelBase

  useEffect(() => {
    nivelRef.current = nivel
    musicRef.current?.setLevel(nivel)
  }, [nivel])

  useEffect(() => {
    silencioRef.current = silencio
    if (silencio) vozRef.current?.stop()
  }, [silencio])

  // Prepara la música y la voz desde el primer momento
  const obtenerMusica = useCallback(() => {
    musicPromesaRef.current ??= createBackgroundMusic().then((m) => (musicRef.current = m))
    return musicPromesaRef.current
  }, [])

  useEffect(() => {
    obtenerMusica()
    precargarVoz()
  }, [obtenerMusica])

  /** Intenta arrancar la música. Devuelve true si quedó sonando. */
  const iniciar = useCallback(() => {
    if (sonandoRef.current) return Promise.resolve(true)
    arrancandoRef.current ??= (async () => {
      try {
        const music = await obtenerMusica()
        music.setLevel(nivelRef.current)
        await music.start()
        sonandoRef.current = true
        setSonando(true)
        // Si la bienvenida quedó pendiente, se dice ahora completa
        const pendientes = pendientesRef.current.splice(0)
        if (pendientes.length) {
          setTimeout(async () => {
            for (const clave of pendientes) await decirRef.current(clave)
          }, 700)
        }
        return true
      } catch {
        return false
      } finally {
        arrancandoRef.current = null
      }
    })()
    return arrancandoRef.current
  }, [obtenerMusica])

  /** Dice una frase de bienvenida. Se resuelve cuando termina. */
  const decir = useCallback((clave, { onStart, onMarca } = {}) => {
    if (silencioRef.current || !sonandoRef.current) {
      if (!sonandoRef.current) pendientesRef.current.push(clave)
      // Sin voz, el texto mantiene el mismo ritmo
      onStart?.()
      setTimeout(() => onMarca?.(), FRASES[clave].marcaMs)
      return esperar(2500)
    }
    vozRef.current?.stop()
    const voz = hablar(clave, {
      onStart: () => {
        setHablando(true)
        onStart?.()
      },
      onMarca,
    })
    vozRef.current = voz
    return voz.terminado.then(() => {
      if (vozRef.current === voz) {
        vozRef.current = null
        setHablando(false)
      }
    })
  }, [])

  const callar = useCallback(() => vozRef.current?.stop(), [])

  const decirRef = useRef(decir)
  useEffect(() => {
    decirRef.current = decir
  }, [decir])

  // Si el navegador bloqueó el audio al cargar, arranca con el primer
  // clic, toque, tecla o desplazamiento del visitante.
  useEffect(() => {
    const eventos = ['pointerdown', 'keydown', 'touchstart', 'wheel']
    const alInteractuar = async () => {
      desbloquearVoz()
      if (await iniciar()) eventos.forEach((e) => window.removeEventListener(e, alInteractuar))
    }
    eventos.forEach((e) => window.addEventListener(e, alInteractuar, { passive: true }))
    return () => eventos.forEach((e) => window.removeEventListener(e, alInteractuar))
  }, [iniciar])

  // Pausa cuando la pestaña no está visible
  useEffect(() => {
    const onVisibility = () => {
      const m = musicRef.current
      if (!m || !sonandoRef.current) return
      if (document.hidden) {
        vozRef.current?.stop()
        m.suspend()
      } else m.resume()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const valor = useMemo(
    () => ({ volumen, setVolumen, silencio, setSilencio, sonando, hablando, iniciar, decir, callar }),
    [volumen, silencio, sonando, hablando, iniciar, decir, callar],
  )

  return <SoundContext.Provider value={valor}>{children}</SoundContext.Provider>
}

export default SoundProvider
