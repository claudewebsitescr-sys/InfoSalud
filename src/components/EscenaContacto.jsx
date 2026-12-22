import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import gsap from 'gsap'
import { alAbrirCortina, avisarEscenaLista } from '../lib/cortina.js'

/*
 * Escena 3D de la página de Contacto: objetos médicos flotando en el
 * espacio (cápsulas, cruces, cristales y asteroides) con sombreado de
 * dibujo (bandas planas + contorno oscuro). Reaccionan al cursor.
 */

const COLOR = {
  contorno: 0x04111f,
  noche: 0x12355e,
  azul: 0x2f7bf0,
  celeste: 0x5c9dff,
  hielo: 0xbcd6ff,
  crema: 0xf0ebde,
  menta: 0xa6f4c5,
}

// Sombreado por bandas (3 tonos nítidos)
function gradienteToon() {
  const datos = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255])
  const tex = new THREE.DataTexture(datos, 3, 1, THREE.RGBAFormat)
  tex.minFilter = tex.magFilter = THREE.NearestFilter
  tex.needsUpdate = true
  return tex
}

// Roca irregular a partir de una esfera facetada
function geoRoca(r, semilla) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(r, 1))
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = Math.sin(v.x * 3.1 + semilla) * Math.cos(v.y * 2.7 - semilla) * Math.sin(v.z * 2.3 + semilla * 0.5)
    v.multiplyScalar(0.86 + 0.24 * n)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

// Cápsula de dos colores (mitad crema, mitad azul)
function geoCapsula() {
  const g = new THREE.CapsuleGeometry(0.22, 0.6, 6, 16)
  const p = g.attributes.position
  const colores = []
  const a = new THREE.Color(COLOR.crema)
  const b = new THREE.Color(COLOR.celeste)
  for (let i = 0; i < p.count; i++) {
    const c = p.getY(i) > 0 ? a : b
    colores.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3))
  return g
}

// Distribución en pantalla (coordenadas normalizadas -1..1) + profundidad.
// El centro queda libre para el texto.
const OBJETOS = [
  { tipo: 'roca', x: -0.78, y: 0.62, z: -2, s: 1.1, color: COLOR.noche },
  { tipo: 'capsula', x: -0.5, y: 0.78, z: 1, s: 1, rot: 0.9 },
  { tipo: 'cristal', x: -0.28, y: 0.6, z: -1, s: 0.55, color: COLOR.menta },
  { tipo: 'roca', x: 0.18, y: 0.86, z: -3, s: 1.5, color: COLOR.noche },
  { tipo: 'cruz', x: 0.5, y: 0.62, z: 0, s: 0.9, color: COLOR.celeste },
  { tipo: 'cristal', x: 0.86, y: 0.8, z: -2, s: 0.7, color: COLOR.hielo },
  { tipo: 'roca', x: 0.92, y: 0.2, z: 1, s: 0.75, color: COLOR.azul },
  { tipo: 'capsula', x: 0.82, y: -0.36, z: 2, s: 0.9, rot: -0.5 },
  { tipo: 'roca', x: 0.62, y: -0.7, z: -1, s: 1.3, color: COLOR.noche },
  { tipo: 'cristal', x: 0.32, y: -0.86, z: 1, s: 0.45, color: COLOR.menta },
  { tipo: 'cruz', x: -0.22, y: -0.8, z: 2, s: 0.6, color: COLOR.hielo },
  { tipo: 'roca', x: -0.62, y: -0.5, z: 0, s: 0.8, color: COLOR.azul },
  { tipo: 'cristal', x: -0.9, y: -0.08, z: 1, s: 0.6, color: COLOR.celeste },
  { tipo: 'capsula', x: -0.86, y: 0.3, z: -1, s: 0.8, rot: 2.2 },
]

