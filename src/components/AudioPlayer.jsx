import { useState } from 'react'
import { useSound } from '../context/soundContext.js'
import './AudioPlayer.css'

function AudioPlayer() {
  const { volumen, setVolumen, silencio, setSilencio, sonando, iniciar } = useSound()
  const [abierto, setAbierto] = useState(false)

  const activo = sonando && !silencio && volumen > 0
  const etiqueta = activo ? 'Silenciar música' : 'Activar música'

  const alternarSilencio = () => {
    if (!sonando) {
      setSilencio(false)
      iniciar()
      return
    }
    if (silencio && volumen === 0) setVolumen(0.5)
    setSilencio((s) => !s)
  }

  const cambiarVolumen = (e) => {
    const v = Number(e.target.value)
    setVolumen(v)
    if (v > 0 && silencio) setSilencio(false)
    if (!sonando) iniciar()
  }

  const mostrado = silencio ? 0 : volumen

  return (
    <div
      className={`player ${abierto ? 'player--open' : ''} ${activo ? 'player--on' : ''}`}
      onMouseEnter={() => setAbierto(true)}
      onMouseLeave={() => setAbierto(false)}
      onFocus={() => setAbierto(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false)
      }}
    >
      <button
        type="button"
        className="player__btn"
        onClick={alternarSilencio}
        aria-label={etiqueta}
        aria-pressed={activo}
        title={etiqueta}
      >
        <span className="player__bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <svg className="player__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" fill="currentColor" />
          {activo ? (
            <path
              d="M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18 6.3a8 8 0 0 1 0 11.4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M16 9.5l5 5M21 9.5l-5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>

      <div className="player__panel">
        <span className="player__label">Música</span>
        <input
          className="player__range"
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={mostrado}
          onChange={cambiarVolumen}
          aria-label="Volumen de la música"
          style={{ '--fill': `${mostrado * 100}%` }}
        />
      </div>
    </div>
  )
}

export default AudioPlayer
