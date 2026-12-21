import { vocalesDelTipo } from '../datos/vocales.js'
import { FRASES_SECRETO, fraseAlEscuchar, fraseSonido } from '../frases.js'

export const PAUSA_PARA_DECIR = 2000

export function pasosDelSecreto() {
  const [inicio, abiertas, porQueAbiertas, diloAbiertas, cerradas, porQueCerradas, diloCerradas] = FRASES_SECRETO
  const ejemplos = (grupo) => vocalesDelTipo(grupo).map(({ id }) => ({ frase: fraseSonido(id), boca: id, grupo }))
  return [
    { frase: inicio },
    ...ejemplos('fuerte'),
    { frase: abiertas }, { frase: porQueAbiertas }, { frase: diloAbiertas }, { pausa: { grupo: 'fuerte', segundos: 4 } },
    ...ejemplos('debil'),
    { frase: cerradas }, { frase: porQueCerradas }, { frase: diloCerradas }, { pausa: { grupo: 'debil', segundos: 4 } },
  ]
}

export function crearLeccion(pasos, ritmo, mostrar, alTerminar, escuchar) {
  let indice = 0
  let hasta = 0
  let actual
  let escuchando = false
  let respuesta

  async function oir(pedido) {
    escuchando = true
    try {
      respuesta = fraseAlEscuchar(pedido, await escuchar(pedido))
    } finally {
      escuchando = false
    }
  }

  return {
    actualizar(ahora) {
      if (escuchando || ahora < hasta || !ritmo.libre()) return
      if (respuesta) {
        ritmo.decir(respuesta)
        respuesta = null
        return
      }
      actual = pasos[indice++]
      if (!actual) {
        alTerminar()
        return
      }
      if (actual.pausa) {
        hasta = ahora + PAUSA_PARA_DECIR
        if (escuchar) void oir(actual.pausa)
      }
      mostrar(actual)
      if (actual.frase) ritmo.decir(actual.frase)
    },
    enPausa: () => Boolean(actual?.pausa),
  }
}
