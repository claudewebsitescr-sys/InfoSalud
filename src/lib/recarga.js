/*
 * Recuperación cuando falla la descarga de un archivo de la página
 * (red inestable o una versión nueva publicada): se recarga para traer
 * la última. Solo una vez cada cierto tiempo, así nunca entra en un bucle.
 */
const MARCA = 'recarga-por-error'
const ESPERA_MS = 30000

export const esErrorDeCarga = (err) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch|Unable to preload CSS|Failed to load module script|error loading dynamically|ChunkLoadError|Load failed/i.test(
    String(err?.message ?? err),
  )

// Recarga la página si no se hizo hace poco; devuelve true si recargó
export function recargarPorError() {
  const ultima = Number(sessionStorage.getItem(MARCA) || 0)
  if (Date.now() - ultima < ESPERA_MS) return false
  sessionStorage.setItem(MARCA, String(Date.now()))
  window.location.reload()
  return true
}
