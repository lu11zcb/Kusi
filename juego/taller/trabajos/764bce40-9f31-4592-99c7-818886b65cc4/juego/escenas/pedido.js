import { ajustarATamano } from '#kit/reproductor/dibujos/dibujos.js'
import { darVida } from '#kit/reproductor/efectos/mundoVivo.js'
import { dibujarGlobo } from '#kit/reproductor/interfaz/piezas.js'
import { ESCENARIO } from '../datos/escenario.js'
import { crearBoca } from '../dibujos/bocas.js'
import { texturaLetra } from '../dibujos/letras.js'

export function crearPedido(escena) {
  const { x, y, alto } = ESCENARIO.director
  const fondo = escena.add.graphics()
  const letra = escena.add.image(-33, -1, texturaLetra('a')).setScale(0.66)
  const cosa = escena.add.image(0, 0, 'ballena')
  const globo = escena.add.container(x, y - alto - 80, [fondo, letra, cosa])
    .setDepth(9).setVisible(false)
  darVida(escena, cosa, 'mecer')
  let salto
  let boca

  return {
    mostrar(pedido) {
      const porCosa = pedido?.tipo === 'cosa'
      const porSonido = pedido?.tipo === 'sonido'
      const abierta = pedido?.tipo === 'fuerte' || pedido?.tipo === 'boca_abierta'
      boca?.destroy()
      boca = null
      globo.setVisible(Boolean(pedido && pedido.tipo !== 'descubrir'))
      if (!globo.visible) return

      letra.setVisible(porSonido)
      cosa.setVisible(porCosa)
      if (!porCosa) {
        const id = porSonido ? pedido.vocal : abierta ? 'a' : 'u'
        dibujarGlobo(fondo, porSonido ? 148 : 102, 96, { relleno: 0xdef8ff })
        if (porSonido) letra.setTexture(texturaLetra(id))
        boca = crearBoca(escena, id, porSonido ? 59 : 82)
        globo.add(boca.setPosition(porSonido ? 36 : 0, 0))
        return
      }

      // El cuadro ocupa el mismo globo, con escarcha en el borde interior.
      dibujarGlobo(fondo, 150, 136, { relleno: 0xeafaff })
      fondo.lineStyle(4, 0xa6def0, 1).strokeRoundedRect(-68, -61, 136, 122, 18)
      fondo.lineStyle(2, 0xffffff, 1).lineBetween(-58, -48, -45, -56)
      fondo.lineBetween(58, 48, 45, 56)
      ajustarATamano(cosa.setTexture(pedido.cosa), 130, 116)
      if (escena.vida) {
        salto?.stop()
        cosa.y = 14
        salto = escena.tweens.add({ targets: cosa, y: 0, duration: 320, ease: 'Back.Out' })
      }
    },
    cantar(pedido) {
      if (pedido?.tipo === 'cosa' && pedido.cosa === 'ballena') {
        escena.lejos.ballenaCanta(escena.tiempoMundo)
      }
    },
  }
}
