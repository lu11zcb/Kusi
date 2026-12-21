import { evaluarCorte } from './niveles.js'

const DURACION_BRILLO = 4000

export function crearBrilloDeAyuda() {
  let pedidoActivo = null
  let hasta = null
  return {
    activar(pedido) {
      pedidoActivo = pedido
      hasta = null
    },
    ilumina(pedido, vocal, ahora) {
      if (!pedido || pedido !== pedidoActivo || !evaluarCorte(pedido, vocal).correcto) return false
      // El tiempo corre desde que se puede ver por lo menos una vocal correcta.
      hasta ??= ahora + DURACION_BRILLO
      return ahora < hasta
    },
  }
}
