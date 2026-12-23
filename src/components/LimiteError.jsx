import { Component } from 'react'
import { esErrorDeCarga, recargarPorError } from '../lib/recarga.js'

/*
 * Contiene los errores de una parte de la página para que no se caiga
 * todo el sitio. Si falla la descarga de un archivo, recarga para traer
 * la última versión. Al cambiar de página (prop "reinicio") se intenta
 * de nuevo, así un error no queda pegado.
 */
class LimiteError extends Component {
  state = { error: false, reinicio: this.props.reinicio }

  static getDerivedStateFromError() {
    return { error: true }
  }

  static getDerivedStateFromProps(props, state) {
    if (props.reinicio !== state.reinicio) return { error: false, reinicio: props.reinicio }
    return null
  }

  componentDidCatch(err) {
    if (esErrorDeCarga(err) && recargarPorError()) return
    console.error(err)
  }

  render() {
    if (this.state.error) return this.props.fallback ?? null
    return this.props.children
  }
}

export default LimiteError
