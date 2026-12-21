import { generador } from '#kit/reproductor/logica/decorado.js'
import { segmentoTocaCirculo } from './choques.js'
import { evaluarCorte } from './niveles.js'

const IZQUIERDA = 380
const DERECHA = 820
const VELOCIDAD = 70
export const AGUA_LOBITO = 655
const MAR = AGUA_LOBITO
const HUNDIDO = MAR + 85
const ALTURA_SALTO = 470
const AVISO = 0.6
const SALTO = 0.7
const RADIO_MORDIDA = 70
const EPSILON = 1e-9

function espera(semilla, vuelta) {
  return 8 + 4 * generador(semilla + vuelta * 97)()
}

export function crearLobito(semilla = 1, nivel = 2) {
  if (nivel < 2) return null
  return {
    semilla, vuelta: 0, fase: 'nadando', x: IZQUIERDA, y: MAR, direccion: 1,
    tiempo: 0, duracion: espera(semilla, 0), objetivo: null, mordida: null, relanzar: null,
  }
}

function nadar(estado, segundos) {
  const ancho = DERECHA - IZQUIERDA
  const distancia = estado.direccion > 0 ? estado.x - IZQUIERDA : ancho + DERECHA - estado.x
  const recorrido = (distancia + VELOCIDAD * segundos) % (2 * ancho)
  const direccion = recorrido < ancho ? 1 : -1
  const x = direccion === 1 ? IZQUIERDA + recorrido : DERECHA - (recorrido - ancho)
  return { ...estado, x, direccion }
}

function alturaSalto(progreso) {
  return MAR - (MAR - ALTURA_SALTO) * 4 * progreso * (1 - progreso)
}

function acercar(x, destino, segundos) {
  return x + Math.sign(destino - x) * Math.min(Math.abs(destino - x), VELOCIDAD * segundos)
}

function elegirLetra(estado, letras) {
  // Predice un encuentro tras las burbujas. Solo considera letras en la bajada
  // y que Lobito puede alcanzar sin salir de su franja de mar.
  for (const letra of letras) {
    if (letra.estado !== 'volando' || letra.vy <= 0) continue
    for (const progreso of [0.15, 0.3, 0.5, 0.7, 0.85]) {
      const tiempo = AVISO + SALTO * progreso
      const x = letra.x + (letra.vx ?? 0) * tiempo
      const y = letra.y + letra.vy * tiempo + (letra.gravedad ?? 0) * tiempo ** 2 / 2
      if (x < IZQUIERDA || x > DERECHA || y >= (letra.yMar ?? MAR)) continue
      const xLobito = acercar(estado.x, x, tiempo - AVISO)
      if (Math.hypot(x - xLobito, y - alturaSalto(progreso)) < RADIO_MORDIDA) {
        return { id: letra.id, x }
      }
    }
  }
  return null
}

function cambiarFase(estado, fase, duracion) {
  return { ...estado, fase, duracion, tiempo: 0 }
}

function volverAlMar(estado) {
  const vuelta = estado.vuelta + 1
  return cambiarFase({ ...estado, vuelta, objetivo: null, correcta: false, y: MAR }, 'nadando', espera(estado.semilla, vuelta))
}

export function prepararSaltoLobito(estado) {
  // Al llegar al siguiente encuentro posible ya no habrá que esperar los 8 a 12 s.
  return estado?.fase === 'nadando' ? { ...estado, tiempo: estado.duracion } : estado
}

function zambullir(estado) {
  return cambiarFase({ ...estado, desdeY: estado.y }, 'zambullendose', 0.35)
}

export function avanzarLobito(estado, segundos, { letras = [], bolas = [], pedido, aplazarEstornudo } = {}) {
  if (!estado) return null
  let nuevo = { ...estado, mordida: null, relanzar: null }
  let restante = segundos
  while (restante > EPSILON) {
    if (nuevo.fase === 'nadando') {
      const paso = Math.min(restante, nuevo.duracion - nuevo.tiempo)
      nuevo = nadar(nuevo, paso)
      nuevo.tiempo += paso
      restante -= paso
      if (nuevo.tiempo < nuevo.duracion - EPSILON) break
      const objetivo = elegirLetra(nuevo, letras)
      // Si aún no hay una letra alcanzable, sigue nadando con el salto preparado.
      if (!objetivo) return nadar(nuevo, restante)
      const direccion = Math.sign(objetivo.x - nuevo.x) || nuevo.direccion
      nuevo = cambiarFase({ ...nuevo, objetivo, direccion }, 'avisando', AVISO)
      continue
    }

    const buscando = nuevo.fase === 'avisando' || nuevo.fase === 'saltando'
    if (buscando && bolas.some((bola) => segmentoTocaCirculo(bola.anterior ?? bola, bola, nuevo, 140))) {
      nuevo = zambullir({ ...nuevo, objetivo: null })
    }

    const paso = Math.min(restante, nuevo.duracion - nuevo.tiempo)
    nuevo.tiempo += paso
    restante -= paso
    if (nuevo.fase === 'saltando') {
      nuevo.x = acercar(nuevo.x, nuevo.objetivo.x, paso)
      nuevo.y = alturaSalto(nuevo.tiempo / SALTO)
      const letra = letras.find((letra) => letra.id === nuevo.objetivo.id && letra.estado === 'volando')
      if (letra && letra.vy > 0 && Math.hypot(letra.x - nuevo.x, letra.y - nuevo.y) < RADIO_MORDIDA) {
        const correcta = Boolean(pedido && evaluarCorte(pedido, letra.vocal).correcto)
        nuevo = cambiarFase({ ...nuevo, mordida: letra.id, correcta }, 'mordiendo', 0.15)
        // La escena retira la letra al recibir la mordida y conserva su vocal.
        return nuevo
      }
    }
    if (nuevo.fase === 'zambullendose') {
      nuevo.y = nuevo.desdeY + (HUNDIDO - nuevo.desdeY) * nuevo.tiempo / nuevo.duracion
    }
    if (nuevo.fase === 'asomando') {
      nuevo.y = HUNDIDO + (MAR - HUNDIDO) * nuevo.tiempo / nuevo.duracion
    }
    if (nuevo.tiempo < nuevo.duracion - EPSILON) continue

    if (nuevo.fase === 'avisando') {
      nuevo = cambiarFase(nuevo, 'saltando', SALTO)
    } else if (nuevo.fase === 'mordiendo') {
      nuevo = zambullir(nuevo)
    } else if (nuevo.fase === 'zambullendose') {
      nuevo = cambiarFase(nuevo, 'asomando', 0.3)
    } else if (nuevo.fase === 'asomando' && nuevo.correcta) {
      if (aplazarEstornudo) return nuevo
      nuevo = cambiarFase({ ...nuevo, y: MAR }, 'estornudando', 1)
    } else if (nuevo.fase === 'estornudando') {
      nuevo = volverAlMar({ ...nuevo, relanzar: nuevo.objetivo.id })
      return nuevo
    } else {
      nuevo = volverAlMar(nuevo)
    }
  }
  return nuevo
}
