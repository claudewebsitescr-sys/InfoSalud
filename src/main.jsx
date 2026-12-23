import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import SoundProvider from './context/SoundProvider.jsx'
import { recargarPorError } from './lib/recarga.js'

// Si falla la descarga de un archivo de la página (por ejemplo tras publicar
// una versión nueva), se recarga para traer la última en lugar de fallar
window.addEventListener('vite:preloadError', (e) => {
  if (recargarPorError()) e.preventDefault()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <SoundProvider>
        <App />
      </SoundProvider>
    </BrowserRouter>
  </StrictMode>,
)
