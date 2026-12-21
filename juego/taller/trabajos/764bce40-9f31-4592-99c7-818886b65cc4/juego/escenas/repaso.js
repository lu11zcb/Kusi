import { FRASES } from '../frases.js'
import { crearRepaso, responder, siguienteTanda } from '../logica/repaso.js'
import { entradasDeLetras, PAUSA_TANDA } from '../logica/tandas.js'

export function crearRepasoEnEscena(escena) {
  let tanda = crearRepaso()
  let porPreguntar = true
  let proximaSalida = escena.time.now
  let entradas = []
  let primeraSalida
  escena.decir(FRASES.inicioRepaso)

  return {
    actualizar(ahora, tiempoMundo) {
      if (entradas.length) {
        if (tiempoMundo >= primeraSalida + entradas[0].demora && escena.ritmo.libre()) {
          const entrada = entradas.shift()
          escena.lanzar(entrada)
          primeraSalida = tiempoMundo - entrada.demora
        }
        return
      }
      if (escena.letras.size) return
      proximaSalida ??= ahora + PAUSA_TANDA
      if (ahora < proximaSalida || !escena.ritmo.libre()) return
      if (tanda.terminado) {
        escena.iniciarConcierto()
        return
      }
      if (porPreguntar) {
        tanda = siguienteTanda(tanda)
        porPreguntar = false
        if (tanda.pedido.tipo === 'sonido') escena.cantarPedido(tanda.pedido, tanda.pregunta)
        else escena.decir(tanda.pregunta)
        return
      }
      entradas = entradasDeLetras(escena.estado, tanda.letras)
      primeraSalida = tiempoMundo
      escena.lanzar(entradas.shift())
      proximaSalida = null
    },
    cortar(id, golpe) {
      const resultado = responder(tanda, escena.letras.get(id)?.letra.vocal)
      if (!resultado.aviso) return false
      tanda = resultado.estado
      entradas = []
      const { tipo, ...datos } = resultado.aviso
      escena.avisar(tipo, datos)
      if (resultado.correcto) escena.romperLetra(id, golpe)
      escena.vaciarTanda(true)
      escena.decir(resultado.frase)
      porPreguntar = true
      return resultado.correcto
    },
    pedidoSonoro: () => !porPreguntar && tanda.pedido.tipo === 'sonido' ? tanda : null,
    estado: () => ({ tanda: tanda.indice + 1, respondida: tanda.respondida }),
  }
}
