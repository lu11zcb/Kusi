import { VOCES_DEL_CORO, VOZ_DEL_DIRECTOR } from '../datos/notas.js'
import { PANTALLA } from '../datos/escenario.js'
import { escarcha, estela } from '../efectos/escarcha.js'
import { FRASES, frasesDeCierre } from '../frases.js'
import { DURACION_ACORDE, DURACION_NOTA, notasDelConcierto } from '../logica/concierto.js'
import { crearVuelo } from '../logica/corte.js'
import { piezaMundo } from './piezaMundo.js'

const DURACION_VUELTA = 2640
const CINTAS = [
  { desde: -0.14, hasta: 1.16, y: 163, alto: 94, inclinacion: -44, color: 0x36fb68, luz: 0xddffd5 },
  { desde: -0.18, hasta: 1.09, y: 217, alto: 99, inclinacion: 53, color: 0x9045f2, luz: 0xeecfff },
  { desde: -0.08, hasta: 1.18, y: 270, alto: 110, inclinacion: -78, color: 0x13ff9f, luz: 0xcaffeb },
]
const FRANJAS = [
  { ancho: 1, alfa: 0.24 },
  { ancho: 0.65, alfa: 0.27 },
  { ancho: 0.30, alfa: 0.28 },
]

function dibujarAuroras(dibujo, tiempo) {
  dibujo.clear()
  const progreso = Math.min(1, tiempo / 1.5)
  const entrada = progreso * progreso * (3 - 2 * progreso)
  CINTAS.forEach(({ desde, hasta, y, alto, inclinacion, color, luz }, indice) => {
    const brillo = entrada * (1 + 0.12 * Math.sin(tiempo * 0.9 + indice * 1.6))
    const borde = Array.from({ length: 33 }, (_, i) => {
      const tramo = i / 32
      const x = PANTALLA.ancho * (desde + (hasta - desde) * tramo)
      const onda = Math.sin(i * 0.24 - tiempo * 0.55 + indice) * 30
        + Math.sin(i * 0.45 + tiempo * 0.36) * 13
      return { x, y: y + inclinacion * (tramo - 0.5) + onda }
    })
    // Las franjas superpuestas concentran la luz junto al borde de la cinta.
    for (const { ancho, alfa } of FRANJAS) {
      const fondo = borde.map(({ x, y }, i) => ({
        x, y: y + alto * ancho * Math.sin(Math.PI * i / 32),
      })).reverse()
      dibujo.fillStyle(color, alfa * brillo)
      dibujo.fillPoints(borde.concat(fondo), true)
    }
    dibujo.lineStyle(4, luz, 0.78 * brillo)
    dibujo.strokePoints(borde)
  })
  for (let i = 0; i < 14; i++) {
    const alfa = entrada * (0.32 + 0.25 * Math.sin(tiempo * 2 + i * 2))
    dibujo.fillStyle(0xfff4d8, alfa)
    dibujo.fillCircle(43 + i * 91, 142 + i * 37 % 147, 2 + i % 3)
  }
}

function subirNota(escena, pico) {
  const { x, y } = pico
  const luz = escena.add.circle(x, y, 27, 0xfff1b3, 0.35).setDepth(15)
  const nota = piezaMundo(escena, 'nota-hielo', { x, y, ancho: 40 },
    { origenY: 128, color: 0xf5faff, alto: 31 }).setDepth(16)
  escarcha(escena, x, y, 6, 34)
  escena.tweens.add({ targets: [nota, luz], y: y - 145, alpha: 0, duration: 940, ease: 'Sine.Out',
    onComplete: () => { nota.destroy(); luz.destroy() } })
}

