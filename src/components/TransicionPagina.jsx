import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { descifrar } from '../lib/descifrar.js'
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

      gsap
        .timeline({ onComplete: () => (ocupadoRef.current = false) })
        .set(raiz, { visibility: 'visible' })
        // cierre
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
        // cambio de página bajo la cortina
        .add(() => {
          navigate(ruta)
          window.scrollTo({ top: 0, behavior: 'instant' })
        }, 0.82)
        // apertura
        .to(textos, { autoAlpha: 0, duration: 0.2 }, 0.98)
        .to(linea, { scaleX: 0, transformOrigin: '50% 50%', duration: 0.35, ease: 'power3.in' }, 0.98)
        .to(sup, { yPercent: -101, duration: 0.65, ease: 'expo.inOut' }, 1.1)
        .to(inf, { yPercent: 101, duration: 0.65, ease: 'expo.inOut' }, 1.1)
        .set(raiz, { visibility: 'hidden' })
        .set(linea, { transformOrigin: '0% 50%' })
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

    // Fase de captura en window: corre antes que el manejador de React
    window.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('click', onClick, true)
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
