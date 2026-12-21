import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { INTI, MUNDO } from '../datos/plaza.js'
import { FRASES } from '../logica/fases.js'
import { quitarPrendaPorViento } from '../logica/viento.js'
import { hablarInti } from './globoInti.js'
import { alejarDelHud } from './senalesPrendas.js'
import { ordenarEnSuelo } from './suelo.js'

const limitar = (valor, minimo, maximo) => Math.max(minimo, Math.min(valor, maximo))

export function volarPrendaEnRafaga(escena) {
  const resultado = quitarPrendaPorViento(escena.estado, escena.viento)
  if (!resultado) return
  const { prenda, estado } = resultado
  const { direccion } = escena.viento
  const { scrollX, scrollY } = escena.cameras.main
  const { width, height } = escena.scale
  const destino = alejarDelHud(escena, INTI.x + direccion * 260, INTI.y - 115)
  // Deja espacio para la señal por arriba y para los controles en las esquinas de abajo.
  const x = limitar(destino.x, Math.max(60, scrollX + 220), Math.min(MUNDO.ancho - 60, scrollX + width - 205))
  const y = limitar(destino.y, scrollY + 400, Math.min(MUNDO.alto - 60, scrollY + height - 75))

  escena.estado = estado
  escena.felizHasta = 0
  escena.actualizarPuestas()
  const suelto = escena.crearSuelto(prenda, x, y)
  if (vidaActiva()) animarVuelo(escena, suelto, direccion)
  else comenzarCarrera(escena, suelto)
  hablarInti(escena, FRASES.inti.rafaga)
}

function comenzarCarrera(escena, suelto) {
  if (!escena.sueltos.includes(suelto)) return
  escena.prendaEnCarrera = suelto
  escena.decir(FRASES.prendaAlViento(suelto.id), { tipo: 'comentario' })
}

function animarVuelo(escena, suelto, direccion) {
  const { objeto, senal, borde, x, y } = suelto
  const origen = { x: escena.figuraInti.x, y: escena.figuraInti.y - INTI.alto / 2 }
  suelto.volando = true
  objeto.setPosition(origen.x, origen.y).setDepth(2150)
  senal.setVisible(false)
  borde.setVisible(false)
  const vuelo = escena.tweens.addCounter({
    from: 0, to: 1, duration: 720,
    onUpdate: (tween) => {
      const avance = tween.getValue()
      objeto.setPosition(origen.x + (x - origen.x) * avance, origen.y + (y - origen.y) * avance - 95 * Math.sin(Math.PI * avance))
      objeto.setAngle(direccion * 360 * avance)
    },
    onComplete: () => {
      objeto.off('destroy', cancelar)
      objeto.setPosition(x, y).setAngle(0)
      ordenarEnSuelo(objeto)
      suelto.volando = false
      senal.setPosition(x, y).setVisible(true)
      borde.setVisible(true)
      comenzarCarrera(escena, suelto)
    },
  })
  const cancelar = () => vuelo.remove()
  objeto.once('destroy', cancelar)
}
