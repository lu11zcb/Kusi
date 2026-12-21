import { ORDEN_ROPA } from '../datos/partes.js'

// En orden de mayor a menor cobertura para elegir el dibujo que ya trae más prendas.
const DIBUJOS = [
  ['inti-pmgtb', ['poncho', 'manga', 'guante', 'pantalon', 'bota']],
  ['inti-pmgt', ['poncho', 'manga', 'guante', 'pantalon']],
  ['inti-pmgb', ['poncho', 'manga', 'guante', 'bota']],
  ['inti-pmg', ['poncho', 'manga', 'guante']],
  ['inti-pm', ['poncho', 'manga']],
  ['inti-pg', ['poncho', 'guante']],
  ['inti-p', ['poncho']],
  ['figura-inti', []],
]

export function estadoInti(puestas) {
  const [textura, incluidas] = DIBUJOS.find(([, prendas]) => prendas.every((prenda) => puestas.includes(prenda)))
  const capas = ORDEN_ROPA.filter((prenda) => prenda !== 'sombrero' && puestas.includes(prenda) && !incluidas.includes(prenda))
  return { textura, capas }
}
