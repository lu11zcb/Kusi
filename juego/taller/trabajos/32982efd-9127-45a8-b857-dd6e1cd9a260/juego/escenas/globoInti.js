import { dibujarGlobo } from '#kit/reproductor/interfaz/piezas.js'
import { estiloTexto, COLOR } from '#kit/reproductor/medidas.js'
import { MARGENES } from '../datos/margenes.js'
import { INTI } from '../datos/plaza.js'
import { partesDelNivel } from '../datos/partes.js'
import { FRASES } from '../logica/fases.js'

export function hablarInti(escena, frase) {
  escena.proximaFraseInti = escena.time.now + 10000 + Math.random() * 4000
  escena.globoInti?.destroy(true)
  const texto = escena.add.text(0, 0, frase, estiloTexto(28, COLOR.tinta, { align: 'center', wordWrap: { width: 260 } })).setOrigin(0.5)
  const ancho = Math.max(120, texto.width + 48)
  const alto = Math.max(64, texto.height + 28)
  const dibujo = escena.add.graphics()
  const probador = escena.probador
  dibujarGlobo(dibujo, ancho, alto, probador ? { cola: 'izquierda', colaY: 0 } : { colaX: 6 })
  const globo = escena.add.container(0, 0, [dibujo, texto]).setDepth(3700)
  // Conserva el lugar donde nació: cerrar el probador solo desvanece su globo.
  globo.probadorOrigen = probador
  if (probador) {
    dibujo.scaleX = -1
    globo.setScrollFactor(0, 0, true).setPosition(560 - ancho / 2, 330)
  }
  else {
    const base = 1 - MARGENES['figura-inti'].abajo
    const arriba = escena.estado.puestas.includes('sombrero') ? -0.05 : 0.06
    const puntaY = INTI.y + (arriba - base) * escena.altoImagenInti - 6
    globo.setPosition(INTI.x, puntaY - 28 - alto / 2)
  }
  escena.globoInti = globo
  escena.time.delayedCall(2500, () => {
    if (globo.scene) escena.tweens.add({ targets: globo, alpha: 0, duration: 350, onComplete: () => globo.destroy(true) })
  })
}

export function cerrarGloboProbador(escena, probador) {
  const globo = escena.globoInti
  if (!globo?.scene || globo.probadorOrigen !== probador) return
  escena.tweens.killTweensOf(globo)
  escena.tweens.add({ targets: globo, alpha: 0, duration: 200, onComplete: () => globo.destroy(true) })
}

export function agradecerInti(escena) {
  escena.felizHasta = escena.time.now + 2500
  const indice = escena.graciasInti || 0
  const frases = [FRASES.inti.calientito, FRASES.inti.gracias, FRASES.inti.abrigado]
  hablarInti(escena, frases[indice % frases.length])
  escena.graciasInti = indice + 1
}

export function actualizarHablaInti(escena) {
  const ahora = escena.time.now
  if (escena.globoInti?.scene) {
    escena.proximaFraseInti = ahora + 4000
    return
  }
  if (!escena.proximaFraseInti) escena.proximaFraseInti = ahora + 10000 + Math.random() * 4000
  if (ahora < escena.proximaFraseInti || escena.enTransicion || escena.fiestaFinal) return
  escena.proximaFraseInti = ahora + 10000 + Math.random() * 4000
  if (Math.hypot(escena.posicion.x - INTI.x, escena.posicion.y - INTI.y) >= 400) return
  if (partesDelNivel(escena.estado.nivel).every((p) => escena.estado.puestas.includes(p.prenda))) return
  hablarInti(escena, Math.random() < 0.5 ? FRASES.inti.frio : FRASES.inti.estornudo)
}
