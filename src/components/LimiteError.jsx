import { Component } from 'react'

/*
 * Contiene los errores de una parte de la página para que no se caiga
 * todo el sitio. Si falla la descarga de un archivo (por ejemplo tras
 * publicar una versión nueva), recarga una sola vez para traer la última.
 */
const esErrorDeCarga = (err) =>
  /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(String(err?.message ?? err))

class LimiteError extends Component {
  state = { error: false }

  static getDerivedStateFromError() {
    return { error: true }
  }

  componentDidCatch(err) {
    if (esErrorDeCarga(err) && !sessionStorage.getItem('recarga-por-error')) {
      sessionStorage.setItem('recarga-por-error', '1')
      window.location.reload()
      return
    }
    console.error(err)
  }

  render() {
    if (this.state.error) return this.props.fallback ?? null
    return this.props.children
  }
}

export default LimiteError