function volarEnCirculo(escena, ahora, segundos, progreso) {
  const apoyo = escena.posicionApoyo()
  const angulo = progreso * 2 * Math.PI
  const x = apoyo.x + Math.sin(angulo) * 142
  const y = apoyo.y - (1 - Math.cos(angulo)) * 118
  const { x: anteriorX, y: anteriorY } = escena.vuelo
  const dx = x - anteriorX
  escena.vuelo = { ...escena.vuelo, x, y, fase: 'volando' }
  escena.actor.setPosition(x, y).setAngle(-18 * Math.sin(angulo))
  escena.personaje.animarMovimiento(dx < 0 ? 'izquierda' : 'derecha',
    Math.hypot(dx, y - anteriorY), segundos, ahora)
  if (Math.hypot(dx, y - anteriorY) > 3) estela(escena, anteriorX, anteriorY + 16)
}

export function crearConcierto(escena, alTerminar) {
  const notas = notasDelConcierto()
  const duracionMelodia = notas.length * DURACION_NOTA
  const auroras = escena.vida ? escena.add.graphics().setDepth(0.5) : null
  let inicio = null
  let indice = -1
  let activa = null
  let finAcorde = null
  let aterrizo = false
  let despedida = false
  let terminado = false

  return {
    actualizar(ahora, segundos) {
      if (inicio === null) {
        if (escena.vuelo.fase !== 'parado' || escena.notasVolviendo > 0 || !escena.ritmo.libre()) return
        inicio = ahora
        escena.ritmo.reservarCanto(Infinity)
        escena.canto.coro(notas, { tempo: 60000 / DURACION_NOTA })
        escena.director.pedir(duracionMelodia + DURACION_ACORDE)
        escena.lejos.ballenaSalta(escena.tiempoMundo)
        escena.publico.desfilar(escena.tiempoMundo)
      }

      const transcurrido = ahora - inicio
      if (auroras) dibujarAuroras(auroras, transcurrido / 1000)
      if (!aterrizo) {
        if (escena.vida && transcurrido < DURACION_VUELTA) {
          escena.sombra?.setAlpha(0.1)
          volarEnCirculo(escena, ahora, segundos, transcurrido / DURACION_VUELTA)
        } else {
          aterrizo = true
          escena.vuelo = crearVuelo(escena.posicionApoyo())
          escena.actor.setPosition(escena.vuelo.x, escena.vuelo.y).setAngle(0)
          escena.sombra?.setAlpha(0.23)
          escena.personaje.mostrarEstado('feliz', 'frente')
          escarcha(escena, escena.vuelo.x, escena.apoyo.y, 9, 44)
        }
      }

      const paso = Math.min(notas.length, Math.floor(transcurrido / DURACION_NOTA))
      if (paso !== indice) {
        indice = paso
        if (activa) escena.coro[activa.cantor].cuadro(0)
        activa = notas[indice] ?? null
        if (activa) {
          const cantor = escena.coro[activa.cantor]
          cantor.cuadro(activa.cuadro)
          escena.publico.cantar(escena.tiempoMundo)
          escena.publico.acertar(escena.tiempoMundo)
          if (escena.vida) subirNota(escena, cantor.pico(activa.cuadro))
        } else {
          // Las cuatro voces entran juntas sobre las notas de do mayor.
          const duracion = DURACION_ACORDE / 1000
          for (const [i, cantor] of escena.coro.entries()) {
            cantor.cuadro(1)
            escena.canto.cantar('a', { ...VOCES_DEL_CORO[i], duracion })
            if (escena.vida) subirNota(escena, cantor.pico(1))
          }
          escena.canto.cantar('a', { ...VOZ_DEL_DIRECTOR, nota: 'do3', duracion })
          finAcorde = ahora + DURACION_ACORDE
        }
      }

      if (aterrizo && finAcorde !== null && ahora >= finAcorde && !despedida) {
        despedida = true
        for (const cantor of escena.coro) cantor.cuadro(0)
        escena.director.celebrar()
        escena.ritmo.liberarCanto()
        for (const frase of FRASES.final) escena.decir(frase)
        for (const frase of frasesDeCierre(escena.datos.paquete.cierre.mensaje)) escena.decir(frase)
      }
      if (despedida && !terminado && escena.ritmo.libre()) {
        terminado = true
        alTerminar()
      }
    },
    vuela: () => inicio !== null && !aterrizo,
    estado: () => ({ vocal: activa?.vocal ?? null, aterrizo, terminado }),
  }
}
