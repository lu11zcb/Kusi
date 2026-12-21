import test from 'node:test'
import assert from 'node:assert/strict'
import { DURACION_SALTO, posturaDelSalto } from '../logica/salto.js'

test('el salto se agacha, se estira en el aire y se recupera con los pies en el suelo', () => {
  assert.deepEqual(posturaDelSalto(120, 30), { x: 1.06, y: 0.9, altura: 0 })
  assert.deepEqual(posturaDelSalto(300, 30), { x: 0.95, y: 1.08, altura: 30 })
  assert.deepEqual(posturaDelSalto(550, 30), { x: 1.04, y: 0.94, altura: 0 })
  assert.deepEqual(posturaDelSalto(DURACION_SALTO, 30), { x: 1, y: 1, altura: 0 })
})
