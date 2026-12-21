import { FRASES } from '../logica/fases.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { moverConColisiones } from '#kit/reproductor/logica/exploracion.js'
import { MUNDO } from '../datos/plaza.js'

export function actualizarJuegoLana(escena, segundos) {
  if (escena.estado.nivel !== 1) return
  const l = escena.estadoLana, ahora = escena.time.now
  const vista = escena.cameras.main.worldView
  if (!escena.lanaPresentada && vista.contains(l.x, l.y)) {
    escena.lanaPresentada = true
    escena.decir(FRASES.presentaLana, { tipo: 'comentario' })
  }
  const dx = l.x - escena.posicion.x, dy = l.y - escena.posicion.y, distancia = Math.hypot(dx, dy)
  if (!escena.juegoLana && distancia < 120 && ahora > (escena.proximoJuegoLana || 0)) {
    escena.juegoLana = { inicio: ahora, x: l.x, y: l.y, dx: distancia ? dx / distancia : 1, dy: distancia ? dy / distancia : 0 }
  }
  const juego = escena.juegoLana
  if (!juego) return
  const transcurrido = ahora - juego.inicio
  if (transcurrido < 800) {
    l.x = juego.x; l.y = juego.y
    escena.lana.setPosition(l.x, l.y - (vidaActiva() ? Math.abs(Math.sin(transcurrido / 800 * Math.PI * 2)) * 24 : 0))
    if (vidaActiva()) escena.lana.setAngle(Math.sin(transcurrido / 80) * 6)
  } else {
    const nueva = moverConColisiones(l, { x: juego.dx, y: juego.dy }, 180, segundos, { limites: { izquierda: 0, derecha: MUNDO.ancho, arriba: 0, abajo: MUNDO.alto }, obstaculos: escena.obstaculos, radio: 20 })
    Object.assign(l, nueva, { mira: juego.dx < 0 ? -1 : 1 })
    escena.lana.setPosition(l.x, l.y).setAngle(0)
    escena.lana.animar(true, l.mira, ahora)
  }
  if (transcurrido >= 1700) {
    escena.juegoLana = null
    escena.proximoJuegoLana = ahora + 6000
  }
}
