import guion from './guion-ejemplo.json' with { type: 'json' }
import {
  AVISO_CANGREJO, AYUDA_LENTA, CAIDA_POZA, CELEBRACION, CHOQUE_CANGREJO, COLORES, FALTA_GLOBO, INGLES, IR_AL_LORO, PISOTON, TUTORIAL,
  evaluarToque, frasePedido, frasesDePractica, palabrasNuevas,
} from './logica/pedidos.js'

export function frasesDeKusi() {
  const frases = new Set([
    ...TUTORIAL, '¡Muy bien!', AVISO_CANGREJO, PISOTON, CHOQUE_CANGREJO, CAIDA_POZA,
    CELEBRACION, FALTA_GLOBO, IR_AL_LORO, guion.consigna, guion.cierre.mensaje,
  ])
  const numeros = INGLES.slice(1).map((_, indice) => indice + 1)
  const colores = Object.keys(COLORES)
  const combinaciones = numeros.flatMap((numero) => colores.map((color) => ({ numero, color })))
  for (const reto of guion.retos) {
    frases.add(reto.consigna)
    reto.ayudas.forEach((ayuda) => frases.add(ayuda))
    for (const palabra of palabrasNuevas(reto.descubre)) {
      const { presentacion, felicitacion } = frasesDePractica(palabra)
      presentacion.forEach((frase) => frases.add(frase))
      frases.add(felicitacion)
    }
  }
  for (const pedido of combinaciones) {
    frases.add(frasePedido(pedido))
    frases.add(frasePedido({ ...pedido, espanol: true }))
    frases.add(AYUDA_LENTA(pedido))
    for (const globo of combinaciones) {
      frases.add(evaluarToque(pedido, globo).frase)
      frases.add(evaluarToque(pedido, globo, true).frase)
    }
  }
  return [...frases]
}
