/*
 * Efecto "descifrar": el texto pasa por símbolos de código y se resuelve
 * de izquierda a derecha, como una transmisión que se decodifica.
 */
const GLIFOS = '01<>/\\_-+=*#:.'

const activos = new WeakMap()

export function descifrar(el, { texto = el.dataset.text ?? el.textContent, duracion = 420 } = {}) {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  cancelAnimationFrame(activos.get(el))

  // Ancho fijo durante el efecto para que el menú no "salte"
  el.style.width = `${el.offsetWidth}px`
  el.style.whiteSpace = 'nowrap'

  const inicio = performance.now()
  const paso = (ahora) => {
    const t = Math.min(1, (ahora - inicio) / duracion)
    const resueltos = Math.floor(t * texto.length)
    let salida = texto.slice(0, resueltos)
    for (let i = resueltos; i < texto.length; i++) {
      salida += texto[i] === ' ' ? ' ' : GLIFOS[(Math.random() * GLIFOS.length) | 0]
    }
    el.textContent = salida

    if (t < 1) {
      activos.set(el, requestAnimationFrame(paso))
    } else {
      el.textContent = texto
      el.style.width = ''
      el.style.whiteSpace = ''
      activos.delete(el)
    }
  }
  activos.set(el, requestAnimationFrame(paso))
}
