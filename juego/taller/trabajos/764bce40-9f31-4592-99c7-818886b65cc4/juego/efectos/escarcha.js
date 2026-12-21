import { ESCENARIO } from '../datos/escenario.js'

const BLANCO = 0xffffff
const CELESTE = 0xb1eeff

export function escarcha(escena, x, y, cantidad, distancia = 28) {
  if (!escena.vida) return
  for (let i = 0; i < cantidad; i++) {
    const angulo = i * Math.PI * 2 / cantidad + Math.random() * 0.4
    const pedazo = escena.add.circle(x, y, 2 + Math.random() * 4, i % 2 ? BLANCO : CELESTE)
      .setDepth(18)
    escena.tweens.add({ targets: pedazo, x: x + Math.cos(angulo) * distancia, y: y + Math.sin(angulo) * distancia,
      alpha: 0, scale: 0.3, duration: 280 + i * 19, ease: 'Quad.Out', onComplete: () => pedazo.destroy() })
  }
}

export function estela(escena, x, y, duracion = 300) {
  const copo = escena.add.circle(x, y, 7, Math.random() < 0.5 ? BLANCO : CELESTE, 0.75).setDepth(11)
  escena.tweens.add({ targets: copo, alpha: 0, scale: 0.15, duration: duracion, onComplete: () => copo.destroy() })
}

export function salpicar(escena, x, y, cantidad = 6, escala = 1) {
  if (!escena.vida) return
  for (let i = 0; i < 2; i++) {
    const onda = escena.add.ellipse(x, y + i * 4 * escala, 30 * escala, 11 * escala, BLANCO, 0)
      .setStrokeStyle(2 * escala, BLANCO, 0.85).setDepth(12)
    escena.tweens.add({ targets: onda, scale: 2.6, alpha: 0, duration: 420 * escala, delay: i * 70 * escala,
      onComplete: () => onda.destroy() })
  }
  for (let i = 0; i < cantidad; i++) {
    const gota = escena.add.ellipse(x, y, 5 * escala, 9 * escala, i % 2 ? BLANCO : CELESTE, 0.95).setDepth(13)
    const reloj = { t: 0 }
    const ancho = (i / (cantidad - 1) - 0.5) * 104 * escala
    const alto = (18 + (i % 3) * 9) * escala
    escena.tweens.add({ targets: reloj, t: 1, duration: 340 * escala,
      onUpdate: () => gota.setPosition(x + ancho * reloj.t, y - alto * 4 * reloj.t * (1 - reloj.t)),
      onComplete: () => gota.destroy() })
  }
}

export function hundir(escena, dibujo) {
  salpicar(escena, dibujo.x, dibujo.y)
  if (!escena.vida) {
    dibujo.destroy()
    return
  }
  dibujo.setDepth(10)
  escena.tweens.add({ targets: dibujo, y: dibujo.y + 54, alpha: 0, scale: dibujo.scaleX * 0.75,
    duration: 350, onComplete: () => dibujo.destroy() })
}

export function hundirRapido(escena, dibujo, alTerminar) {
  const terminar = () => {
    dibujo.destroy()
    alTerminar?.()
  }
  if (!escena.vida || !dibujo.visible) {
    terminar()
    return
  }
  const mar = Math.max(dibujo.y, ESCENARIO.mar.caida)
  escena.tweens.add({ targets: dibujo, y: mar, angle: dibujo.angle - 16, duration: 420, ease: 'Quad.In',
    onComplete: () => {
      salpicar(escena, dibujo.x, mar, 3, 0.45)
      dibujo.setDepth(10)
      escena.tweens.add({ targets: dibujo, y: mar + 54, alpha: 0, duration: 180, onComplete: terminar })
    },
  })
}

export function destello(escena, x, y) {
  if (!escena.vida) return
  const luz = escena.add.circle(x, y, 9, BLANCO, 0.85).setDepth(19)
  escena.tweens.add({ targets: luz, scale: 1.45, alpha: 0, duration: 150, onComplete: () => luz.destroy() })
}
