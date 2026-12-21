import { COSAS, VOCALES, vocal } from './datos/vocales.js'
import guionEjemplo from './guion-ejemplo.json' with { type: 'json' }

const respuesta = (texto) => ({ texto, tipo: 'respuesta' })
const pregunta = (texto) => ({ texto, tipo: 'pregunta' })
const comentario = (texto) => ({ texto, tipo: 'comentario' })

export const FRASES_TUTORIAL = {
  inicio: respuesta('Toca el bloque de hielo para lanzarle una bola de nieve.'),
  recordatorio: respuesta('Toca el hielo, donde está la mano.'),
  cierre: respuesta('¡Así se juega! Ahora escucha al director.'),
}

const bocasAlDescubrir = {
  a: 'tu boca se abre grande',
  e: 'tu boca se abre',
  i: 'tu boca casi se cierra, como una sonrisa',
  o: 'tu boca se abre redonda',
  u: 'tu boca casi se cierra, como un piquito',
}

const pedidosPorTipo = {
  fuerte: 'Toca una vocal fuerte: la boca se abre mucho.',
  debil: 'Toca una vocal débil: la boca casi se cierra.',
  boca_abierta: 'Toca una vocal que abre mucho la boca.',
  boca_cerrada: 'Toca una vocal que casi cierra la boca.',
}

export const FRASES_SECRETO = [
  'Ahora te cuento un secreto de las vocales.',
  'A, E, O se llaman abiertas o fuertes.',
  'Porque al decirlas, la boca se abre mucho.',
  'Dilo conmigo: aaa, eee, ooo. ¿Sientes tu boca abierta?',
  'I, U se llaman cerradas o débiles.',
  'Porque al decirlas, la boca casi se cierra.',
  'Dilo conmigo: iii, uuu. ¿Sientes tu boca casi cerrada?',
].map(respuesta)

export const FRASES = {
  inicioNivel: {
    1: respuesta('¡Su canto se congela! Rompamos el hielo.'),
    2: respuesta('Llegan la O y la U. ¡Cuidado con Lobito!'),
    3: FRASES_SECRETO[0],
  },
  lobito: comentario('¡Lobito quiere morder la letra! Tócala antes.'),
  estornudo: comentario('¡Achís! A Lobito se le congeló el bigote.'),
  ventisca: comentario('¡Viene la ventisca! El viento mueve las letras.'),
  finNivel: respuesta('¡El coro ya canta su parte!'),
  inicioRepaso: respuesta('Ahora tú solo, sin ayuda.'),
  pedidosRepaso: [
    pregunta('Toca la E.'),
    pregunta('Toca una vocal débil.'),
    pregunta('Escucha: ooola. Toca su vocal.'),
  ],
  respuestasRepaso: [
    respuesta('Era la E: eee.'),
    respuesta('Era una débil: la I o la U.'),
    respuesta('Era la O: ooola.'),
  ],
  final: [
    respuesta('Fuertes o abiertas: A, E, O.'),
    respuesta('Débiles o cerradas: I, U.'),
  ],
  brillo: respuesta('Mira: la que brilla es la que busco.'),
}

export function frasesDescubrir(id) {
  const { letra, sonido } = vocal(id)
  return [
    respuesta('Esta es la ' + letra + '. Suena ' + sonido + '.'),
    respuesta('Al decir ' + sonido + ', ' + bocasAlDescubrir[id] + '.'),
    respuesta('Dilo conmigo: ¡' + sonido + '!'),
  ]
}

const confirmacionesDeEscucha = {
  fuerte: respuesta('¡Te oí! Tu boca se abrió mucho.'),
  debil: respuesta('¡Te oí! Tu boca casi se cerró.'),
  voz: respuesta('¡Muy bien, te escuché!'),
}
const confirmarVocal = (sonido) => respuesta('¡Te oí! Eso es ' + sonido + '.')

export function fraseAlEscuchar(pedido, resultado) {
  if (!resultado?.oyo) return null
  const oida = resultado.seguro && vocal(resultado.vocal)
  if (oida && oida.id === pedido.vocal) return confirmarVocal(oida.sonido)
  if (oida && oida.tipo === pedido.grupo) return confirmacionesDeEscucha[pedido.grupo]
  return confirmacionesDeEscucha.voz
}

export function fraseSonido(id) {
  const { letra, sonido } = vocal(id)
  return respuesta('La ' + letra + ': ' + sonido + '.')
}

export function tituloPedido(pedido) {
  if (pedido.tipo === 'sonido') return 'Toca la ' + vocal(pedido.vocal).letra
  if (pedido.tipo === 'cosa') return 'La vocal de ' + COSAS[pedido.cosa].nombre
  return pedidosPorTipo[pedido.tipo]
}

export function frasePedido(pedido) {
  if (pedido.tipo === 'descubrir') return frasesDescubrir(pedido.vocal)[0]
  if (pedido.tipo === 'sonido') {
    const { sonido, letra } = vocal(pedido.vocal)
    return pregunta('El director canta ' + sonido + '. ¡Toca la ' + letra + '!')
  }
  if (pedido.tipo === 'cosa') {
    const cosa = COSAS[pedido.cosa]
    if (cosa.tipo === 'sonido') return pregunta('La ballena canta uuu. ¿Qué vocal es? Tócala.')
    return pregunta('Escucha: ' + cosa.estirada + '. ¿Con qué vocal empieza? Tócala.')
  }
  return pregunta(pedidosPorTipo[pedido.tipo])
}

