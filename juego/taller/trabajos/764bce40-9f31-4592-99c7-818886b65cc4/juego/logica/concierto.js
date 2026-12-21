import { VOCES_DEL_CORO } from '../datos/notas.js'
import { VOCALES } from '../datos/vocales.js'

export const DURACION_NOTA = 600
export const DURACION_ACORDE = 900
const MELODIA = ['do4', 'mi4', 'sol4', 'fa4', 're4']

export function notasDelConcierto() {
  return Object.values(VOCALES).map(({ id, tipo }, indice) => ({
    ...VOCES_DEL_CORO[indice % 3], nota: MELODIA[indice],
    vocal: id, cuadro: tipo === 'fuerte' ? 1 : 2, cantor: indice % 3,
  }))
}
