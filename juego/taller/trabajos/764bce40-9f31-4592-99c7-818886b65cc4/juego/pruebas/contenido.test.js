import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { partirHistoria } from '#kit/reproductor/logica/historia.js'
import { COSAS, VOCALES, vocal, vocalesDelTipo, vocalesHastaNivel } from '../datos/vocales.js'
import { validarVocales } from '../datos/validarVocales.js'
import { fraseAlEscuchar, frasesAyuda, frasePedido, FRASES_SECRETO, FRASES_TUTORIAL, frasesDeKusi, frasesDescubrir } from '../frases.js'

const guion = JSON.parse(readFileSync(new URL('../guion-ejemplo.json', import.meta.url), 'utf8'))

test('las cinco vocales, sus bocas y las cosas coinciden con el contenido', () => {
  assert.deepEqual(Object.keys(VOCALES), ['a', 'e', 'i', 'o', 'u'])
  assert.deepEqual(vocalesDelTipo('fuerte').map(({ letra }) => letra), ['A', 'E', 'O'])
  assert.deepEqual(vocalesDelTipo('debil').map(({ letra }) => letra), ['I', 'U'])
  assert.deepEqual(vocalesHastaNivel(1).map(({ id }) => id), ['a', 'e', 'i'])
  assert.equal(vocalesHastaNivel(2).length, 5)
  for (const letra of Object.values(VOCALES)) {
    assert.equal(vocal(letra.letra), letra)
    assert.equal(letra.dibujoBoca, 'boca-' + letra.id)
    assert.equal(letra.boca, letra.tipo === 'fuerte' ? 'bien abierta' : 'casi cerrada')
  }
  for (const [id, vocal] of Object.entries({ ancla: 'a', estrella: 'e', 'isla-hielo': 'i', ola: 'o', ballena: 'u' })) {
    assert.equal(COSAS[id].id, id)
    assert.equal(COSAS[id].vocal, vocal)
  }
  assert.equal(COSAS['isla-hielo'].nombre, 'isla')
  assert.equal(COSAS.ballena.tipo, 'sonido')
})

test('las frases grabables y las del guion son breves y amables', () => {
  const frases = frasesDeKusi()
  assert.ok(frases.includes('Esa es la I: iii. Busca la A: aaa.'))
  assert.ok(frases.includes('Esa es la E: eee. Escucha otra vez: ooola.'))
  const pistas = {
    ancla: 'Escucha: aaancla. Empieza con aaa.',
    estrella: 'Escucha: eeestrella. Empieza con eee.',
    'isla-hielo': 'Escucha: iiisla. Empieza con iii.',
    ola: 'Escucha: ooola. Empieza con ooo.',
    ballena: 'Escucha: uuu. ¿Qué letra suena así?',
  }
  for (const cosa of Object.values(COSAS)) {
    const pedido = { tipo: 'cosa', cosa: cosa.id, vocal: cosa.vocal }
    const textos = frasesAyuda(pedido, 1).map(({ texto }) => texto)
    assert.deepEqual(textos, [frasePedido(pedido).texto, pistas[cosa.id]])
    assert.ok(textos.every((texto) => frases.includes(texto)))
  }
  const frasesDeCierre = guion.cierre.mensaje.split(/(?<=[.!?])\s+/)
  const textos = [guion.consigna, ...frasesDeCierre,
    ...guion.retos.flatMap(({ consigna, ayudas }) => [consigna, ...ayudas]), ...frases]
  for (const texto of textos) {
    assert.ok(texto.length > 0 && texto.length <= 60, texto)
    assert.doesNotMatch(texto, /\b(?:Kusi|mal|error|incorrecto|perdiste|cu[y])\b/iu)
  }
})

test('el tutorial indica dónde tocar y sus tres frases son grabables', () => {
  const textos = [
    'Toca el bloque de hielo para lanzarle una bola de nieve.',
    'Toca el hielo, donde está la mano.',
    '¡Así se juega! Ahora escucha al director.',
  ]
  assert.deepEqual(Object.values(FRASES_TUTORIAL).map(({ texto }) => texto), textos)
  assert.deepEqual(frasesDeKusi().filter((texto) => textos.includes(texto)), textos)
})

test('cada vocal se presenta, explica su boca e invita a decirla', () => {
  const bocas = {
    a: 'tu boca se abre grande',
    e: 'tu boca se abre',
    i: 'tu boca casi se cierra, como una sonrisa',
    o: 'tu boca se abre redonda',
    u: 'tu boca casi se cierra, como un piquito',
  }
  const grabables = frasesDeKusi()
  for (const { id, letra, sonido } of Object.values(VOCALES)) {
    const textos = frasesDescubrir(id).map(({ texto }) => texto)
    assert.deepEqual(textos, [
      'Esta es la ' + letra + '. Suena ' + sonido + '.',
      'Al decir ' + sonido + ', ' + bocas[id] + '.',
      'Dilo conmigo: ¡' + sonido + '!',
    ])
    assert.ok(textos.every((texto) => grabables.includes(texto)))
  }
})

