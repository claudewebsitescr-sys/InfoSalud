import { Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { alAbrirCortina } from '../lib/cortina.js'
import LimiteError from '../components/LimiteError.jsx'
import './Contacto.css'

gsap.registerPlugin(SplitText)

// Three.js se carga aparte para que el texto aparezca de inmediato
const EscenaContacto = lazy(() => import('../components/EscenaContacto.jsx'))

/*
 * Instagram:
 * - INSTAGRAM_CUENTA: el usuario real de la cuenta (sin @), el de los enlaces.
 * - INSTAGRAM_USUARIO: el nombre que se muestra en el botón.
 * Siempre entre comillas.
 */
const INSTAGRAM_CUENTA = 'infosalud_ai'
const INSTAGRAM_USUARIO = 'InfoSalud'

const INSTAGRAM_PERFIL = `https://www.instagram.com/${INSTAGRAM_CUENTA}/`
const INSTAGRAM_MENSAJE = `https://ig.me/m/${INSTAGRAM_CUENTA}`

function IconoInstagram() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="1" className="ct-icono__punto" />
    </svg>
  )
}

function IconoMensaje() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 12a8 8 0 1 1 3.4 6.5L4 20l1.3-3.6A8 8 0 0 1 4 12Z" />
      <path d="M8.5 13.5l2.6-2.8 2.2 1.9 2.2-2.6" />
    </svg>
  )
}

function Flecha() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Contacto() {
  const raizRef = useRef(null)

  useEffect(() => {
    document.body.classList.add('tema-oscuro')
    // En celular la página queda fija, sin scroll (ver Contacto.css)
    document.documentElement.classList.add('contacto-fijo')
    return () => {
      document.body.classList.remove('tema-oscuro')
      document.documentElement.classList.remove('contacto-fijo')
    }
  }, [])

  useLayoutEffect(() => {
    const mm = gsap.matchMedia()
    mm.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        // Todo se prepara ya (detrás de la cortina): dividir el título y dejar
        // la animación lista en pausa. Al abrirse la cortina solo se reproduce,
        // así el primer cuadro visible es liviano y la entrada corre fluida.
        const titulo = SplitText.create('.ct-titulo', {
          type: 'words',
          mask: 'words',
          wordsClass: 'ct-palabra',
        })
        const entrada = gsap
          .timeline({ paused: true, defaults: { ease: 'expo.out' } })
          .from(titulo.words, { yPercent: 110, duration: 1.3, stagger: 0.06 }, 0.35)
          .from('.ct-sub', { autoAlpha: 0, y: 14, duration: 1 }, 0.85)
          .from('.ct-cta', { autoAlpha: 0, y: 16, scale: 0.96, duration: 1 }, 1)
          .from('.ct-redes > *', { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.08 }, 1.2)
        return alAbrirCortina(() => entrada.play())
      },
      raizRef.current,
    )
    return () => mm.revert()
  }, [])

  return (
    <main className="ct" ref={raizRef}>
      <div className="ct-fondo" aria-hidden="true" />
      {/* Si la escena 3D falla, la página se muestra igual sin ella */}
      <LimiteError fallback={null}>
        <Suspense fallback={null}>
          <EscenaContacto className="ct-escena" />
        </Suspense>
      </LimiteError>
      <div className="ct-grano" aria-hidden="true" />

      <section className="ct-centro">
        <h1 className="ct-titulo">
          Hablemos de tecnología.
          <br />
          Tu consulta, lista para el futuro.
        </h1>

        <p className="ct-sub">
          ¿Dudas sobre los cursos, fechas o temas? Escríbenos y te respondemos.
        </p>

        <a className="ct-cta" href={INSTAGRAM_MENSAJE} target="_blank" rel="noopener noreferrer">
          <span className="ct-cta__texto">Escríbenos</span>
          <span className="ct-cta__flecha">
            <Flecha />
          </span>
        </a>
      </section>

      <nav className="ct-redes" aria-label="Instagram de InfoSalud">
        <a className="ct-red" href={INSTAGRAM_PERFIL} target="_blank" rel="noopener noreferrer">
          <IconoInstagram />
          <span className="ct-red__texto">
            <span className="ct-red__titulo">Instagram</span>
            <span className="ct-red__detalle">@{INSTAGRAM_USUARIO}</span>
          </span>
          <Flecha />
        </a>
        <a className="ct-red" href={INSTAGRAM_MENSAJE} target="_blank" rel="noopener noreferrer">
          <IconoMensaje />
          <span className="ct-red__texto">
            <span className="ct-red__titulo">Mensaje directo</span>
            <span className="ct-red__detalle">Respuesta por DM</span>
          </span>
          <Flecha />
        </a>
      </nav>
    </main>
  )
}

export default Contacto
