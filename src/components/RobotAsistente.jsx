import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import './RobotAsistente.css'

const C = {
  blanco: 0xf7faff,
  navy: 0x0a2540,
  navySoft: 0x12355e,
  azul: 0x2f7bf0,
  azulClaro: 0x5c9dff,
}

// Sombra suave bajo el robot (degradado radial dibujado en un canvas)
function texturaSombra() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(6,26,51,0.35)')
  grad.addColorStop(1, 'rgba(6,26,51,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

function crearRobot() {
  const mat = {
    cuerpo: new THREE.MeshStandardMaterial({ color: C.blanco, roughness: 0.32, metalness: 0.08 }),
    visor: new THREE.MeshStandardMaterial({ color: C.navy, roughness: 0.18, metalness: 0.4 }),
    detalle: new THREE.MeshStandardMaterial({ color: C.navySoft, roughness: 0.4, metalness: 0.3 }),
    luz: new THREE.MeshBasicMaterial({ color: C.azulClaro }),
    acento: new THREE.MeshStandardMaterial({
      color: C.azul,
      emissive: C.azul,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    }),
  }

  const robot = new THREE.Group()

  /* ---------- Cuerpo ---------- */
  const cuerpo = new THREE.Group()
  robot.add(cuerpo)

  const torso = new THREE.Mesh(new RoundedBoxGeometry(1.35, 1.15, 0.95, 6, 0.38), mat.cuerpo)
  torso.position.y = -1.05
  cuerpo.add(torso)

  // Placa del pecho con la cruz médica (la identidad del visual anterior)
  const placa = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 40), mat.visor)
  placa.rotation.x = Math.PI / 2
  placa.position.set(0, -0.98, 0.48)
  cuerpo.add(placa)

  const cruz = new THREE.Group()
  const barra = new RoundedBoxGeometry(0.1, 0.32, 0.04, 2, 0.02)
  const v = new THREE.Mesh(barra, mat.luz)
  const h = new THREE.Mesh(barra, mat.luz)
  h.rotation.z = Math.PI / 2
  cruz.add(v, h)
  cruz.position.set(0, -0.98, 0.52)
  cuerpo.add(cruz)

  // Brazos flotantes
  const brazoGeo = new THREE.CapsuleGeometry(0.15, 0.42, 6, 16)
  const brazoI = new THREE.Mesh(brazoGeo, mat.cuerpo)
  const brazoD = new THREE.Mesh(brazoGeo, mat.cuerpo)
  brazoI.position.set(-0.92, -1.05, 0)
  brazoD.position.set(0.92, -1.05, 0)
  brazoI.rotation.z = -0.18
  brazoD.rotation.z = 0.18
  cuerpo.add(brazoI, brazoD)

  // Cuello
  const cuello = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.24, 24), mat.detalle)
  cuello.position.y = -0.38
  cuerpo.add(cuello)

  /* ---------- Cabeza (pivote en el cuello) ---------- */
  const cabeza = new THREE.Group()
  cabeza.position.y = -0.3
  robot.add(cabeza)

  const craneo = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.3, 1.3, 8, 0.42), mat.cuerpo)
  craneo.position.y = 0.72
  cabeza.add(craneo)

  const visor = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.8, 0.2, 6, 0.1), mat.visor)
  visor.position.set(0, 0.72, 0.6)
  cabeza.add(visor)

  // Ojos (grupo para poder moverlos dentro del visor y parpadear)
  const ojos = new THREE.Group()
  ojos.position.set(0, 0.74, 0.71)
  const ojoGeo = new THREE.CapsuleGeometry(0.085, 0.16, 4, 16)
  const ojoI = new THREE.Mesh(ojoGeo, mat.luz)
  const ojoD = new THREE.Mesh(ojoGeo, mat.luz)
  ojoI.position.x = -0.3
  ojoD.position.x = 0.3
  ojos.add(ojoI, ojoD)
  cabeza.add(ojos)

  // Boca/indicador de voz
  const boca = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.05, 0.03, 2, 0.02), mat.luz)
  boca.position.set(0, 0.48, 0.71)
  cabeza.add(boca)

  // Orejas
  const orejaGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.16, 32)
  const anilloGeo = new THREE.TorusGeometry(0.13, 0.025, 10, 32)
  ;[-1, 1].forEach((lado) => {
    const oreja = new THREE.Mesh(orejaGeo, mat.detalle)
    oreja.rotation.z = Math.PI / 2
    oreja.position.set(lado * 0.88, 0.72, 0)
    const anillo = new THREE.Mesh(anilloGeo, mat.acento)
    anillo.rotation.y = Math.PI / 2
    anillo.position.set(lado * 0.97, 0.72, 0)
    cabeza.add(oreja, anillo)
  })

  // Antena
  const varilla = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 12), mat.detalle)
  varilla.position.y = 1.52
  const bombilla = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), mat.acento)
  bombilla.position.y = 1.72
  cabeza.add(varilla, bombilla)

  // Sombra en el "suelo"
  const sombra = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ map: texturaSombra(), transparent: true, depthWrite: false }),
  )
  sombra.rotation.x = -Math.PI / 2
  sombra.position.y = -2.15

  return { robot, cabeza, cuerpo, ojos, boca, bombilla, sombra, brazoI, brazoD }
}

