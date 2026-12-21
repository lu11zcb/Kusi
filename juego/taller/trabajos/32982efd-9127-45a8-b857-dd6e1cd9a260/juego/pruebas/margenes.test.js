import test from 'node:test'
import assert from 'node:assert/strict'
import { MARGENES, medidasVisibles } from '../datos/margenes.js'

test('el tamaño visible y la base se conservan al quitar el margen transparente', () => {
  for (const [id, margen] of Object.entries(MARGENES)) {
    const medidas = medidasVisibles(id, 150)
    assert.ok(Math.abs(medidas.altoImagen * (1 - margen.arriba - margen.abajo) - 150) < 0.000001)
    assert.equal(medidas.origen, 1 - margen.abajo)
    assert.ok(medidas.anchoVisible > 0)
  }
})