const clase = (letra) => letra.tipo === 'fuerte' ? 'fuerte' : 'débil'
const gesto = (letra) => letra.tipo === 'fuerte' ? 'la boca se abre mucho' : 'la boca casi se cierra'

export function fraseAcierto(id, pedido) {
  const letra = vocal(id)
  if (pedido?.tipo === 'cosa') {
    const { nombre, tipo } = COSAS[pedido.cosa]
    if (tipo === 'sonido') return respuesta('¡Sí! La ballena canta la U: uuu.')
    return respuesta('¡Sí! ' + nombre[0].toUpperCase() + nombre.slice(1) + ' empieza con la ' + letra.letra + '.')
  }
  if (pedido && !pedido.vocal) {
    return respuesta('¡Sí! La ' + letra.letra + ' es ' + clase(letra) + ': ' + gesto(letra) + '.')
  }
  return respuesta('¡Muy bien! Esa es la ' + letra.letra + ': ' + letra.sonido + '.')
}

export function frasePista(pedido, id) {
  const cortada = vocal(id)
  const inicio = 'Esa es la ' + cortada.letra + ': ' + cortada.sonido + '. '
  if (pedido.tipo === 'sonido') {
    const buscada = vocal(pedido.vocal)
    return respuesta(inicio + 'Busca la ' + buscada.letra + ': ' + buscada.sonido + '.')
  }
  if (pedido.tipo === 'cosa') {
    return respuesta(inicio + 'Escucha otra vez: ' + COSAS[pedido.cosa].estirada + '.')
  }
  const opuesta = cortada.tipo === 'fuerte' ? 'débil' : 'fuerte'
  return respuesta('La ' + cortada.letra + ' es ' + clase(cortada) + ': ' + gesto(cortada) + '. Busca una ' + opuesta + '.')
}

export function frasesAyuda(pedido, numero) {
  if (numero === 2) return [FRASES.brillo]
  if (pedido.tipo === 'descubrir') return frasesDescubrir(pedido.vocal).slice(0, 2)
  const consigna = frasePedido(pedido)
  if (!pedido.vocal) return [consigna]
  const letra = vocal(pedido.vocal)
  if (pedido.tipo === 'sonido') return [consigna, frasesDescubrir(letra.id)[1]]
  const cosa = COSAS[pedido.cosa]
  const pista = cosa.tipo === 'sonido'
    ? 'Escucha: ' + letra.sonido + '. ¿Qué letra suena así?'
    : 'Escucha: ' + cosa.estirada + '. Empieza con ' + letra.sonido + '.'
  return [consigna, respuesta(pista)]
}

export function frasesDeCierre(mensaje) {
  return mensaje.trim().split(/(?<=[.!?])\s+/u).flatMap((oracion) => {
    const frases = []
    while (oracion.length > 60) {
      const espacio = oracion.lastIndexOf(' ', 60)
      const corte = espacio > 0 ? espacio : 60
      frases.push(respuesta(oracion.slice(0, corte)))
      oracion = oracion.slice(corte).trimStart()
    }
    frases.push(respuesta(oracion))
    return frases
  })
}

// El grabador necesita cada variante que se puede oír durante una partida.
export function frasesDeKusi() {
  const frases = [
    ...Object.values(FRASES_TUTORIAL),
    ...Object.values(confirmacionesDeEscucha),
    ...Object.values(FRASES.inicioNivel), ...FRASES_SECRETO, FRASES.lobito, FRASES.estornudo, FRASES.ventisca,
    FRASES.finNivel, FRASES.inicioRepaso, ...FRASES.pedidosRepaso, ...FRASES.respuestasRepaso,
    ...FRASES.final, FRASES.brillo, ...frasesDeCierre(guionEjemplo.cierre.mensaje),
  ]
  const vocales = Object.keys(VOCALES)
  const pedidos = [
    ...vocales.map((vocal) => ({ tipo: 'sonido', vocal })),
    ...Object.values(COSAS).map(({ id, vocal }) => ({ tipo: 'cosa', cosa: id, vocal })),
    ...Object.keys(pedidosPorTipo).map((tipo) => ({ tipo })),
  ]
  for (const id of vocales) {
    frases.push(...frasesDescubrir(id), fraseSonido(id), confirmarVocal(VOCALES[id].sonido))
  }
  for (const pedido of pedidos) {
    frases.push(...frasesAyuda(pedido, 1))
    for (const id of vocales) {
      const grupo = pedido.tipo === 'fuerte' || pedido.tipo === 'boca_abierta' ? 'fuerte' : 'debil'
      const correcta = pedido.vocal ? id === pedido.vocal : vocal(id).tipo === grupo
      frases.push(correcta ? fraseAcierto(id, pedido) : frasePista(pedido, id))
    }
  }
  return [...new Set(frases.map(({ texto }) => texto))]
}
