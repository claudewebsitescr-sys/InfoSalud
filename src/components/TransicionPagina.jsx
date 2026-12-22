import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { descifrar } from '../lib/descifrar.js'
import { precargar } from '../lib/rutas.js'
import { abrirCortina, cerrarCortina, esperarEscena, marcarEscenaPendiente } from '../lib/cortina.js'
import './TransicionPagina.css'

const NOMBRES = {
  '/': 'Inicio',
  '/sobre-mi': 'Sobre mí',
  '/contacto': 'Contacto',
  '/cursos': 'Cursos',
}

/*
 * Transición cinematográfica entre páginas:
 * dos franjas cierran la pantalla (formato cine), una línea de escaneo
 * cruza el centro con el destino descifrándose, cambia la ruta y se abre.
 * Intercepta cualquier enlace interno, así todos los cambios de página
 * se ven igual (navbar, botones, logo).
 */
function TransicionPagina() {
  const navigate = useNavigate()
  const location = useLocation()
  const raizRef = useRef(null)
  const ocupadoRef = useRef(false)
  const rutaRef = useRef(location.pathname)

  useEffect(() => {
    rutaRef.current = location.pathname
  }, [location.pathname])

  useEffect(() => {
    const raiz = raizRef.current
    const sup = raiz.querySelector('.tp__panel--sup')
    const inf = raiz.querySelector('.tp__panel--inf')
    const linea = raiz.querySelector('.tp__linea')
    const destino = raiz.querySelector('.tp__destino')
    const contador = raiz.querySelector('.tp__contador')
    const textos = raiz.querySelectorAll('.tp__texto')

    gsap.set(sup, { yPercent: -101 })
    gsap.set(inf, { yPercent: 101 })
    gsap.set(linea, { scaleX: 0 })
    gsap.set(textos, { autoAlpha: 0 })

    const transicion = (ruta) => {
      ocupadoRef.current = true
      const nombre = NOMBRES[ruta] ?? 'InfoSalud'
      destino.textContent = nombre
      const progreso = { v: 0 }
      cerrarCortina()
      // La descarga empieza ya, mientras la cortina se cierra
      const lista = precargar(ruta)

      // Cierre: las franjas tapan la pantalla mientras se descifra el destino
      const cierre = gsap
        .timeline()
        .set(raiz, { visibility: 'visible' })
        .to([sup, inf], { yPercent: 0, duration: 0.55, ease: 'power3.inOut' })
        .to(linea, { scaleX: 1, duration: 0.5, ease: 'expo.out' }, 0.35)
        .to(textos, { autoAlpha: 1, duration: 0.25, stagger: 0.05 }, 0.42)
        .add(() => descifrar(destino, { texto: nombre, duracion: 380 }), 0.42)
        .to(
          progreso,
          {
            v: 100,
            duration: 0.45,
            ease: 'power2.inOut',
            onUpdate: () => (contador.textContent = `${String(Math.round(progreso.v)).padStart(3, '0')}%`),
          },
          0.42,
        )

      // Apertura: se arma aparte y arranca solo cuando la página nueva ya está
      const abrir = () => {
        abrirCortina() // la página nueva lanza su entrada justo ahora
        return gsap
          .timeline({
            onComplete: () => {
              gsap.set(raiz, { visibility: 'hidden' })
              gsap.set(linea, { transformOrigin: '0% 50%' })
              ocupadoRef.current = false
            },
          })
          .to(textos, { autoAlpha: 0, duration: 0.2 }, 0.11)
          .to(linea, { scaleX: 0, transformOrigin: '50% 50%', duration: 0.35, ease: 'power3.in' }, 0.11)
          .to(sup, { yPercent: -101, duration: 0.65, ease: 'expo.inOut' }, 0.23)
          .to(inf, { yPercent: 101, duration: 0.65, ease: 'expo.inOut' }, 0.23)
      }

      // Cambio de página bajo la cortina (si la página aún no llegó, espera cerrada)
      Promise.all([lista, cierre.then()])
        .then(async () => {
          const conEscena = ruta === '/contacto'
          if (conEscena) marcarEscenaPendiente()
          navigate(ruta)
          window.scrollTo({ top: 0, behavior: 'instant' })
          if (conEscena) {
            // Contacto: la cortina da tiempo a que la escena 3D se prepare a
            // escondidas. En celular el tope es corto: el texto nunca espera
            // de más y, si el teléfono es lento, la escena aparece después
            // con un fundido suave, sin trabar nada.
            const movil = window.matchMedia('(max-width: 760px)').matches
            const minimo = new Promise((r) => setTimeout(r, movil ? 250 : 150))
            await Promise.all([esperarEscena(movil ? 900 : 1500), minimo])
          }
          abrir()
        })
        .catch(() => window.location.assign(ruta))
    }

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest('a[href]')
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin) return

      const ruta = url.pathname
      if (ruta === rutaRef.current) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      // Se adelanta al <Link> de React Router y navega bajo la cortina
      e.preventDefault()
      if (!ocupadoRef.current) transicion(ruta)
    }

    // Intención de navegar (cursor encima o dedo apoyado): adelanta la descarga
    const onIntencion = (e) => {
      const a = e.target.closest?.('a[href]')
      if (!a || a.target === '_blank') return
      const url = new URL(a.href, window.location.href)
      if (url.origin === window.location.origin) precargar(url.pathname).catch(() => {})
    }

    // Fase de captura en window: corre antes que el manejador de React
    window.addEventListener('click', onClick, true)
    window.addEventListener('pointerover', onIntencion, { passive: true })
    window.addEventListener('touchstart', onIntencion, { passive: true })
    return () => {
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('pointerover', onIntencion)
      window.removeEventListener('touchstart', onIntencion)
      gsap.killTweensOf([sup, inf, linea, textos, raiz])
    }
  }, [navigate])

  return (
    <div className="tp" ref={raizRef} aria-hidden="true">
      <div className="tp__panel tp__panel--sup">
        <span className="tp__texto tp__etiqueta">InfoSalud // Navegando a</span>
      </div>
      <div className="tp__panel tp__panel--inf">
        <span className="tp__texto tp__destino" />
        <span className="tp__texto tp__contador">000%</span>
      </div>
      <i className="tp__linea" />
    </div>
  )
}

export default TransicionPagina
