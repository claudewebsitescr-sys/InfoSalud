import { useEffect, useRef, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import AudioPlayer from './components/AudioPlayer.jsx'
import Intro from './components/Intro.jsx'
import TransicionPagina from './components/TransicionPagina.jsx'
import Home from './pages/Home.jsx'
import Proximamente from './pages/Proximamente.jsx'
import SobreMi from './pages/SobreMi.jsx'
import Contacto from './pages/Contacto.jsx'
import { useSound } from './context/soundContext.js'
import { desbloquearVoz } from './lib/welcomeVoice.js'

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

const paginaCargada = () =>
  document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((r) => window.addEventListener('load', r, { once: true }))

// El navegador ya recibió un clic/toque del visitante en esta página
const huboInteraccion = () => navigator.userActivation?.hasBeenActive ?? false

// cargando → (esperando toque) → saliendo → listo
function App() {
  const { iniciar } = useSound()
  const [fase, setFase] = useState('cargando')
  const saliendoRef = useRef(false)

  const salir = () => {
    if (saliendoRef.current) return
    saliendoRef.current = true
    setFase('saliendo')
    setTimeout(() => setFase('listo'), 1000)
  }

  // Cuando todo cargó y la barra terminó, arranca la música y el sitio
  useEffect(() => {
    let vivo = true
    ;(async () => {
      const minimo = esperar(1400) // lo que dura la animación de la barra
      await Promise.all([paginaCargada(), document.fonts?.ready])
      await minimo
      if (!vivo) return
      // Sin un toque previo el navegador silencia música y voz, y se
      // perdería la sincronización: se espera un único toque para entrar.
      if (huboInteraccion() && (await iniciar())) salir()
      else if (vivo) setFase('esperando')
    })()
    return () => {
      vivo = false
    }
  }, [iniciar])

  // Un toque en cualquier parte de la pantalla de carga: arranca todo a la vez
  useEffect(() => {
    if (fase !== 'esperando') return
    const entrar = (e) => {
      if (e.type === 'keydown' && !['Enter', ' ', 'Spacebar'].includes(e.key)) return
      desbloquearVoz()
      iniciar().then(salir)
    }
    window.addEventListener('pointerdown', entrar)
    window.addEventListener('keydown', entrar)
    return () => {
      window.removeEventListener('pointerdown', entrar)
      window.removeEventListener('keydown', entrar)
    }
  }, [fase, iniciar])

  const sitioVisible = fase === 'saliendo' || fase === 'listo'

  return (
    <>
      {fase !== 'listo' && <Intro fase={fase} />}
      {sitioVisible && (
        <>
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sobre-mi" element={<SobreMi />} />
            <Route path="/contacto" element={<Contacto />} />
            <Route path="/cursos" element={<Proximamente titulo="Cursos" />} />
            <Route path="*" element={<Proximamente titulo="Página no encontrada" />} />
          </Routes>
          <AudioPlayer />
          <TransicionPagina />
        </>
      )}
    </>
  )
}

export default App
