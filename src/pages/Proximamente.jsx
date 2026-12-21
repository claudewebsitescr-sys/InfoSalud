import { Link } from 'react-router-dom'
import './Proximamente.css'

function Proximamente({ titulo }) {
  return (
    <main className="soon">
      <p className="soon__label">InfoSalud</p>
      <h1 className="soon__title">{titulo}</h1>
      <p className="soon__text">Esta sección estará disponible muy pronto.</p>
      <Link to="/" className="soon__back">
        ← Volver al inicio
      </Link>
    </main>
  )
}

export default Proximamente