function RobotAsistente({ className = '' }) {
  const contRef = useRef(null)

  useEffect(() => {
    const cont = contRef.current
    if (!cont) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      cont.classList.add('robot--sin-webgl')
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    cont.appendChild(renderer.domElement)

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sinHover = window.matchMedia('(hover: none)').matches

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
    camera.position.set(0, 0.1, 10.5)

    scene.add(new THREE.HemisphereLight(0xffffff, 0xbcd6ff, 1.6))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(3, 4, 5)
    scene.add(key)
    const rim = new THREE.DirectionalLight(C.azulClaro, 2.4)
    rim.position.set(-4, 2, -3)
    scene.add(rim)

    const r = crearRobot()
    scene.add(r.robot, r.sombra)

    /* ---------- Tamaño responsivo ---------- */
    const ajustar = () => {
      const { width, height } = cont.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(ajustar)
    ro.observe(cont)
    ajustar()

    /* ---------- Render con el ticker de GSAP ---------- */
    let visible = true
    const render = () => {
      if (visible) renderer.render(scene, camera)
    }
    gsap.ticker.add(render)

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(cont)

    const ctx = gsap.context(() => {})
    const anim = (fn) => ctx.add(fn)

    /* ---------- Entrada ---------- */
    anim(() => {
      gsap.from(r.robot.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 1.4, delay: 0.6, ease: 'back.out(1.6)' })
      gsap.from(r.robot.rotation, { y: -Math.PI * 1.2, duration: 1.8, delay: 0.6, ease: 'power3.out' })
      gsap.from(r.sombra.scale, { x: 0.001, y: 0.001, duration: 1.2, delay: 0.8, ease: 'power2.out' })
    })

    /* ---------- Animación en reposo ---------- */
    if (!reducido) {
      anim(() => {
        gsap.to(r.robot.position, { y: 0.14, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        gsap.to(r.sombra.scale, { x: 0.86, y: 0.86, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        gsap.to(r.brazoI.position, { y: -0.98, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        gsap.to(r.brazoD.position, { y: -0.98, duration: 1.9, delay: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        gsap.to(r.bombilla.scale, { x: 1.3, y: 1.3, z: 1.3, duration: 0.8, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        gsap.to(r.boca.scale, { x: 1.5, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })
      })
    }

    /* ---------- Parpadeo aleatorio ---------- */
    let parpadeo
    const parpadear = () => {
      gsap.to(r.ojos.scale, { y: 0.1, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.in' })
      parpadeo = gsap.delayedCall(gsap.utils.random(2.2, 5), parpadear)
    }
    parpadeo = gsap.delayedCall(2.5, parpadear)

    /* ---------- Mirada que sigue al cursor ---------- */
    const q = {
      cabezaX: gsap.quickTo(r.cabeza.rotation, 'x', { duration: 0.7, ease: 'power3.out' }),
      cabezaY: gsap.quickTo(r.cabeza.rotation, 'y', { duration: 0.7, ease: 'power3.out' }),
      cuerpoY: gsap.quickTo(r.cuerpo.rotation, 'y', { duration: 1.1, ease: 'power3.out' }),
      cuerpoX: gsap.quickTo(r.cuerpo.rotation, 'x', { duration: 1.1, ease: 'power3.out' }),
      ojosX: gsap.quickTo(r.ojos.position, 'x', { duration: 0.35, ease: 'power3.out' }),
      ojosY: gsap.quickTo(r.ojos.position, 'y', { duration: 0.35, ease: 'power3.out' }),
    }

    // nx: -1 izquierda → 1 derecha · ny: -1 arriba → 1 abajo
    const mirar = (nx, ny) => {
      q.cabezaY(nx * 0.65)
      q.cabezaX(ny * 0.42) // positivo = baja la mirada
      q.cuerpoY(nx * 0.22)
      q.cuerpoX(ny * 0.08)
      q.ojosX(nx * 0.12)
      q.ojosY(0.74 - ny * 0.08)
    }

    const clamp = gsap.utils.clamp(-1, 1)
    const onMove = (e) => {
      const b = cont.getBoundingClientRect()
      const cx = b.left + b.width / 2
      const cy = b.top + b.height * 0.4 // a la altura de los ojos
      mirar(clamp((e.clientX - cx) / (window.innerWidth * 0.45)), clamp((e.clientY - cy) / (window.innerHeight * 0.45)))
    }
    const onLeave = () => mirar(0, 0)

    // En pantallas táctiles mira alrededor solo, y responde al toque
    let deambular
    if (sinHover && !reducido) {
      const mirarAlAzar = () => {
        mirar(gsap.utils.random(-0.8, 0.8), gsap.utils.random(-0.6, 0.6))
        deambular = gsap.delayedCall(gsap.utils.random(1.6, 3.2), mirarAlAzar)
      }
      deambular = gsap.delayedCall(2.4, mirarAlAzar)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)

    return () => {
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      gsap.ticker.remove(render)
      parpadeo?.kill()
      deambular?.kill()
      ctx.revert()
      Object.values(q).forEach((fn) => fn.tween?.kill())
      gsap.killTweensOf([r.ojos.scale, r.cabeza.rotation, r.cuerpo.rotation, r.ojos.position])
      ro.disconnect()
      io.disconnect()
      scene.traverse((o) => {
        o.geometry?.dispose()
        const m = o.material
        if (m) {
          m.map?.dispose()
          m.dispose()
        }
      })
      renderer.dispose()
      // Libera el contexto WebGL de inmediato (el navegador permite pocos a la vez)
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={contRef} className={`robot ${className}`} />
}

export default RobotAsistente
