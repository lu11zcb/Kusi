import { ordenarPorY } from '#kit/reproductor/efectos/mundoVivo.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { ordenarEnSuelo } from './suelo.js'
import { animarGestoInti, terminarGestoInti } from './gestosInti.js'
import { INTI } from '../datos/plaza.js'
import { partesDelNivel } from '../datos/partes.js'

// Inti muestra lo que siente (correcciones.md, 38): una cara con frío mientras le falten prendas del nivel y una
// contenta un rato después de cada prenda y cuando ya está vestido. La cara va encima de la cabeza original y la
// tapa entera (la cabeza va del 4 % al 39 % del alto de la figura y mide el 42 % del ancho); las caras traen un 11 %
// de margen transparente, así que su imagen mide 0,46 / 0,78 ≈ 0,59 del ancho de la figura.
const ANCHO_CARA = 0.59
const MARGEN_CARA = 0.109
const ARRIBA_CARA = 0.025

// La cara para una figura cuyo dibujo entero mide «alto» y tiene su base en y = 0 a «base» del alto de la imagen.
function crearCara(escena, alto, base) {
  return escena.add.image(0, (ARRIBA_CARA - base) * alto, caraDeInti(escena)).setOrigin(0.5, MARGEN_CARA).setDisplaySize(ANCHO_CARA * alto, ANCHO_CARA * alto)
}

export function caraDeInti(escena) {
  const prendas = partesDelNivel(escena.estado?.nivel ?? 1)
  const vestido = escena.estado && prendas.every((p) => escena.estado.puestas.includes(p.prenda))
  return vestido || escena.fiestaFinal || escena.time.now < (escena.felizHasta || 0) ? 'cara-inti-feliz' : 'cara-inti-frio'
}

export function crearDibujoInti(escena, figura, alto, base, textura) {
  const cuerpo = escena.add.image(0, 0, textura).setOrigin(0.5, base).setDisplaySize(alto, alto)
  const cara = crearCara(escena, alto, base)
  figura.add([cuerpo, cara])
  const dibujo = { cuerpo, cara, alto, textura, x: figura.x }
  cuerpo.once('destroy', () => {
    dibujo.gesto?.remove()
    dibujo.gesto = null
  })
  return dibujo
}

export function cambiarDibujoInti(dibujo, textura) {
  terminarGestoInti(dibujo)
  if (dibujo.textura === textura) return
  dibujo.textura = textura
  dibujo.cuerpo.setTexture(textura).setDisplaySize(dibujo.alto, dibujo.alto)
}

// El origen común permite que la ropa acompañe todos los gestos.
export function crearFiguraInti(escena) {
  const figura = escena.add.container(INTI.x, INTI.y).setDepth(1)
  escena.dibujoInti = crearDibujoInti(escena, figura, escena.altoImagenInti, escena.baseInti, 'figura-inti')
  escena.proximoFrio = 0
  ordenarPorY(figura)
  escena.respiracionInti = vidaActiva() ? escena.tweens.add({ targets: figura, scaleY: 1.02, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' }) : null
  return figura
}

// La cara sigue mostrando el frío con la capa de vida apagada.
export function actualizarCaraInti(escena) {
  const cara = caraDeInti(escena)
  const imagen = escena.dibujoInti.cara
  if (imagen.texture.key !== cara) imagen.setTexture(cara)
}

export function mostrarFrioInti(escena, fuerza = 1) {
  if (!vidaActiva()) return
  const p = escena.probador
  const lugar = p ?? escena
  const figura = p?.figura ?? escena.figuraInti
  const dibujo = lugar.dibujoInti
  lugar.proximoFrio = escena.time.now + 3000
  animarGestoInti(escena, dibujo, 'frio')
  dibujo.temblor?.remove()
  figura.x = dibujo.x
  dibujo.temblor = escena.tweens.add({
    targets: figura, x: dibujo.x + (p ? 4 : INTI.alto * 0.01 * fuerza), duration: 55, yoyo: true, repeat: 5,
    onComplete: () => { figura.x = dibujo.x; dibujo.temblor = null },
  })
  if (p) return
  // El vaho sigue la boca mientras respira y saluda.
  const boca = figura.getWorldTransformMatrix().transformPoint(0, (0.30 - escena.baseInti) * escena.altoImagenInti)
  for (let i = 0; i < 3; i++) {
    const vaho = escena.add.circle(boca.x, boca.y, 2 + i, 0xffffff, 0.35).setDepth(figura.depth + 0.01)
    escena.tweens.add({ targets: vaho, x: vaho.x + 8 + i * 3, y: vaho.y - 10 - i * 4, alpha: 0, delay: i * 120, duration: 900 + i * 120, onComplete: () => vaho.destroy() })
  }
}

export function actualizarVidaInti(escena) {
  if (!vidaActiva()) return
  const ahora = escena.time.now
  const figura = escena.figuraInti
  const cerca = Math.hypot(escena.posicion.x - INTI.x, escena.posicion.y - INTI.y) < 240
  if (cerca && !escena.cargada && !escena.estabaCercaInti && !escena.enTransicion) {
    escena.tweens.add({ targets: figura, y: INTI.y - INTI.alto * 0.03, angle: escena.posicion.x < INTI.x ? -4 : 4, duration: 180, yoyo: true })
  }
  escena.estabaCercaInti = cerca
  const prendas = partesDelNivel(escena.estado.nivel)
  const faltan = prendas.filter((p) => !escena.estado.puestas.includes(p.prenda)).length
  if (faltan && ahora >= (escena.proximoFrio || 0)) {
    mostrarFrioInti(escena, faltan / prendas.length)
  }
  // Con frío zapatea para calentarse (se inclina ±2° de un lado al otro cada 0,5 s); sin frío, se inclina un poco
  // hacia el lado donde está el protagonista.
  if (!escena.enTransicion && faltan) figura.angle = Math.sin(ahora / 1000 * Math.PI) * 2
  else if (!cerca && !escena.enTransicion) figura.angle = escena.posicion.x < INTI.x ? -1.5 : 1.5
}

export function vidaDeLana(escena, moviendo) {
  if (!vidaActiva()) return
  const ahora = escena.time.now
  if (!moviendo && ahora >= (escena.proximoGestoLana || 0)) {
    escena.proximoGestoLana = ahora + 3500
    escena.tweens.add({ targets: escena.lana, angle: 5, duration: 220, yoyo: true, repeat: 1 })
  }
  if (moviendo && ahora >= (escena.proximaHuellaLana || 0)) {
    escena.proximaHuellaLana = ahora + 350
    const huella = escena.add.ellipse(escena.estadoLana.x, escena.estadoLana.y, 12, 7, 0x70553b, 0.35).setDepth(0)
    ordenarEnSuelo(huella)
    escena.tweens.add({ targets: huella, alpha: 0, duration: 1800, onComplete: () => huella.destroy() })
  }
}
