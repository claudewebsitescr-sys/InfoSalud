import Logo from './Logo.jsx'
import './Intro.css'

/* Pantalla de carga de InfoSalud: logo + barra de progreso. */
function Intro({ fase }) {
  return (
    <div className={`intro intro--${fase}`} aria-hidden="true">
      <div className="intro__center">
        <div className="intro__logo">
          <Logo />
        </div>
        <div className="intro__bar">
          <span />
        </div>
        <p className="intro__tap">
          <span className="intro__ring" />
          Toca para entrar
        </p>
      </div>

      <p className="intro__foot">Informática aplicada a la medicina · Costa Rica</p>
    </div>
  )
}

export default Intro
