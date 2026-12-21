import { Fragment, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import NeuralField from '../components/NeuralField.jsx'
import { useSound } from '../context/soundContext.js'
import './Home.css'

// Three.js pesa: se carga aparte para no retrasar el texto del hero
const RobotAsistente = lazy(() => import('../components/RobotAsistente.jsx'))

const TEMAS = [
  'Expediente clínico digital',
  'Inteligencia artificial',
  'Telemedicina',
  'Análisis de datos clínicos',
  'Imagenología digital',
  'Ciberseguridad y privacidad',
  'Herramientas para la consulta',
]

const ETIQUETAS = [
  { texto: 'Diagnóstico', clase: 'tag--a' },
  { texto: 'Imagenología', clase: 'tag--b' },
  { texto: 'Triage', clase: 'tag--c' },
]

// Trazo de electrocardiograma (se repite a lo ancho)
const ECG =
  'M0 60 H140 L152 52 L162 60 H190 L200 72 L214 8 L228 100 L240 60 H272 L290 46 L310 60 H460 ' +
  'L472 52 L482 60 H510 L520 72 L534 8 L548 100 L560 60 H592 L610 46 L630 60 H780 ' +
  'L792 52 L802 60 H830 L840 72 L854 8 L868 100 L880 60 H912 L930 46 L950 60 H1100 ' +
  'L1112 52 L1122 60 H1150 L1160 72 L1174 8 L1188 100 L1200 60 H1232 L1250 46 L1270 60 H1440'

// El espacio va fuera de cada palabra: dentro de la caja animada
// el navegador lo elimina y las palabras quedan pegadas.
function Palabras({ texto, desde = 0 }) {
  const palabras = texto.split(' ')
  return palabras.map((p, i) => (
    <Fragment key={`${p}-${i}`}>
      <span className="reveal">
        <span className="reveal__inner" style={{ '--d': `${desde + i * 0.08}s` }}>
          {p}
        </span>
      </span>
      {i < palabras.length - 1 && ' '}
    </Fragment>
  ))
}

// La bienvenida hablada se da solo la primera vez que se abre la portada
let saludoDado = false

function Home() {
  const visualRef = useRef(null)
  const { decir, callar } = useSound()
  // 0: nada · 1: título visible · 2: subtítulo visible
  const [fase, setFase] = useState(0)

  /*
   * Secuencia sincronizada en tiempo real con la voz:
   *  1. El título aparece en el instante en que la voz empieza
   *     a decir "Bienvenido a InfoSalud".
   *  2. El subtítulo aparece cuando la voz llega a "aprende a usar...",
   *     dentro de la misma frase, sin pausa.
   * Los tiempos los marca el evento de inicio real de la voz, no un reloj fijo.
   */
  useEffect(() => {
    let vivo = true
    const timers = []
    const t = (fn, ms) => timers.push(setTimeout(fn, ms))
    const verTitulo = () => vivo && setFase((f) => Math.max(f, 1))
    const verSubtitulo = () => vivo && setFase(2)

    if (saludoDado) {
      t(verTitulo, 200)
      t(verSubtitulo, 1000)
    } else {
      t(() => {
        saludoDado = true
        t(verTitulo, 800) // respaldo si la voz no arranca
        t(verSubtitulo, 1800) // respaldo si la voz no arranca
        decir('bienvenida', { onStart: verTitulo, onMarca: verSubtitulo })
      }, 250)
      t(() => {
        verTitulo()
        verSubtitulo()
      }, 9000)
    }

    return () => {
      vivo = false
      timers.forEach(clearTimeout)
      callar()
    }
  }, [decir, callar])

  // Paralaje sutil del bloque visual con el cursor
  useEffect(() => {
    const el = visualRef.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const onMove = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const x = (e.clientX / window.innerWidth - 0.5) * 2
        const y = (e.clientY / window.innerHeight - 0.5) * 2
        el.style.setProperty('--px', x.toFixed(3))
        el.style.setProperty('--py', y.toFixed(3))
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return (
    <main className="home">
      <section className={`hero ${fase >= 1 ? 'hero--titulo' : ''} ${fase >= 2 ? 'hero--sub' : ''}`}>
        <div className="hero__bg" aria-hidden="true">
          <div className="hero__glow hero__glow--1" />
          <div className="hero__glow hero__glow--2" />
          <div className="hero__grid" />
          <NeuralField className="hero__canvas" />
        </div>

        <div className="hero__inner">
          <div className="hero__content">
            <p className="hero__eyebrow">
              <span className="hero__live" aria-hidden="true" />
              Informática aplicada a la medicina
            </p>

            <h1 className="hero__title">
              <span className="hero__line">
                <Palabras texto="Bienvenido a" desde={0} />
              </span>
              <span className="hero__line">
                <span className="reveal">
                  <span className="reveal__inner hero__brand" style={{ '--d': '0.45s' }}>
                    Info<em>Salud</em>
                  </span>
                </span>
              </span>
            </h1>

            <p className="hero__subtitle">
              Aprende a usar la <strong>tecnología</strong>
              <br className="hero__br" /> a favor de la medicina.
            </p>

            <div className="hero__actions">
              <Link to="/cursos" className="btn btn--primary">
                <span>Ver cursos</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <Link to="/sobre-mi" className="btn btn--ghost">
                Cronograma
              </Link>
            </div>
          </div>

          <div className="hero__visual" ref={visualRef} aria-hidden="true">
            <div className="scan">
              <Suspense fallback={<div className="robot" />}>
                <RobotAsistente />
              </Suspense>

              {ETIQUETAS.map((e) => (
                <span key={e.texto} className={`tag ${e.clase}`}>
                  <i />
                  {e.texto}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="ecg" aria-hidden="true">
          <svg viewBox="0 0 1440 110" preserveAspectRatio="none">
            <path className="ecg__base" d={ECG} pathLength="1000" />
            <path className="ecg__pulse" d={ECG} pathLength="1000" />
          </svg>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...TEMAS, ...TEMAS].map((t, i) => (
            <span className="marquee__item" key={i}>
              {t}
              <svg viewBox="0 0 12 12">
                <path d="M6 1v10M1 6h10" />
              </svg>
            </span>
          ))}
        </div>
      </div>
    </main>
  )
}

export default Home
