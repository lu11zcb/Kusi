import { generador } from '#kit/reproductor/logica/decorado.js'
import { COSAS, vocal, vocalesHastaNivel } from '../datos/vocales.js'
import { fraseAcierto, frasePista, tituloPedido } from '../frases.js'

const ids = (vocales) => vocales.map(({ id }) => id)
const sonido = (vocal) => ({ tipo: 'sonido', vocal })
const cosa = (id) => ({ tipo: 'cosa', cosa: id, vocal: COSAS[id].vocal })
const descubrir = (vocal) => ({ tipo: 'descubrir', vocal })
const META = 6

export const NIVELES = {
  1: {
    vocales: ids(vocalesHastaNivel(1)), descubre: ['a', 'e', 'i'].map(descubrir),
    pedidos: ['a', 'e', 'i', 'a', 'e', 'i'].map(sonido),
    letrasPorTanda: [3], duracion: 2.6, lobito: false, ventisca: false,
  },
  2: {
    vocales: ids(vocalesHastaNivel(2)), descubre: ['o', 'u'].map(descubrir),
    // La ballena siempre sale. Dos de las otras cuatro cosas caben en los seis pedidos.
    pedidos: ['o', 'u', 'e'].map(sonido).concat(Object.keys(COSAS).map(cosa)),
    letrasPorTanda: [3, 4], duracion: 2.3, lobito: true, ventisca: false,
  },
  3: {
    vocales: ids(vocalesHastaNivel(3)), descubre: [],
    pedidos: ['fuerte', 'debil', 'fuerte', 'debil', 'boca_abierta', 'boca_cerrada'].map((tipo) => ({ tipo })),
    letrasPorTanda: [3, 4], duracion: 2, lobito: true, ventisca: true,
  },
}

function barajar(lista, azar) {
  const mezcla = [...lista]
  for (let i = mezcla.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    const elemento = mezcla[i]
    mezcla[i] = mezcla[j]
    mezcla[j] = elemento
  }
  return mezcla
}

export function crearNivel(n, semilla = 1) {
  const plan = NIVELES[n]
  const porDescubrir = [...plan.descubre]
  let pedidos = [...plan.pedidos]
  if (n === 2) {
    const cosas = barajar(pedidos.slice(3, -1), generador(semilla))
    pedidos = [...pedidos.slice(0, 3), ...cosas.slice(0, 2), pedidos.at(-1)]
  }
  return { nivel: n, fase: porDescubrir.length ? 'descubrir' : 'secreto', porDescubrir,
    notas: 0, meta: META, pedido: porDescubrir[0] ?? null, pedidos, semilla }
}

export function terminarSecreto(estado) {
  if (estado.fase !== 'secreto') return estado
  return { ...estado, fase: 'practicar', pedido: estado.pedidos[0] }
}

export function evaluarCorte(pedido, id) {
  const letra = vocal(id)
  let correcto = false
  if (pedido?.tipo === 'descubrir') correcto = true
  else if (!letra || !pedido) correcto = false
  else if (pedido.tipo === 'sonido' || pedido.tipo === 'cosa') correcto = letra.id === pedido.vocal
  else if (pedido.tipo === 'fuerte' || pedido.tipo === 'boca_abierta') correcto = letra.tipo === 'fuerte'
  else if (pedido.tipo === 'debil' || pedido.tipo === 'boca_cerrada') correcto = letra.tipo === 'debil'
  return { correcto }
}

export function siguienteTanda(estado, azar = generador(estado.semilla + estado.notas * 97)) {
  const { fase, pedido } = estado
  if (!pedido) return { letras: [], pedido: null }
  if (fase === 'descubrir') {
    return { letras: [pedido.vocal], pedido }
  }

  const plan = NIVELES[estado.nivel]
  const candidatas = barajar(plan.vocales, azar)
  const correcta = candidatas.find((id) => evaluarCorte(pedido, id).correcto)
  const distinta = candidatas.find((id) => !evaluarCorte(pedido, id).correcto)
  const cantidad = plan.letrasPorTanda[Math.floor(azar() * plan.letrasPorTanda.length)]
  const restantes = candidatas.filter((id) => id !== correcta && id !== distinta).slice(0, cantidad - 2)
  // Perder una letra en el mar no toca el estado, por eso se conserva el pedido.
  return { letras: barajar([correcta, distinta, ...restantes], azar), pedido }
}

export function registrarCorte(estado, id) {
  const letra = vocal(id)
  const { pedido, fase } = estado
  if (!pedido || !letra) {
    return { estado, correcto: false, notaGanada: false, nivelTerminado: fase === 'terminado', aviso: null, frase: null }
  }
  if (fase === 'descubrir') {
    const porDescubrir = estado.porDescubrir.slice(1)
    const siguiente = {
      ...estado, porDescubrir, fase: porDescubrir.length ? 'descubrir' : 'practicar',
      pedido: porDescubrir[0] ?? estado.pedidos[0],
    }
    return {
      estado: siguiente, correcto: true, notaGanada: false, nivelTerminado: false,
      aviso: null, frase: fraseAcierto(letra.id),
    }
  }

  const { correcto } = evaluarCorte(pedido, letra.id)
  const notas = estado.notas + Number(correcto)
  const nivelTerminado = notas >= estado.meta
  const siguiente = correcto
    ? { ...estado, notas, fase: nivelTerminado ? 'terminado' : fase, pedido: estado.pedidos[notas] ?? null }
    : estado
  return {
    estado: siguiente, correcto, notaGanada: correcto, nivelTerminado,
    aviso: { tipo: 'accion', nivel: estado.nivel, reto: 'Nivel ' + estado.nivel + ' · ' + tituloPedido(pedido),
      respuesta: letra.letra, correcto },
    frase: correcto ? fraseAcierto(letra.id, pedido) : frasePista(pedido, letra.id),
  }
}

export function marcador(estado) {
  return estado.notas + ' / ' + estado.meta
}