test('el secreto tiene siete frases grabables en orden', () => {
  const textos = [
    'Ahora te cuento un secreto de las vocales.',
    'A, E, O se llaman abiertas o fuertes.',
    'Porque al decirlas, la boca se abre mucho.',
    'Dilo conmigo: aaa, eee, ooo. ¿Sientes tu boca abierta?',
    'I, U se llaman cerradas o débiles.',
    'Porque al decirlas, la boca casi se cierra.',
    'Dilo conmigo: iii, uuu. ¿Sientes tu boca casi cerrada?',
  ]
  assert.deepEqual(FRASES_SECRETO.map(({ texto }) => texto), textos)
  assert.deepEqual(frasesDeKusi().filter((texto) => textos.includes(texto)), textos)
})

test('al descubrir, Kusi confirma cada vocal pedida y reconoce cualquier otra voz con amabilidad', () => {
  const grabables = frasesDeKusi()
  for (const { id, sonido } of Object.values(VOCALES)) {
    const frase = fraseAlEscuchar({ vocal: id }, { oyo: true, vocal: id, seguro: true })
    assert.deepEqual(frase, { texto: '¡Te oí! Eso es ' + sonido + '.', tipo: 'respuesta' })
    assert.ok(grabables.includes(frase.texto))
  }
  for (const resultado of [
    { oyo: true, vocal: 'i', seguro: true },
    { oyo: true, vocal: 'a', seguro: false },
    { oyo: true, vocal: null, seguro: false },
  ]) {
    assert.equal(fraseAlEscuchar({ vocal: 'a' }, resultado).texto, '¡Muy bien, te escuché!')
  }
  assert.ok(grabables.includes('¡Muy bien, te escuché!'))
  assert.equal(fraseAlEscuchar({ vocal: 'a' }, { oyo: false, vocal: null, seguro: false }), null)
  assert.equal(fraseAlEscuchar({ vocal: 'a' }, null), null)
})

test('en el secreto, Kusi confirma cualquiera de las vocales del grupo pedido', () => {
  const grabables = frasesDeKusi()
  const frases = {
    fuerte: '¡Te oí! Tu boca se abrió mucho.',
    debil: '¡Te oí! Tu boca casi se cerró.',
  }
  for (const [grupo, texto] of Object.entries(frases)) {
    assert.ok(grabables.includes(texto))
    for (const { id, tipo } of Object.values(VOCALES)) {
      assert.equal(fraseAlEscuchar({ grupo }, { oyo: true, vocal: id, seguro: true }).texto,
        tipo === grupo ? texto : '¡Muy bien, te escuché!')
    }
    assert.equal(fraseAlEscuchar({ grupo }, { oyo: true, vocal: null, seguro: false }).texto, '¡Muy bien, te escuché!')
    assert.equal(fraseAlEscuchar({ grupo }, { oyo: false, vocal: null, seguro: false }), null)
  }
})

test('el guion pasa el validador y la historia completa queda en tres páginas', () => {
  assert.deepEqual(validarVocales(guion), { valido: true, errores: [] })
  const paginas = [
    'Kusi y tú viajan en barco a la Antártida, el lugar más frío del mundo, donde esta noche cantan los pingüinos.',
    'Pero hace tanto frío que su canto se congela: cada vocal sale volando hecha una letra de hielo.',
    'Rompe el hielo de la vocal que canta el director y su sonido volverá al coro para el concierto.',
  ]
  assert.equal(guion.historia, paginas.join(' '))
  assert.deepEqual(partirHistoria(guion.historia), paginas)
})

test('el validador rechaza una lista de historia, cuatro retos y una ayuda de 91 caracteres', () => {
  const casos = [
    [{ ...guion, historia: ['En barco.'] }, /historia/],
    [{ ...guion, retos: [...guion.retos, guion.retos[0]] }, /tres retos/],
    [{ ...guion, retos: [{ ...guion.retos[0], ayudas: ['a'.repeat(91), 'Mira.'] }, ...guion.retos.slice(1)] }, /90 caracteres/],
    [{ ...guion, consigna: 'Kusi te pide la A.', cierre: { mensaje: 'Lo hiciste mal.' } }, /primera persona/],
  ]
  for (const [paquete, esperado] of casos) {
    const resultado = validarVocales(paquete)
    assert.equal(resultado.valido, false)
    assert.match(resultado.errores.join(' '), esperado)
  }
})