function EscenaContacto({ className = '' }) {
  const contRef = useRef(null)

  useEffect(() => {
    const cont = contRef.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return
    }
    // Escena a pantalla completa: en táctiles se limita la densidad para
    // mantener 60 fps sin calentar el teléfono (la diferencia no se nota)
    const tactil = window.matchMedia('(hover: none)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, tactil ? 1.5 : 2))
    cont.appendChild(renderer.domElement)

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const movil = window.matchMedia('(max-width: 640px)').matches

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
    const CAM_Z = 16
    camera.position.z = CAM_Z

    scene.add(new THREE.AmbientLight(0xffffff, 0.7))
    const sol = new THREE.DirectionalLight(0xffffff, 2.2)
    sol.position.set(-4, 6, 8)
    scene.add(sol)

    const gradiente = gradienteToon()
    const matContorno = new THREE.MeshBasicMaterial({ color: COLOR.contorno, side: THREE.BackSide })
    const geos = {
      capsula: geoCapsula(),
      cristal: new THREE.OctahedronGeometry(0.5, 0),
      brazo: new THREE.BoxGeometry(0.28, 0.9, 0.28),
    }

    const conContorno = (geo, mat, grosor = 1.07) => {
      const g = new THREE.Group()
      const m = new THREE.Mesh(geo, mat)
      const c = new THREE.Mesh(geo, matContorno)
      c.scale.setScalar(grosor)
      g.add(c, m)
      return g
    }

    const toon = (color, extra = {}) =>
      new THREE.MeshToonMaterial({ color, gradientMap: gradiente, ...extra })

    const items = OBJETOS.filter((_, i) => !movil || i % 3 !== 2).map((o, i) => {
      let obj
      if (o.tipo === 'roca') {
        obj = conContorno(geoRoca(0.7, i * 1.7 + 1), toon(o.color, { flatShading: true }), 1.06)
      } else if (o.tipo === 'capsula') {
        obj = conContorno(geos.capsula, toon(0xffffff, { vertexColors: true }), 1.1)
      } else if (o.tipo === 'cristal') {
        obj = conContorno(geos.cristal, toon(o.color, { flatShading: true }), 1.1)
        obj.scale.y = 1.4
      } else {
        const mat = toon(o.color)
        obj = new THREE.Group()
        const v = conContorno(geos.brazo, mat, 1.12)
        const h = conContorno(geos.brazo, mat, 1.12)
        h.rotation.z = Math.PI / 2
        obj.add(v, h)
      }
      const grupo = new THREE.Group()
      grupo.add(obj)
      grupo.rotation.set(Math.random() * 6, Math.random() * 6, o.rot ?? Math.random() * 6)
      scene.add(grupo)
      return {
        o,
        grupo,
        escala: o.s * (o.tipo === 'roca' ? 1 : 1.2) * (movil ? 0.6 : 1),
        fase: Math.random() * Math.PI * 2,
        giro: new THREE.Vector3(
          (Math.random() - 0.5) * 0.4,
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.3,
        ),
        base: new THREE.Vector3(),
      }
    })

    // Planeta grande asomando por la esquina inferior izquierda
    const planeta = conContorno(geoRoca(4.2, 3), toon(COLOR.noche, { flatShading: true }), 1.02)
    scene.add(planeta)

    /* ---------- Posiciones responsivas ---------- */
    const colocar = () => {
      const { width, height } = cont.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      items.forEach((it) => {
        const altoMedio = tan * (CAM_Z - it.o.z)
        it.base.set(it.o.x * altoMedio * camera.aspect, it.o.y * altoMedio, it.o.z)
        it.grupo.position.copy(it.base)
      })
      // El planeta asoma por la esquina inferior izquierda
      const alto = tan * (CAM_Z + 6)
      planeta.scale.setScalar(movil ? 0.6 : 1)
      planeta.position.set(-alto * camera.aspect * 1.02, -alto * 1.08, -6)
    }
    const ro = new ResizeObserver(colocar)
    ro.observe(cont)
    colocar()

    /* ---------- Entrada ---------- */
    items.forEach((it) => it.grupo.scale.setScalar(0.001))
    const entrada = () => {
      gsap.to(
        items.map((it) => it.grupo.scale),
        {
          x: (i) => items[i].escala,
          y: (i) => items[i].escala,
          z: (i) => items[i].escala,
          duration: reducido ? 0 : 1.4,
          delay: reducido ? 0 : 0.3,
          stagger: { each: 0.05, from: 'random' },
          ease: 'back.out(1.7)',
        },
      )
      if (!reducido) {
        gsap.from(planeta.position, { y: '-=4', duration: 2, delay: 0.2, ease: 'expo.out' })
        gsap.from(camera.position, { z: CAM_Z + 5, duration: 2.4, ease: 'expo.out' })
      }
    }

    /* ---------- Cursor: la cámara se desplaza un poco ---------- */
    const camX = gsap.quickTo(camera.position, 'x', { duration: 1.4, ease: 'power3.out' })
    const camY = gsap.quickTo(camera.position, 'y', { duration: 1.4, ease: 'power3.out' })
    const onMove = (e) => {
      if (reducido) return
      camX((e.clientX / window.innerWidth - 0.5) * 1.6)
      camY(-(e.clientY / window.innerHeight - 0.5) * 1.0)
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    /* ---------- Bucle ---------- */
    let t = 0
    const tick = (_, dt) => {
      const s = Math.min(dt, 50) / 1000
      if (!reducido) {
        t += s
        items.forEach((it) => {
          it.grupo.rotation.x += it.giro.x * s
          it.grupo.rotation.y += it.giro.y * s
          it.grupo.rotation.z += it.giro.z * s
          it.grupo.position.y = it.base.y + Math.sin(t * 0.6 + it.fase) * 0.18
          it.grupo.position.x = it.base.x + Math.cos(t * 0.4 + it.fase) * 0.1
        })
        planeta.rotation.y += s * 0.03
        planeta.rotation.x += s * 0.01
      }
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
    }

    /* ---------- Arranque sin tirones ----------
     * Los shaders se compilan antes de mostrar nada (en paralelo si el
     * navegador lo permite), así la entrada de los objetos corre fluida
     * desde el primer cuadro en vez de congelarse un instante. */
    let vivo = true
    let cancelarEntrada = () => {}
    renderer.domElement.style.opacity = '0'
    const arrancar = () => {
      if (!vivo) return
      // Primer cuadro invisible: sube las figuras a la tarjeta gráfica ahora,
      // así el primer cuadro visible ya no tiene ese pequeño tirón
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
      requestAnimationFrame(() => {
        if (!vivo) return
        gsap.ticker.add(tick)
        gsap.to(renderer.domElement, { opacity: 1, duration: movil ? 0.5 : 0.35, ease: 'power1.out' })
        avisarEscenaLista()
        // Los objetos entran cuando se abre la cortina (o ya, si está abierta)
        cancelarEntrada = alAbrirCortina(entrada)
      })
    }
    renderer.compileAsync(scene, camera).then(arrancar, arrancar)

    return () => {
      vivo = false
      cancelarEntrada()
      gsap.ticker.remove(tick)
      gsap.killTweensOf(renderer.domElement)
      window.removeEventListener('pointermove', onMove)
      ro.disconnect()
      camX.tween?.kill()
      camY.tween?.kill()
      gsap.killTweensOf([camera.position, planeta.position, ...items.map((it) => it.grupo.scale)])
      const vistos = new Set()
      scene.traverse((o) => {
        if (o.geometry && !vistos.has(o.geometry)) {
          vistos.add(o.geometry)
          o.geometry.dispose()
        }
        if (o.material && !vistos.has(o.material)) {
          vistos.add(o.material)
          o.material.dispose()
        }
      })
      gradiente.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={contRef} className={className} aria-hidden="true" />
}

export default EscenaContacto
