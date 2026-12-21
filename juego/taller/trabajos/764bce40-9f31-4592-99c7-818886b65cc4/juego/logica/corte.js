import { entradaCirculo } from './choques.js'

export { segmentoTocaCirculo } from './choques.js'

const DURACION_VUELO = 1.2
const DURACION_VUELTA = 0.45
const DURACION_REBOTE = 0.25
const SEGUIMIENTO = -Math.log(0.05) / 0.08
const VELOCIDAD_CORTE = 400
export const RADIO_CORTE = 85
const RADIO_INICIO_CORTE = 90
const CERCA_DEL_DEDO = 2
const BORDE_ESCENARIO = 600
const ALTURA_SOBRE_CORO = 470

export function crearVuelo(tempano) {
  const { x, y } = tempano
  return {
    tempano: { x, y }, x, y, anterior: { x, y }, vx: 0, vy: 0,
    fase: 'parado', tiempo: 0, tiempoVuelo: 0, esperaSoltar: false, tramoDeCorte: null,
  }
}

function mover(vuelo, x, y, paso) {
  if (x > BORDE_ESCENARIO) y = Math.min(y, ALTURA_SOBRE_CORO)
  return {
    ...vuelo, x, y, anterior: { x: vuelo.x, y: vuelo.y },
    vx: paso > 0 ? (x - vuelo.x) / paso : 0,
    vy: paso > 0 ? (y - vuelo.y) / paso : 0,
  }
}

function volver(vuelo) {
  return { ...vuelo, fase: 'volviendo', origen: { x: vuelo.x, y: vuelo.y }, tiempo: 0 }
}

function cercaDelPrimerToque(punto, primerToque) {
  return Math.hypot(punto.x - primerToque.x, punto.y - primerToque.y) < RADIO_INICIO_CORTE
}

function destinoDelVuelo(punto, desvio) {
  const x = punto.x + desvio / SEGUIMIENTO
  return { x, y: x > BORDE_ESCENARIO ? Math.min(punto.y, ALTURA_SOBRE_CORO) : punto.y }
}

