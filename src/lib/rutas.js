/*
 * Carga diferida de las páginas.
 * Cada página se descarga solo cuando hace falta, y se puede adelantar
 * (precargar) cuando el visitante muestra intención de ir a ella:
 * al pasar el cursor por un enlace, al tocarlo o en tiempo libre.
 */
const cargadores = {
  '/sobre-mi': () => import('../pages/SobreMi.jsx'),
  // la escena 3D se descarga a la vez, así aparece junto con el texto
  '/contacto': () =>
    Promise.all([import('../pages/Contacto.jsx'), import('../components/EscenaContacto.jsx')]).then(([p]) => p),
}

const enCurso = new Map()

// Devuelve una promesa que se resuelve cuando la página está lista
export function precargar(ruta) {
  const cargar = cargadores[ruta]
  if (!cargar) return Promise.resolve()
  if (!enCurso.has(ruta)) {
    const p = cargar().catch((err) => {
      enCurso.delete(ruta) // permite reintentar
      throw err
    })
    enCurso.set(ruta, p)
  }
  return enCurso.get(ruta)
}

// Precarga todo en segundo plano cuando el navegador está libre
export function precargarEnReposo() {
  const conexion = navigator.connection
  if (conexion?.saveData || /2g/.test(conexion?.effectiveType ?? '')) return
  const tarea = () => Object.keys(cargadores).forEach((r) => precargar(r).catch(() => {}))
  if ('requestIdleCallback' in window) window.requestIdleCallback(tarea, { timeout: 4000 })
  else setTimeout(tarea, 2500)
}

export const cargarSobreMi = () => precargar('/sobre-mi')
export const cargarContacto = () => precargar('/contacto')
