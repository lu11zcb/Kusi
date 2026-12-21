import { PARTES } from './datos/partes.js'
import { ESCONDITES } from './datos/plaza.js'
import { FRASES } from './logica/fases.js'
import { pistaDeLana } from './logica/lana.js'
import { frasesDeRepaso } from './logica/repaso.js'

export function frasesDeKusi() {
  // El grabador añade las consignas y el cierre del guion.
  const descubrir = Object.values(FRASES.descubrir)
  return [
    ...Object.values(FRASES.tutorial),
    ...Object.values(FRASES.encontrar),
    ...Object.values(FRASES.dondeVa),
    ...Object.values(FRASES.darRegalo),
    ...descubrir,
    ...frasesDeRepaso().filter((frase) => !descubrir.includes(frase)),
    ...PARTES.map(({ prenda }) => FRASES.otraParte(prenda)),
    FRASES.finalNivel,
    FRASES.final,
    FRASES.viento,
    ...PARTES.map(({ prenda }) => FRASES.prendaAlViento(prenda)),
    FRASES.inti.rafaga,
    FRASES.presentaLana,
    ...[...ESCONDITES, {}].map(pistaDeLana),
    'Toca la parte de Inti donde va.',
    'Busca la prenda y llévala a Inti.',
  ]
}