export function avanzarVuelo(vuelo, { dedo, destinoFinal, primerToque, segundos, desvio = 0 }) {
  const objetivo = dedo ?? destinoFinal
  let nuevo = {
    ...vuelo, tramoDeCorte: null, anterior: { x: vuelo.x, y: vuelo.y },
    esperaSoltar: Boolean(dedo && vuelo.esperaSoltar),
  }
  if (nuevo.fase === 'parado') {
    if (!objetivo || vuelo.esperaSoltar && !dedo) return nuevo
    if (nuevo.esperaSoltar) return nuevo
    nuevo = { ...nuevo, fase: 'volando', tiempoVuelo: 0, primerToque: null }
  }
  let restante = segundos
  if (nuevo.fase === 'volando') {
    if (objetivo && restante > 0) {
      // El dedo puede moverse antes de que el personaje llegue al inicio del gesto.
      if (!nuevo.primerToque || (primerToque && primerToque !== nuevo.primerToque)) {
        nuevo.primerToque = primerToque ?? objetivo
        nuevo.corteActivo = cercaDelPrimerToque(nuevo, nuevo.primerToque)
      }
      const inicio = nuevo.primerToque
      const destino = destinoDelVuelo(objetivo, desvio)
      const destinoInicial = destinoDelVuelo(inicio, desvio)
      const acercandose = !nuevo.corteActivo && cercaDelPrimerToque(destinoInicial, inicio)
      const { x: destinoX, y: destinoY } = acercandose ? destinoInicial : destino
      // Al soltar se conserva el seguimiento y se cierra la distancia final del trazo.
      const paso = dedo ? Math.min(restante, DURACION_VUELO - nuevo.tiempoVuelo) : restante
      const avance = -Math.expm1(-SEGUIMIENTO * paso)
      const dx = destinoX - nuevo.x
      const dy = destinoY - nuevo.y
      const llego = !dedo && destinoX === destino.x && destinoY === destino.y &&
        Math.hypot(dx, dy) * (1 - avance) <= CERCA_DEL_DEDO
      nuevo = mover(nuevo, llego ? destinoX : nuevo.x + dx * avance,
        llego ? destinoY : nuevo.y + dy * avance, paso)
      nuevo.tiempoVuelo += paso
      if (nuevo.corteActivo || cercaDelPrimerToque(nuevo, inicio)) {
        // En el cuadro de llegada solo cuenta el tramo dentro del radio inicial.
        const { anterior, x, y, vx, vy } = nuevo
        const entrada = nuevo.corteActivo ? 0 : entradaCirculo(anterior, nuevo, inicio, RADIO_INICIO_CORTE)
        nuevo.tramoDeCorte = {
          anterior: { x: anterior.x + (x - anterior.x) * entrada, y: anterior.y + (y - anterior.y) * entrada },
          x, y, vx, vy,
        }
        nuevo.corteActivo = true
      }
      restante -= paso
      if (!dedo) return llego ? volver(nuevo) : nuevo
    }
    if (dedo && nuevo.tiempoVuelo < DURACION_VUELO - 1e-9) return nuevo
    nuevo = volver({ ...nuevo, esperaSoltar: Boolean(dedo) })
  }
  if (nuevo.fase === 'rebotando') {
    const paso = Math.min(restante, DURACION_REBOTE - nuevo.tiempo)
    const tiempo = nuevo.tiempo + paso
    const distancia = 95 * (1 - (1 - tiempo / DURACION_REBOTE) ** 2)
    nuevo = mover(nuevo, nuevo.origen.x + nuevo.rebote.x * distancia, nuevo.origen.y + nuevo.rebote.y * distancia, paso)
    nuevo.tiempo = tiempo
    if (tiempo < DURACION_REBOTE - 1e-9) return nuevo
    nuevo = volver(nuevo)
    restante -= paso
  }
  if (restante <= 0) return nuevo
  const paso = Math.min(restante, DURACION_VUELTA - nuevo.tiempo)
  const tiempo = nuevo.tiempo + paso
  if (tiempo >= DURACION_VUELTA - 1e-9) {
    return { ...crearVuelo(nuevo.tempano), esperaSoltar: nuevo.esperaSoltar, tramoDeCorte: nuevo.tramoDeCorte }
  }
  const progreso = tiempo / DURACION_VUELTA
  const avance = progreso * (2 - progreso)
  const { origen, tempano } = nuevo
  return {
    ...mover(nuevo, origen.x + (tempano.x - origen.x) * avance,
      origen.y + (tempano.y - origen.y) * avance - 35 * Math.sin(Math.PI * progreso), paso),
    tiempo,
  }
}

export function cortesDelCuadro(vuelo, letras, radio = RADIO_CORTE) {
  const tramo = vuelo.tramoDeCorte
  if (!tramo || Math.hypot(tramo.vx, tramo.vy) < VELOCIDAD_CORTE) return []
  return letras
    .filter((letra) => letra.estado == null || letra.estado === 'volando')
    .map((letra) => ({ id: letra.id, entrada: entradaCirculo(tramo.anterior, tramo, letra, radio) }))
    .filter(({ entrada }) => entrada !== null)
    .sort((a, b) => a.entrada - b.entrada)
    .map(({ id }) => id)
}

export function rebotar(vuelo, punto) {
  const tramo = vuelo.tramoDeCorte ?? vuelo
  let x = tramo.x - punto.x
  let y = tramo.y - punto.y
  // Si el tramo cruzó el centro, el rebote va por el lado de entrada.
  if (x * tramo.vx + y * tramo.vy >= 0) {
    x = -tramo.vx
    y = -tramo.vy
  }
  if (Math.max(tramo.x, punto.x) > BORDE_ESCENARIO) x = -Math.max(Math.abs(x), Math.abs(y))
  const distancia = Math.hypot(x, y)
  return {
    ...vuelo, x: tramo.x, y: tramo.y, fase: 'rebotando', tiempo: 0,
    origen: { x: tramo.x, y: tramo.y }, tramoDeCorte: null, esperaSoltar: true,
    rebote: distancia > 0 ? { x: x / distancia, y: y / distancia } : { x: -1, y: 0 },
  }
}

export function anguloDelCorte(vuelo) {
  const tramo = vuelo.tramoDeCorte ?? vuelo
  return Math.atan2(tramo.vy, tramo.vx)
}
