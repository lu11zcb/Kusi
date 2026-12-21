import test from 'node:test'
import assert from 'node:assert/strict'
import { crearRepaso, preguntaActual, contestarRepaso, frasesDeRepaso } from '../logica/repaso.js'
import { frasesDeKusi } from '../frases.js'

const enOrden = (azar = 0.99) => {
  const valores = [azar, 0.99, 0.99]
  return crearRepaso(() => valores.shift())
}

test('el repaso elige cabeza o tronco y baraja las tres preguntas', () => {
  assert.deepEqual(enOrden(0).grupos, ['cabeza', 'coger', 'caminar'])
  assert.deepEqual(enOrden().grupos, ['tronco', 'coger', 'caminar'])
  assert.deepEqual(crearRepaso(() => 0).grupos, ['coger', 'caminar', 'cabeza'])
  for (const [grupo, zonas] of [
    ['cabeza', ['cabeza']],
    ['tronco', ['tronco']],
    ['coger', ['brazo_izquierdo', 'brazo_derecho', 'mano_izquierda', 'mano_derecha']],
    ['caminar', ['pierna_izquierda', 'pierna_derecha', 'pie_izquierdo', 'pie_derecho']],
  ]) {
    const estado = { grupos: [grupo], indice: 0, intentos: 0 }
    assert.deepEqual(preguntaActual(estado).zonas, zonas)
    for (const zona of zonas) {
      const resultado = contestarRepaso(estado, zona)
      assert.equal(resultado.correcto, true)
      assert.equal(resultado.aviso.correcto, true)
      assert.equal(preguntaActual(resultado.estado), null)
    }
  }
})

test('se avisa solo del primer toque y se revela la respuesta tras dos fallos', () => {
  const estado = enOrden(0)
  assert.equal(contestarRepaso(estado, 'sombrero'), null)
  const primero = contestarRepaso(estado, 'mano_derecha')
  assert.deepEqual(primero.aviso, {
    nivel: 3, reto: 'Repaso · Toca la parte que protege el cerebro.',
    respuesta: 'manos', correcto: false,
  })
  assert.equal(primero.frase, 'Esa es la mano. Prueba otra.')
  assert.equal(primero.avanza, false)
  const reintento = contestarRepaso(primero.estado, 'cabeza')
  assert.equal(reintento.aviso, null)
  assert.equal(reintento.frase, '¡Sí! La cabeza protege el cerebro.')
  const segundo = contestarRepaso(primero.estado, 'tronco')
  assert.equal(segundo.aviso, null)
  assert.equal(segundo.revelada, 'cabeza')
  assert.equal(segundo.frase, 'Es esta: la cabeza.')
  const coger = contestarRepaso(segundo.estado, 'mano_izquierda')
  assert.equal(coger.frase, '¡Sí! Las manos sirven para coger.')
  assert.equal(coger.aviso.correcto, true)
  const caminar = contestarRepaso(coger.estado, 'pie_derecho')
  assert.equal(caminar.aviso.respuesta, 'pies')
  assert.equal(preguntaActual(caminar.estado), null)
  assert.equal(contestarRepaso(caminar.estado, 'pie_derecho'), null)
})

test('todas las intervenciones del repaso están en el catálogo de Kusi', () => {
  const catalogo = frasesDeKusi()
  for (const frase of frasesDeRepaso()) {
    assert.ok(frase.length <= 60, frase)
    assert.ok(catalogo.includes(frase), frase)
  }
})
