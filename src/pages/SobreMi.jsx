import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import './SobreMi.css'

gsap.registerPlugin(ScrollTrigger, SplitText)

/*
 * Fotos de la página.
 * Guarda tus fotos en  public/images/sobre-mi/  con estos nombres
 * (o cambia las rutas). Mientras no existan se muestra un recuadro de respaldo.
 */
const FOTOS = {
  retrato: {
    src: '/images/sobre-mi/Pacientes.jpg',
    // En celular se usa una versión vertical de la misma foto
    movil: '/images/sobre-mi/pacientes-movil.jpg',
    alt: 'Atención centrada en el paciente',
  },
  ia: { src: '/images/sobre-mi/Ia.jpg', alt: 'Inteligencia artificial aplicada a la salud' },
  informatica: { src: '/images/sobre-mi/Informatica%20medica.jpg', alt: 'Informática médica e historias de salud electrónicas' },
  datos: { src: '/images/sobre-mi/analisis-datos.jpg', alt: 'Análisis de datos en salud' },
  investigacion: { src: '/images/sobre-mi/investigacion-salud.jpg', alt: 'Investigación científica en salud' },
  sistemas: { src: '/images/sobre-mi/SistemasInformacion.jpg', alt: 'Sistemas de información hospitalaria' },
}

const LEMA = ['Tecnología', 'con', 'criterio']
const anio = new Date().getFullYear()

// Áreas de especialización
const AREAS = [
  {
    titulo: 'IA en Salud',
    texto:
      'Aplicaciones de inteligencia artificial para diagnóstico, predicción clínica y optimización de procesos sanitarios.',
    foto: FOTOS.ia,
  },
  {
    titulo: 'Informática Médica',
    texto:
      'Gestión del conocimiento clínico, historias de salud electrónicas y estándares internacionales de interoperabilidad.',
    foto: FOTOS.informatica,
  },
  {
    titulo: 'Análisis de Datos',
    texto:
      'Minería de datos en salud, epidemiología computacional y visualización de indicadores clínicos y poblacionales.',
    foto: FOTOS.datos,
  },
  {
    titulo: 'Investigación en Salud',
    texto:
      'Metodología de investigación, publicaciones científicas y proyectos de innovación con impacto regional.',
    foto: FOTOS.investigacion,
  },
  {
    titulo: 'Sistemas de Información',
    texto:
      'Diseño, implementación y evaluación de sistemas de información hospitalaria y de salud pública.',
    foto: FOTOS.sistemas,
  },
]

const VALORES = [
  {
    titulo: 'Excelencia académica',
    texto: 'Estándares internacionales en cada programa, curso y publicación que desarrollamos.',
  },
  {
    titulo: 'Innovación responsable',
    texto: 'Aplicamos tecnología de vanguardia con rigor ético y enfoque en el bienestar humano.',
  },
  {
    titulo: 'Colaboración global',
    texto: 'Trabajamos en red con instituciones de 15 países para ampliar el impacto de nuestro trabajo.',
  },
  {
    titulo: 'Impacto social',
    texto:
      'Cada proyecto y programa está orientado a mejorar los sistemas de salud y la atención al paciente.',
  },
]

/* ---------- Piezas pequeñas ---------- */

function Cruz({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 37 30" aria-hidden="true">
      <path d="M18.5 3v24M6.5 15h24" />
    </svg>
  )
}

function Foto({ foto, className = '' }) {
  const [falla, setFalla] = useState(false)
  const [reintento, setReintento] = useState(false)
  // Si la foto no carga (red móvil inestable), se pide otra vez con otra URL
  // una sola vez antes de mostrar el recuadro de respaldo
  const alFallar = () => (reintento ? setFalla(true) : setReintento(true))
  const sufijo = reintento ? '?reintento=1' : ''
  const src = foto.src + sufijo
  const img = <img key={src} src={src} alt={foto.alt} loading="lazy" decoding="async" onError={alFallar} />
  return (
    <figure className={`sm-foto ${className}`}>
      {falla ? (
        <div className="sm-foto__respaldo" role="img" aria-label={foto.alt}>
          <Cruz />
        </div>
      ) : foto.movil ? (
        <picture key={src}>
          <source media="(max-width: 560px)" srcSet={foto.movil + sufijo} />
          {img}
        </picture>
      ) : (
        img
      )}
    </figure>
  )
}

