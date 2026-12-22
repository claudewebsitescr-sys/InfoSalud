import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import './Navbar.css'

const ENLACES = [
  { to: '/sobre-mi', label: 'Sobre mí' },
  { to: '/contacto', label: 'Contacto' },
  { to: '/cursos', label: 'Cursos' },
]

function Navbar() {
  const location = useLocation()
  // El menú móvil se cierra solo en cualquier navegación. Se usa la clave
  // única de cada visita (no la ruta): así al volver a una página donde
  // antes se abrió, el menú no reaparece abierto encima.
  const [openKey, setOpenKey] = useState(null)
  const open = openKey === location.key
  const setOpen = (fn) => setOpenKey(fn(open) ? location.key : null)

  return (
    <header
      className={`nav ${open ? 'nav--open' : ''} ${
        ['/sobre-mi', '/contacto'].includes(location.pathname) ? 'nav--oscuro' : ''} ${location.pathname === '/contacto' ? 'nav--contacto' : ''
      }`}
    >
      <div className="nav__inner">
        <Link to="/" className="nav__brand" aria-label="InfoSalud, ir al inicio">
          <Logo />
        </Link>

        <button
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="nav-menu"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>

        <nav id="nav-menu" className="nav__menu" aria-label="Principal">
          <ul>
            {ENLACES.map((e, i) => (
              <li key={e.to} style={{ '--i': i }}>
                <NavLink
                  to={e.to}
                  // Suelta el foco al hacer clic: al abrir la página el texto queda normal
                  onClick={(ev) => ev.currentTarget.blur()}
                  className={({ isActive }) =>
                    `nav__link ${e.to === '/cursos' ? 'nav__link--cta' : ''} ${isActive ? 'is-active' : ''}`
                  }
                >
                  <span className="nav__link-text" data-text={e.label}>
                    {e.label}
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default Navbar
