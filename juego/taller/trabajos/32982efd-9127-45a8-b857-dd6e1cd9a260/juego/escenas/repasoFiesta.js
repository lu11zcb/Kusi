import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { decir } from '#kit/reproductor/logica/voz.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { areaDeToque } from '../logica/probador.js'
import { crearRepaso, preguntaActual, contestarRepaso, INICIO_REPASO, CIERRE_REPASO } from '../logica/repaso.js'
import { crearAcercamientoInti } from './probador.js'

function decirYEsperar(escena, repaso, frase, continuar) {
  const lectura = Math.max(1400, 750 + frase.length * 35)
  let inicio = null
  let pendiente = true
  const programar = (ms) => {
    if (!pendiente || escena.repasoFiesta !== repaso) return
    repaso.espera?.remove()
    repaso.espera = escena.time.delayedCall(ms, () => {
      pendiente = false
      continuar()
    })
  }
  // Si se interrumpe el audio antes de empezar, el repaso igual continúa.
  programar(7500)
  escena.decir(frase, { tipo: 'respuesta' }, (texto, hud) => decir(texto, {
    ...hud,
    alEmpezar() {
      hud.alEmpezar()
      inicio = escena.time.now
      programar(7500)
    },
    alSinVoz() {
      hud.alSinVoz()
      programar(lectura)
    },
    alTerminar() {
      hud.alTerminar()
      programar(Math.max(350, lectura - (escena.time.now - inicio)))
    },
  }))
}

function mostrarPregunta(escena, repaso, actual) {
  repaso.actual = actual
  escena.decir(actual.pregunta, { tipo: 'pregunta', fijo: true })
}

export function abrirRepaso(escena, alTerminar) {
  if (escena.repasoFiesta) return
  escena.enTransicion = true
  escena.pausaCelebracion = true
  if (escena.volumenViento) escena.volumenViento.gain.value = 0
  escena.botonSoltar.ocultar()
  escena.flechasBorde?.forEach((flecha) => flecha.setVisible(false))
  const repaso = { ...crearAcercamientoInti(escena), estado: crearRepaso(), zonas: {}, actual: null, alTerminar }
  escena.repasoFiesta = repaso
  for (const [id, zona] of Object.entries(ZONAS_INTI)) {
    const { x, y, ancho, alto } = areaDeToque(zona, repaso.alto, repaso.figura.x, repaso.figura.y)
    const borde = escena.add.rectangle(x, y, zona.ancho * repaso.alto, zona.alto * repaso.alto, 0xffffff, 0.08)
      .setRounded(16).setStrokeStyle(4, 0xffffff, 0.65)
    const toque = escena.add.zone(x, y, ancho, alto).setScrollFactor(0).setInteractive({ useHandCursor: true })
    toque.on('pointerdown', () => tocarZonaRepaso(escena, id))
    repaso.capa.add([borde, toque])
    repaso.zonas[id] = borde
  }
  if (vidaActiva()) {
    escena.tweens.add({ targets: Object.values(repaso.zonas), alpha: 0.65, duration: 900, yoyo: true, repeat: -1 })
  }
  decirYEsperar(escena, repaso, INICIO_REPASO, () => mostrarPregunta(escena, repaso, preguntaActual(repaso.estado)))
}

export function cerrarRepaso(escena) {
  const repaso = escena.repasoFiesta
  if (!repaso) return
  escena.repasoFiesta = null
  repaso.espera?.remove()
  const efectos = [repaso.figura, ...Object.values(repaso.zonas)]
  if (repaso.destello) efectos.push(repaso.destello)
  escena.tweens.killTweensOf(efectos)
  if (repaso.capa.scene) repaso.capa.destroy(true)
  for (const control of repaso.controles) {
    if (control.objeto.scene) control.objeto.setVisible(control.visible)
  }
}

function realzarZona(escena, repaso, id, acierto) {
  const borde = repaso.zonas[id]
  borde.setFillStyle(0xffde69, 0.38).setStrokeStyle(5, 0xffde69)
  if (!acierto || !vidaActiva()) return
  const destello = escena.add.star(borde.x, borde.y, 4, 6, 20, 0xffffae)
  repaso.capa.add(destello)
  repaso.destello = destello
  escena.tweens.add({ targets: destello, scale: 2, alpha: 0, duration: 420, onComplete: () => destello.destroy() })
  escena.tweens.add({ targets: repaso.figura, y: repaso.figura.y - 16, duration: 170, yoyo: true, ease: 'Sine.Out' })
}

export function tocarZonaRepaso(escena, id) {
  const repaso = escena.repasoFiesta
  if (!repaso?.actual) return
  const resultado = contestarRepaso(repaso.estado, id)
  if (!resultado) return
  const { estado, aviso, frase, correcto, revelada } = resultado
  const zonaRealzada = correcto ? id : revelada
  repaso.actual = null
  repaso.estado = estado
  if (aviso) escena.emitir('accion', aviso)
  if (zonaRealzada) realzarZona(escena, repaso, zonaRealzada, correcto)
  decirYEsperar(escena, repaso, frase, () => {
    if (zonaRealzada) repaso.zonas[zonaRealzada].setFillStyle(0xffffff, 0.08).setStrokeStyle(4, 0xffffff, 0.65)
    const actual = preguntaActual(estado)
    if (actual) {
      mostrarPregunta(escena, repaso, actual)
    } else {
      decirYEsperar(escena, repaso, CIERRE_REPASO, () => {
        cerrarRepaso(escena)
        repaso.alTerminar()
      })
    }
  })
}
