import { ALTO, ANCHO } from '#kit/reproductor/medidas.js'
import { entradaCirculo } from './choques.js'

const ALCANCE_TOQUE = 95
const MARGEN_BLOQUE = 12
const RADIO_GOLPE = 70
const VELOCIDAD = 1500
const PAUSA_LANZAMIENTO = 0.45
const PASO_MAXIMO = 1 / 120
const RADIO_BOLA = 17

const enAire = (letra) => letra.estado == null || letra.estado === 'volando'

function contieneToque(letra, toque) {
  const mitad = letra.lado / 2 + MARGEN_BLOQUE
  const dx = toque.x - letra.x
  const dy = toque.y - letra.y
  const coseno = Math.cos(letra.rotacion ?? 0)
  const seno = Math.sin(letra.rotacion ?? 0)
  return Math.abs(dx * coseno + dy * seno) <= mitad && Math.abs(dy * coseno - dx * seno) <= mitad
}

export function apuntar(toque, letras) {
  const delante = letras.findLast((letra) => enAire(letra) && contieneToque(letra, toque))
  if (delante) return { x: delante.x, y: delante.y, idLetra: delante.id }

  let objetivo = { x: toque.x, y: toque.y, idLetra: null }
  let distancia = ALCANCE_TOQUE
  for (const letra of letras) {
    if (!enAire(letra)) continue
    const cerca = Math.hypot(letra.x - toque.x, letra.y - toque.y)
    if (cerca >= distancia) continue
    distancia = cerca
    objetivo = { x: letra.x, y: letra.y, idLetra: letra.id }
  }
  return objetivo
}

export function puedeLanzar(pendiente, ahora, ultimoLanzamiento) {
  return !pendiente && ahora >= ultimoLanzamiento + PAUSA_LANZAMIENTO
}

function velocidad(desde, destino, elevacion = 0) {
  const dx = destino.x - desde.x
  const dy = destino.y - desde.y
  const angulo = Math.atan2(dy, dx) + Math.sign(dx) * elevacion
  return { vx: VELOCIDAD * Math.cos(angulo), vy: VELOCIDAD * Math.sin(angulo) }
}

export function crearBola(desde, objetivo) {
  const inicial = velocidad(desde, objetivo, objetivo.idLetra == null ? 0 : -0.16)
  return { ...desde, ...inicial, rumbo: inicial, idLetra: objetivo.idLetra,
    destino: objetivo.idLetra == null ? { x: objetivo.x, y: objetivo.y } : null,
    edad: 0, deriva: 0, estado: 'volando', golpe: null }
}

export function avanzarBola(bola, segundos, { letras = [], empuje = 0, ancho = ANCHO, alto = ALTO } = {}) {
  if (bola.estado !== 'volando' || segundos <= 0) return bola
  // Solo la letra elegida puede recibir un golpe, aunque otra se cruce.
  const objetivo = bola.idLetra == null ? null : letras.find((letra) => letra.id === bola.idLetra && enAire(letra))
  const { destino } = bola
  let nueva = { ...bola, anterior: { x: bola.x, y: bola.y } }
  let restante = segundos
  while (restante > 1e-9) {
    const paso = Math.min(restante, PASO_MAXIMO)
    // Al principio apunta un poco por encima de la letra. Baja el arco
    // al tiempo que corrige el rumbo hacia donde se movió la letra.
    const elevacion = -0.16 + 0.22 * Math.min(1, nueva.edad / 0.36)
    const rumbo = objetivo ? velocidad(nueva, objetivo, elevacion)
      : destino ? velocidad(nueva, destino) : nueva.rumbo
    const deriva = nueva.deriva + empuje * paso
    const vx = rumbo.vx + (nueva.deriva + deriva) / 2
    const vy = rumbo.vy
    const hasta = { x: nueva.x + vx * paso, y: nueva.y + vy * paso }
    const entrada = objetivo ? entradaCirculo(nueva, hasta, objetivo, RADIO_GOLPE) : null
    if (entrada !== null) {
      return { ...nueva, x: nueva.x + vx * paso * entrada, y: nueva.y + vy * paso * entrada,
        vx, vy, estado: 'golpe', golpe: objetivo.id }
    }
    if (destino && Math.hypot(destino.x - nueva.x, destino.y - nueva.y) <= Math.hypot(vx, vy) * paso + 1e-9) {
      return { ...nueva, ...destino, estado: 'cae' }
    }
    nueva = { ...nueva, ...hasta, vx, vy, rumbo, deriva, edad: nueva.edad + paso }
    if (hasta.x < -RADIO_BOLA || hasta.x > ancho + RADIO_BOLA ||
        hasta.y < -RADIO_BOLA || hasta.y > alto + RADIO_BOLA) {
      return { ...nueva, estado: 'fuera' }
    }
    restante -= paso
  }
  return nueva
}
