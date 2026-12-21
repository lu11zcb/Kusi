import { ESCENARIO } from '../datos/escenario.js'
import { escarcha, estela } from './escarcha.js'

const CLAVE = 'bola-nieve'
const TAMANO = 34

export function dibujarBola(escena, { x, y }) {
  // El reproductor crea una textura de lienzo cuando falta el PNG.
  const imagen = escena.textures.exists(CLAVE) && escena.textures.get(CLAVE).getSourceImage()?.tagName === 'IMG'
  const dibujo = imagen
    ? escena.add.image(x, y, CLAVE).setDisplaySize(TAMANO, TAMANO)
    : escena.add.circle(x, y, TAMANO / 2, 0xffffff).setStrokeStyle(3, 0x80c8e9)
  return dibujo.setDepth(21)
}

export function moverDibujoBola(escena, dibujo, sombra, bola) {
  dibujo.setPosition(bola.x, bola.y)
  if (!sombra) return
  const altura = Math.max(0, ESCENARIO.mar.caida - bola.y)
  sombra.setPosition(bola.x, Math.max(ESCENARIO.mar.caida, bola.y + 7))
    .setAlpha(0.24 / (1 + altura / 140))
  if (Math.hypot(bola.x - bola.anterior.x, bola.y - bola.anterior.y) > 5) {
    estela(escena, bola.anterior.x, bola.anterior.y, 72)
  }
}

export function rebotarBola(escena, dibujo, bola) {
  const { x, y, vx } = bola
  const finX = Math.max(TAMANO, Math.min(escena.scale.width - TAMANO, x - Math.sign(vx) * 108))
  const mar = Math.max(ESCENARIO.mar.caida, y + 7)
  const reloj = { t: 0 }
  escena.tweens.add({
    targets: reloj, t: 1, duration: 440,
    onUpdate: () => {
      const { t } = reloj
      dibujo.setPosition(x + (finX - x) * t, y + (mar - y) * t ** 2 - 96 * t * (1 - t))
    },
    onComplete: () => dibujo.destroy(),
  })
}

export function caerBola(escena, dibujo) {
  const y = Math.max(dibujo.y, ESCENARIO.mar.caida)
  escena.tweens.add({
    targets: dibujo, y, duration: 260, ease: 'Quad.In',
    onComplete: () => {
      escarcha(escena, dibujo.x, y, 10)
      dibujo.destroy()
    },
  })
}
