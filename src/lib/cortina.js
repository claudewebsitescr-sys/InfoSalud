/*
 * Estado de la cortina de transición entre páginas.
 * Las páginas pueden esperar a que la cortina se abra para lanzar su
 * animación de entrada (así no corre a escondidas detrás de la cortina),
 * y la escena 3D de Contacto avisa cuando ya está lista para mostrarse.
 */
let cerrada = false
let pendientes = []

export function cerrarCortina() {
  cerrada = true
}

export function abrirCortina() {
  cerrada = false
  const lista = pendientes
  pendientes = []
  lista.forEach((fn) => fn())
}

// Ejecuta fn cuando la cortina esté abierta (de inmediato si ya lo está).
// Devuelve una función para cancelarlo si la página se desmonta antes.
export function alAbrirCortina(fn) {
  if (!cerrada) {
    fn()
    return () => {}
  }
  pendientes.push(fn)
  return () => {
    pendientes = pendientes.filter((f) => f !== fn)
  }
}

/* ---------- Escena 3D lista ---------- */
let escenaLista = false
let avisos = []

export function marcarEscenaPendiente() {
  escenaLista = false
}

export function avisarEscenaLista() {
  escenaLista = true
  const lista = avisos
  avisos = []
  lista.forEach((fn) => fn())
}

// Promesa que se cumple cuando la escena está lista o pasa el tiempo máximo
export function esperarEscena(maximoMs) {
  if (escenaLista) return Promise.resolve()
  return new Promise((resolver) => {
    const t = setTimeout(resolver, maximoMs)
    avisos.push(() => {
      clearTimeout(t)
      resolver()
    })
  })
}
