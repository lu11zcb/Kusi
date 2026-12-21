import test from 'node:test'
import assert from 'node:assert/strict'
import { ESCALA, MELODIA } from '../logica/melodia.js'

test('La flauta usa la pentatónica y cada compás suma dos tiempos de huayno', () => {
  assert.equal(ESCALA.length, 5)
  for (const compas of MELODIA) {
    assert.equal(compas.reduce((suma, nota) => suma + nota.tiempos, 0), 2)
    assert.deepEqual(compas.map((nota) => nota.tiempos), [0.75, 0.25, 0.75, 0.25])
    for (const nota of compas) assert.ok(ESCALA.includes(nota.frecuencia))
  }
})
