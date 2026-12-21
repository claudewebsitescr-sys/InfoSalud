/*
 * Logo de InfoSalud.
 * Si tienes el logo oficial en imagen, guárdalo en src/assets/images/
 * y reemplaza este componente por:
 *   import logo from '../assets/images/logo-infosalud.png'
 *   <img src={logo} alt="InfoSalud" className="logo__img" />
 */
function Logo() {
  return (
    <span className="logo">
      <svg
        className="logo__mark"
        viewBox="0 0 48 48"
        width="40"
        height="40"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#12355e" />
            <stop offset="1" stopColor="#1a5fd0" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="46" height="46" rx="13" fill="url(#logo-grad)" />
        {/* Cruz médica construida como red de nodos */}
        <path
          className="logo__cross"
          d="M24 11v26M11 24h26"
          stroke="#fff"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle className="logo__node logo__node--1" cx="24" cy="11" r="3.2" fill="#bcd6ff" />
        <circle className="logo__node logo__node--2" cx="37" cy="24" r="3.2" fill="#bcd6ff" />
        <circle className="logo__node logo__node--3" cx="24" cy="37" r="3.2" fill="#bcd6ff" />
        <circle className="logo__node logo__node--4" cx="11" cy="24" r="3.2" fill="#bcd6ff" />
        <circle cx="24" cy="24" r="4.2" fill="#fff" />
      </svg>
      <span className="logo__word">
        Info<span>Salud</span>
      </span>
    </span>
  )
}

export default Logo
