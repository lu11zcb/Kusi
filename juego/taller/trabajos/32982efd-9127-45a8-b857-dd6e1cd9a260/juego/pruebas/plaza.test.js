import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MUNDO, INTI, INICIO, BAUL, ESCONDITES, ADORNOS, COSAS_PLAZA } from '../datos/plaza.js'
import { PARTES } from '../datos/partes.js'

test('las posiciones caben en la plaza', () => {
  for (const p of [INTI, INICIO, BAUL, ...ESCONDITES, ...ADORNOS, ...COSAS_PLAZA]) {
    assert.ok(p.x >= 0 && p.x <= MUNDO.ancho && p.y >= 0 && p.y <= MUNDO.alto)
  }
})
test('los escondites están separados y corresponden a cada prenda y nivel', () => {
  const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  for (const [i, e] of ESCONDITES.entries()) {
    assert.ok(distancia(e, INTI) >= 200)
    for (const otro of ESCONDITES.slice(i + 1)) assert.ok(distancia(e, otro) >= 200)
    assert.ok(PARTES.some((p) => p.prenda === e.prenda && p.nivel === e.nivel))
  }
  for (const p of PARTES) assert.equal(ESCONDITES.filter((e) => e.prenda === p.prenda && e.nivel === p.nivel).length, 1)
  assert.ok(Math.min(...ESCONDITES.filter((e) => e.nivel === 3).map((e) => distancia(e, INTI))) > Math.max(...ESCONDITES.filter((e) => e.nivel === 1).map((e) => distancia(e, INTI))))
})
