import { useEffect, useRef } from 'react'

/*
 * Fondo animado: una red de nodos conectados (como una red neuronal)
 * que reacciona suavemente al movimiento del cursor.
 */
function NeuralField({ className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let nodes = []
    let raf = 0
    const mouse = { x: -9999, y: -9999 }
    const LINK = 140
    const LINK2 = LINK * LINK
    const CURSOR = 190
    const CURSOR2 = CURSOR * CURSOR
    let anchoNodos = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const altoPrevio = height
      width = rect.width
      height = rect.height
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // En celular la barra del navegador cambia solo el alto al hacer scroll:
      // se conservan los nodos (reubicados) en vez de regenerarlos de golpe.
      if (nodes.length && Math.abs(width - anchoNodos) < 1) {
        const f = altoPrevio ? height / altoPrevio : 1
        for (const n of nodes) n.y *= f
        if (reduceMotion) draw(0)
        return
      }
      anchoNodos = width

      const count = Math.round(Math.min(110, (width * height) / 11000))
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.8,
        phase: Math.random() * Math.PI * 2,
      }))
    }

    const draw = (t) => {
      ctx.clearRect(0, 0, width, height)

      for (const n of nodes) {
        n.x += n.vx
        n.y += n.vy
        if (n.x < -20) n.x = width + 20
        if (n.x > width + 20) n.x = -20
        if (n.y < -20) n.y = height + 20
        if (n.y > height + 20) n.y = -20

        // Atracción leve hacia el cursor
        const dx = mouse.x - n.x
        const dy = mouse.y - n.y
        if (dx * dx + dy * dy < 40000) {
          n.x += dx * 0.004
          n.y += dy * 0.004
        }
      }

      // Color fijo y opacidad variable (globalAlpha): evita crear y
      // analizar un texto de color nuevo por cada línea en cada cuadro
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        ctx.strokeStyle = 'rgb(26, 95, 208)'
        ctx.lineWidth = 0.8
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]
          const ex = a.x - b.x
          const ey = a.y - b.y
          const d2 = ex * ex + ey * ey
          if (d2 < LINK2) {
            // raíz cuadrada solo para los pares que sí se dibujan
            ctx.globalAlpha = (1 - Math.sqrt(d2) / LINK) * 0.22
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }

        const mx = a.x - mouse.x
        const my = a.y - mouse.y
        const dm2 = mx * mx + my * my
        if (dm2 < CURSOR2) {
          ctx.strokeStyle = 'rgb(47, 123, 240)'
          ctx.lineWidth = 1
          ctx.globalAlpha = (1 - Math.sqrt(dm2) / CURSOR) * 0.5
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(mouse.x, mouse.y)
          ctx.stroke()
        }

        ctx.fillStyle = 'rgb(18, 53, 94)'
        ctx.globalAlpha = 0.55 + Math.sin(t * 0.002 + a.phase) * 0.35
        ctx.beginPath()
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      if (!reduceMotion) raf = requestAnimationFrame(draw)
    }

    const onMove = (e) => {
      // Con el dedo (celular) la red no reacciona: solo con mouse o lápiz
      if (e.pointerType === 'touch') return
      const rect = canvas.getBoundingClientRect()
      mouse.x = e.clientX - rect.left
      mouse.y = e.clientY - rect.top
    }
    const onLeave = () => {
      mouse.x = -9999
      mouse.y = -9999
    }

    // Agrupa los eventos de cambio de tamaño en uno por cuadro
    let rafResize = 0
    const onResize = () => {
      cancelAnimationFrame(rafResize)
      rafResize = requestAnimationFrame(resize)
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(rafResize)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />
}

export default NeuralField
