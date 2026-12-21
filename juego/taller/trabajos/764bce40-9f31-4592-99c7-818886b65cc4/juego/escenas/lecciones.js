import { escucharVocal, necesitaPermisoMicrofono, pedirMicrofono } from '#kit/reproductor/interfaz/microfono.js'
import { vocalesDelTipo } from '../datos/vocales.js'
import { crearBoca, crearIconoMicrofono, crearTarjetaBoca, LIMITES_MICROFONO } from '../dibujos/bocas.js'
import { FRASES, frasesDescubrir } from '../frases.js'
import { crearLeccion, pasosDelSecreto } from '../logica/leccion.js'

function crearPausaDeEscucha(escena) {
  const { icono, alNivel } = crearIconoMicrofono(escena)
  let escuchando = false
  return {
    async escuchar({ segundos }) {
      try {
        // La portada pide permiso. Si ya lo hizo, el kit devuelve la decisión de la sesión.
        if (necesitaPermisoMicrofono() || !await pedirMicrofono()) return null
        if (!icono.scene || !escena.sys.isActive()) return null
        escuchando = true
        return await escucharVocal({ segundos, alNivel: escena.vida ? alNivel : undefined })
      } catch {
        return null
      } finally {
        escuchando = false
      }
    },
    actualizar({ x, y }) {
      icono.setVisible(escuchando).setPosition(x, y)
    },
    destruir() { icono.destroy() },
  }
}

export function disposicionDescubrir({ x, y, displayWidth }) {
  return {
    boca: { x: x + 143, y },
    microfono: { x: x - displayWidth / 2 - 20 - LIMITES_MICROFONO.semiancho, y },
  }
}

export function presentarVocal(escena, id, seguir, alTerminar) {
  const tarjeta = crearTarjetaBoca(escena, id, 0, 0)
  const escucha = crearPausaDeEscucha(escena)
  const pasos = frasesDescubrir(id).map((frase) => ({ frase }))
  if (!escena.pedidoPresentado) pasos.unshift({ frase: FRASES.inicioNivel[escena.estado.nivel] })
  pasos.push({ pausa: { vocal: id, segundos: 2.5 } })
  const leccion = crearLeccion(pasos, escena.ritmo, () => {}, () => {
    tarjeta.boca.destroy()
    escucha.destruir()
    alTerminar()
  }, escucha.escuchar)

  return {
    actualizar(ahora) {
      const { boca, microfono } = disposicionDescubrir(seguir())
      tarjeta.boca.setPosition(boca.x, boca.y)
      const pausa = leccion.enPausa()
      if (escena.vida) tarjeta.latir(escena.tiempoMundo, escena.ritmo.sonando(), pausa)
      escucha.actualizar(microfono)
      leccion.actualizar(ahora)
    },
  }
}

const Y_FILA = 250
const PASO_FILA = 150
// Las dos filas dejan sus micrófonos a la izquierda del coro.
export const FILAS_SECRETO = [
  { grupo: 'fuerte', xFila: 110, xGuia: 1027 },
  { grupo: 'debil', xFila: 600, xGuia: 1193 },
].map(({ grupo, xFila, xGuia }) => {
  const vocales = vocalesDelTipo(grupo)
  const mitad = (vocales.length - 1) / 2
  return {
    grupo,
    xGuia,
    tarjetas: vocales.map(({ id }, i) => ({ id, x: xFila + i * PASO_FILA, y: Y_FILA, xGuia: xGuia + (i - mitad) * 49 })),
    microfono: { x: xFila + mitad * PASO_FILA, y: Y_FILA + 178 },
  }
})
const Y_GUIA = 630
const LADO_TARJETA_GUIA = 166
const Y_LETRA_GUIA = 88
const ESCALA_GUIA = 0.38
// Así la letra conserva unos 28 px en la guía con el mismo ancho de tarjeta.
const ESCALA_LETRA_GUIA = 1.7

export function presentarSecreto(escena, alTerminar) {
  const escucha = crearPausaDeEscucha(escena)
  const letreros = []
  const tarjetas = new Map()
  for (const { grupo, xGuia, tarjetas: posiciones } of FILAS_SECRETO) {
    const marco = escena.add.image(0, 0, 'bloque-hielo').setDisplaySize(posiciones.length * 54 + 20, 56)
    const boca = crearBoca(escena, grupo === 'fuerte' ? 'a' : 'u', 37)
    letreros.push(escena.add.container(xGuia, Y_GUIA - 43, [marco, boca]).setDepth(23).setVisible(false))
    for (const { id, x, y, xGuia } of posiciones) {
      const tarjeta = crearTarjetaBoca(escena, id, x, y, true)
      tarjeta.boca.setVisible(false)
      tarjetas.set(id, { ...tarjeta, grupo, xGuia })
    }
  }

  let filaActual
  let ejemplo
  const leccion = crearLeccion(pasosDelSecreto(), escena.ritmo, ({ boca, pausa }) => {
    ejemplo = boca
    filaActual = pausa && FILAS_SECRETO.find(({ grupo }) => grupo === pausa.grupo)
    if (boca) tarjetas.get(boca).boca.setVisible(true)
  }, () => {
    escucha.destruir()
    for (const letrero of letreros) letrero.setVisible(true)
    for (const tarjeta of tarjetas.values()) {
      const { boca, marco, letra, xGuia } = tarjeta
      tarjeta.latir(0, false, false)
      if (escena.vida) {
        const movimiento = { duration: 550, ease: 'Sine.InOut' }
        escena.tweens.add({ ...movimiento, targets: boca, x: xGuia, y: Y_GUIA, scale: ESCALA_GUIA })
        escena.tweens.add({
          ...movimiento, targets: marco, displayWidth: LADO_TARJETA_GUIA, displayHeight: LADO_TARJETA_GUIA,
        })
        escena.tweens.add({ ...movimiento, targets: letra, y: Y_LETRA_GUIA, scale: ESCALA_LETRA_GUIA })
      } else {
        boca.setPosition(xGuia, Y_GUIA).setScale(ESCALA_GUIA)
        marco.setDisplaySize(LADO_TARJETA_GUIA, LADO_TARJETA_GUIA)
        letra.setY(Y_LETRA_GUIA).setScale(ESCALA_LETRA_GUIA)
      }
    }
    alTerminar()
  }, escucha.escuchar)

  return {
    actualizar(ahora) {
      const pausa = leccion.enPausa()
      if (escena.vida) {
        for (const [id, tarjeta] of tarjetas) {
          tarjeta.latir(escena.tiempoMundo, ejemplo === id && escena.ritmo.sonando(),
            pausa && tarjeta.grupo === filaActual?.grupo)
        }
      }
      if (filaActual) escucha.actualizar(filaActual.microfono)
      leccion.actualizar(ahora)
    },
    ocultarGuia() {
      for (const letrero of letreros) letrero.destroy()
      for (const { boca, marco, letra } of tarjetas.values()) {
        escena.tweens.killTweensOf([boca, marco, letra])
        boca.destroy()
      }
    },
  }
}
