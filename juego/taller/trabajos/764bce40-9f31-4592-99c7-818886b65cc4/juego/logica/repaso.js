import { vocal } from '../datos/vocales.js'
import { FRASES } from '../frases.js'
import { evaluarCorte } from './niveles.js'

const TANDAS = [
  { letras: ['a', 'e', 'u'], pedido: { tipo: 'sonido', vocal: 'e' } },
  { letras: ['a', 'o', 'i'], pedido: { tipo: 'debil' } },
  { letras: ['o', 'i', 'e'], pedido: { tipo: 'cosa', cosa: 'ola', vocal: 'o' } },
]

function tanda(indice) {
  const { letras, pedido } = TANDAS[indice]
  return { indice, letras: [...letras], pedido: { ...pedido }, pregunta: FRASES.pedidosRepaso[indice], respondida: false, terminado: false }
}

export function crearRepaso() {
  return tanda(0)
}

// La escena abre la siguiente tanda después de mostrar la respuesta, o repone
// la misma si todas las letras se fueron al mar antes de un corte.
export function siguienteTanda(estado) {
  if (estado.terminado || !estado.respondida) return estado
  return tanda(estado.indice + 1)
}

export function responder(estado, id) {
  const letra = vocal(id)
  if (estado.respondida || !letra || !estado.letras.includes(letra.id)) {
    return { estado, aviso: null, frase: null, terminado: estado.terminado }
  }
  const { correcto } = evaluarCorte(estado.pedido, letra.id)
  const terminado = estado.indice === TANDAS.length - 1
  return {
    estado: { ...estado, respondida: true, terminado }, terminado, correcto,
    aviso: { tipo: 'accion', nivel: 3, reto: 'Repaso · ' + estado.pregunta.texto, respuesta: letra.letra, correcto },
    frase: correcto ? null : FRASES.respuestasRepaso[estado.indice],
  }
}
