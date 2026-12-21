import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { frasesDeKusi } from '../frases.js'
import { PARTES } from '../datos/partes.js'
import { ESCONDITES } from '../datos/plaza.js'
import { FRASES } from '../logica/fases.js'
import { quitarPrenda } from '../logica/lana.js'
import { partirHistoria } from '#kit/reproductor/logica/historia.js'

const guion = JSON.parse(readFileSync(new URL('../guion-ejemplo.json', import.meta.url), 'utf8'))

test('las frases del catálogo y el guion tienen hasta 60 caracteres y no se repiten', () => {
  assert.equal(typeof guion.historia, 'string')
  const historia = partirHistoria(guion.historia)
  assert.equal(historia.length, 3)
  const frases = [
    ...frasesDeKusi(), ...historia, guion.consigna,
    ...guion.retos.flatMap(({ consigna, ayudas }) => [consigna, ...ayudas]),
    guion.cierre.mensaje,
  ]
  for (const frase of frases) assert.ok(frase.length <= 60, frase)
  assert.equal(new Set(frases).size, frases.length)
  assert.deepEqual(guion.retos.map(({ consigna }) => consigna), FRASES.inicio)
  assert.equal(guion.cierre.mensaje, FRASES.cierre)
})

test('el catálogo conserva la reacción de Inti a la ráfaga', () => {
  const frases = frasesDeKusi()
  assert.ok(Array.isArray(frases))
  assert.ok(frases.every((frase) => typeof frase === 'string' && frase.length > 0))
  const { rafaga, ...otrasFrasesInti } = FRASES.inti
  assert.ok(frases.includes(rafaga))
  for (const frase of Object.values(otrasFrasesInti)) assert.ok(!frases.includes(frase), frase)
})

test('Kusi no se nombra en las frases del catálogo ni en el guion', () => {
  for (const frase of frasesDeKusi()) assert.doesNotMatch(frase, /Kusi/)
  assert.doesNotMatch(JSON.stringify(guion), /Kusi/)
})

test('el aviso de la ráfaga concuerda con cada prenda y está en el catálogo', () => {
  const catalogo = frasesDeKusi()
  for (const { prenda, nombrePrenda } of PARTES) {
    const frase = FRASES.prendaAlViento(prenda)
    assert.equal(frase, '¡Recoge ' + nombrePrenda + ' antes que Lana!')
    assert.ok(catalogo.includes(frase))
  }
})

test('Kusi tiene las seis frases de encontrar, dónde va y descubrir, y las frases fijas', () => {
  const frases = frasesDeKusi()
  for (const grupo of [FRASES.encontrar, FRASES.dondeVa, FRASES.descubrir]) {
    assert.equal(Object.keys(grupo).length, 6)
    for (const { prenda } of PARTES) assert.ok(frases.includes(grupo[prenda]), prenda)
  }
  for (const frase of [
    '¡Inti está más abrigado!',
    FRASES.final,
    '¡Viene el viento!',
    'Esa es Lana. ¡Le gusta esconder la ropa!',
    'Toca la parte de Inti donde va.',
    'Busca la prenda y llévala a Inti.',
  ]) assert.ok(frases.includes(frase), frase)
  assert.ok(!frases.includes('¡Lana se cansó y se echó a dormir!'))
})

test('cada prenda tiene una frase que dice dónde va al equivocarse', () => {
  const frases = frasesDeKusi()
  for (const { prenda } of PARTES) {
    const frase = FRASES.otraParte(prenda)
    assert.ok(frases.includes(frase), frase)
  }
})

test('la indicación de otra parte concuerda con la prenda', () => {
  assert.equal(FRASES.otraParte('manga'), 'Ahí no. Las mangas van en los brazos.')
  assert.equal(FRASES.otraParte('sombrero'), 'Ahí no. El sombrero va en la cabeza.')
})

test('las frases de Lana incluyen cada escondite y la pista de respaldo', () => {
  const frases = frasesDeKusi()
  const origen = { x: 0, y: 0 }
  for (const escondite of [...ESCONDITES, origen]) {
    const { pista } = quitarPrenda({}, 'sombrero', [escondite], origen, () => 0)
    assert.ok(frases.includes(pista), pista)
  }
})

test('Kusi solo pide entregar la manzana o la flauta', () => {
  assert.deepEqual(Object.values(FRASES.darRegalo), ['Dale la manzana a Inti.', 'Dale la flauta a Inti.'])
  const catalogo = frasesDeKusi()
  for (const frase of Object.values(FRASES.darRegalo)) assert.ok(catalogo.includes(frase), frase)
  assert.ok(!catalogo.some((frase) => frase.includes('Ahora busquemos su ropa.')))
})