// Texto que "rueda" hacia arriba al pasar el cursor
function Rodar({ children }) {
  return (
    <span className="rodar">
      <span className="rodar__a">{children}</span>
      <span className="rodar__b" aria-hidden="true">
        {children}
      </span>
    </span>
  )
}

function PistaScroll() {
  return (
    <div className="sm-pista" aria-hidden="true">
      <i className="sm-hair sm-hair--v" />
      <span className="t10">Desliza para explorar</span>
      <svg className="sm-pista__flechas" viewBox="0 0 14 22">
        <path d="M1 2l6 5 6-5" />
        <path d="M1 8l6 5 6-5" />
        <path d="M1 14l6 5 6-5" />
      </svg>
    </div>
  )
}

/* ---------- Página ---------- */

function SobreMi() {
  const raizRef = useRef(null)
  const marcaRef = useRef(null)

  // Fondo oscuro también fuera del contenido (rebote del scroll en móvil)
  useEffect(() => {
    document.body.classList.add('tema-oscuro')
    return () => document.body.classList.remove('tema-oscuro')
  }, [])

  // La palabra gigante del pie ocupa siempre todo el ancho
  useLayoutEffect(() => {
    const el = marcaRef.current
    if (!el) return
    const ajustar = () => {
      el.style.fontSize = '100px'
      const ancho = el.parentElement.clientWidth
      el.style.fontSize = `${(100 * ancho) / el.scrollWidth}px`
      ScrollTrigger.refresh()
    }
    const ro = new ResizeObserver(ajustar)
    ro.observe(el.parentElement)
    document.fonts?.ready.then(ajustar)
    return () => ro.disconnect()
  }, [])

  // Celular: mientras la foto del paciente ocupa la pantalla, se quita la
  // franja oscura del nav; el logo y el menú siguen visibles encima
  useEffect(() => {
    const html = document.documentElement
    const film = document.querySelector('.sm-film')
    const movil = window.matchMedia('(max-width: 760px)')
    if (!film) return
    let raf = 0
    const revisar = () => {
      raf = 0
      const r = film.getBoundingClientRect()
      // La franja vuelve solo cuando la foto ya salió por completo de la pantalla
      html.classList.toggle('film-completo', movil.matches && r.top <= 0 && r.bottom > 0)
    }
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(revisar)
    }
    revisar()
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
      html.classList.remove('film-completo')
    }
  }, [])

  useLayoutEffect(() => {
    const raiz = raizRef.current
    const mm = gsap.matchMedia()

    mm.add(
      '(prefers-reduced-motion: no-preference)',
      () => {
        /* Entrada del hero */
        const intro = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.15 })
        intro
          .from('.sm-hero .sm-word', { yPercent: 105, duration: 1.4, stagger: 0.09 })
          .from('.sm-hero .sm-hair--v', { scaleY: 0, duration: 1, stagger: 0.08 }, 0.4)
          .from('.sm-hero__intro', { autoAlpha: 0, y: 16, duration: 1.1 }, 0.7)
          .from('.sm-pista > *', { autoAlpha: 0, y: 6, duration: 0.8, stagger: 0.08 }, 0.9)

        /* El lema se aleja al hacer scroll */
        gsap.to('.sm-hero__tagline', {
          yPercent: -18,
          autoAlpha: 0.15,
          ease: 'none',
          scrollTrigger: { trigger: '.sm-hero', start: 'top top', end: 'bottom top', scrub: true },
        })

        /* Párrafos: las líneas suben desde una máscara */
        gsap.utils.toArray('[data-lineas]').forEach((p) => {
          SplitText.create(p, {
            type: 'lines',
            mask: 'lines',
            linesClass: 'sm-linea',
            autoSplit: true,
            onSplit: (s) =>
              gsap.from(s.lines, {
                yPercent: 110,
                duration: 1.1,
                stagger: 0.07,
                ease: 'expo.out',
                scrollTrigger: { trigger: p, start: 'top 82%' },
              }),
          })
        })

        /* Líneas finas que se "dibujan" */
        gsap.utils.toArray('[data-trazo]').forEach((el) => {
          gsap.from(el, {
            scaleX: 0,
            duration: 1.4,
            ease: 'expo.inOut',
            scrollTrigger: { trigger: el, start: 'top 90%' },
          })
        })

        /* Elementos que aparecen */
        gsap.utils.toArray('[data-aparece]').forEach((el) => {
          gsap.from(el, {
            autoAlpha: 0,
            y: 24,
            duration: 1.1,
            ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 88%' },
          })
        })

        /* Película: el marco se abre hasta ocupar la pantalla */
        const film = gsap.timeline({
          scrollTrigger: { trigger: '.sm-film', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        })
        film
          .fromTo(
            '.sm-film__marco',
            { clipPath: 'inset(22% 26% 22% 26%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.inOut' },
          )
          .fromTo('.sm-film__marco .sm-foto', { scale: 1.3 }, { scale: 1, ease: 'power2.inOut' }, 0)
          .fromTo('.sm-film__leyenda', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0.55)
          .from('.sm-film__frase .sm-word', { yPercent: 105, stagger: 0.06, duration: 0.3 }, 0.6)

        /* Áreas y valores: cada fila entra por partes */
        gsap.utils.toArray('.sm-pilar, .sm-valor').forEach((fila) => {
          gsap.from(fila.querySelectorAll('.t10, .sm-word, .sm-pilar__texto, .sm-valor__texto, .sm-foto'), {
            yPercent: 40,
            autoAlpha: 0,
            duration: 1.1,
            stagger: 0.07,
            ease: 'expo.out',
            scrollTrigger: { trigger: fila, start: 'top 85%' },
          })
        })

        /* Cierre */
        gsap.from('.sm-cierre__titulo .sm-word', {
          yPercent: 105,
          duration: 1.3,
          stagger: 0.08,
          ease: 'expo.out',
          scrollTrigger: { trigger: '.sm-cierre__titulo', start: 'top 85%' },
        })
        gsap.from('.sm-marca__letra', {
          yPercent: 100,
          duration: 1.2,
          stagger: 0.05,
          ease: 'expo.out',
          scrollTrigger: { trigger: '.sm-marca', start: 'top 98%' },
        })
      },
      raiz,
    )

    return () => mm.revert()
  }, [])

  return (
    <main className="sm" ref={raizRef}>
      <div className="sm-grano" aria-hidden="true" />

      {/* ---------- Hero ---------- */}
      <section className="sm-hero">
        <div className="sm-hero__brillo" aria-hidden="true" />

        <h1 className="sm-hero__tagline" aria-label={LEMA.join(' ')}>
          {LEMA.map((p) => (
            <span className="sm-mask" key={p} aria-hidden="true">
              <span className="sm-word">{p}</span>
            </span>
          ))}
        </h1>

        <p className="sm-hero__intro">Llevamos la tecnología a la medicina.</p>

        <PistaScroll />
      </section>

      {/* ---------- Manifiesto ---------- */}
      <section className="sm-manifiesto">
        <div className="sm-etiqueta">
          <span className="t10">01</span>
          <i className="sm-hair sm-hair--h" data-trazo aria-hidden="true" />
          <span className="t10">Misión · Por qué existimos</span>
        </div>

        <div className="sm-manifiesto__cuerpo">
          <div className="sm-manifiesto__sangria" aria-hidden="true">
            <i className="sm-hair sm-hair--corta" />
          </div>
          <p className="sm-serif sm-manifiesto__texto" data-lineas>
            Impulsar la <em>transformación digital del sector salud</em> mediante la formación de
            profesionales de excelencia, la investigación aplicada y el desarrollo de soluciones
            tecnológicas que mejoren la calidad de vida de las personas.
          </p>
        </div>
      </section>

      {/* ---------- Película ---------- */}
      <section className="sm-film">
        <div className="sm-film__pantalla">
          <div className="sm-film__marco">
            <Foto foto={FOTOS.retrato} />
            <div className="sm-film__velo" aria-hidden="true" />
            <div className="sm-film__leyenda">
              <span className="t10">Instructor</span>
              <span className="t10">InfoSalud — {anio}</span>
            </div>
            <p className="sm-film__frase" aria-label="El paciente primero">
              {['El', 'paciente', 'primero'].map((p) => (
                <span className="sm-mask" key={p} aria-hidden="true">
                  <span className="sm-word">{p}</span>
                </span>
              ))}
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Visión ---------- */}
      <section className="sm-manifiesto sm-manifiesto--vision">
        <div className="sm-etiqueta">
          <span className="t10">02</span>
          <i className="sm-hair sm-hair--h" data-trazo aria-hidden="true" />
          <span className="t10">Visión · Hacia dónde vamos</span>
        </div>

        <div className="sm-manifiesto__cuerpo">
          <div className="sm-manifiesto__sangria" aria-hidden="true">
            <i className="sm-hair sm-hair--corta" />
          </div>
          <p className="sm-serif sm-manifiesto__texto" data-lineas>
            Ser el <em>centro de referencia latinoamericano</em> en informática médica e
            inteligencia artificial en salud, reconocido por la calidad de su formación, la
            relevancia de su investigación y el impacto de sus proyectos en sistemas de salud de
            la región.
          </p>
        </div>
      </section>

      {/* ---------- Áreas de especialización ---------- */}
      <section className="sm-pilares">
        <div className="sm-etiqueta">
          <span className="t10">03</span>
          <i className="sm-hair sm-hair--h" data-trazo aria-hidden="true" />
          <span className="t10">Áreas de especialización · Lo que hacemos</span>
        </div>

        <p className="sm-serif sm-seccion__intro" data-lineas>
          Integramos conocimiento científico, tecnología avanzada y experiencia clínica para
          transformar los sistemas de salud.
        </p>

        <ol className="sm-pilares__lista">
          {AREAS.map((p, i) => (
            <li className="sm-pilar" key={p.titulo}>
              <span className="t10 sm-pilar__num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="sm-pilar__titulo">
                <span className="sm-mask">
                  <span className="sm-word">{p.titulo}</span>
                </span>
              </h3>
              <p className="sm-serif sm-pilar__texto">{p.texto}</p>
              <Foto foto={p.foto} className="sm-pilar__foto" />
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Valores ---------- */}
      <section className="sm-valores">
        <div className="sm-etiqueta">
          <span className="t10">04</span>
          <i className="sm-hair sm-hair--h" data-trazo aria-hidden="true" />
          <span className="t10">Nuestros valores · Cómo lo hacemos</span>
        </div>

        <p className="sm-serif sm-seccion__intro" data-lineas>
          Los principios que guían cada decisión, programa y proyecto de InfoSalud.
        </p>

        <ul className="sm-valores__lista">
          {VALORES.map((v, i) => (
            <li className="sm-valor" key={v.titulo}>
              <span className="t10 sm-valor__num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="sm-valor__titulo">
                <span className="sm-mask">
                  <span className="sm-word">{v.titulo}</span>
                </span>
              </h3>
              <p className="sm-serif sm-valor__texto">{v.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Cierre ---------- */}
      <section className="sm-cierre">
        <div className="sm-etiqueta">
          <span className="t10">05</span>
          <i className="sm-hair sm-hair--h" data-trazo aria-hidden="true" />
          <span className="t10">Sobre InfoSalud</span>
        </div>

        <h2 className="sm-cierre__titulo" aria-label="Sobre InfoSalud">
          {['Sobre', 'InfoSalud'].map((p) => (
            <span className="sm-mask" key={p} aria-hidden="true">
              <span className="sm-word">{p}</span>
            </span>
          ))}
        </h2>

        <p className="sm-serif sm-cierre__texto" data-lineas>
          Formamos profesionales de la salud capaces de usar la tecnología con criterio. Desde el
          expediente digital hasta la inteligencia artificial, convertimos herramientas complejas
          en conocimiento práctico para la consulta diaria en Costa Rica.
        </p>

        <Link to="/cursos" className="sm-cta" data-aparece>
          <span className="t10">
            <Rodar>Ver cursos</Rodar>
          </span>
        </Link>

        <footer className="sm-pie">
          <Cruz className="sm-pie__monograma" />
          <p className="sm-pie__copy">© {anio} InfoSalud. Todos los derechos reservados.</p>
          <div className="sm-marca" aria-hidden="true">
            <span className="sm-marca__texto" ref={marcaRef}>
              {'INFOSALUD'.split('').map((l, i) => (
                <span className="sm-marca__letra" key={i}>
                  {l}
                </span>
              ))}
            </span>
          </div>
        </footer>
      </section>
    </main>
  )
}

export default SobreMi
