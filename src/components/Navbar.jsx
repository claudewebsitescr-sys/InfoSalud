import { useEffect, useState } from 'react'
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
  // El menú móvil se cierra con cualquier cambio de página: enlaces, logo
  // y también el botón "atrás" del navegador (que vuelve a una visita previa)
  const [menu, setMenu] = useState({ key: location.key, abierto: false })
  if (menu.key !== location.key) setMenu({ key: location.key, abierto: false })
  const open = menu.key === location.key && menu.abierto
  const setOpen = (fn) => setMenu({ key: location.key, abierto: fn(open) })

  // Con el menú abierto el control de música (fuera del nav) cambia de color
  useEffect(() => {
    document.documentElement.classList.toggle('menu-abierto', open)
    return () => document.documentElement.classList.remove('menu-abierto')
  }, [open])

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
