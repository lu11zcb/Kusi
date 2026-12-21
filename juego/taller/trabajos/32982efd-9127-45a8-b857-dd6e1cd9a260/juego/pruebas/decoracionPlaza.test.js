import test from 'node:test'
import assert from 'node:assert/strict'
import { zonasAProteger, zonaLibre } from '../logica/decoracionPlaza.js'
import { repartirDecorado } from '#kit/reproductor/logica/decorado.js'
import { MUNDO } from '../datos/plaza.js'

test('vasijas y costales caben lejos de los caminos y de los objetos de pie', () => {
  const evitar = zonasAProteger()
  for (let i = 0; i < 2; i++) {
    const puntos = repartirDecorado({ area: { x: 70, y: 130, ancho: MUNDO.ancho - 140, alto: MUNDO.alto - 200 }, cantidad: 2, evitar, separacion: 180, semilla: 35 + i, variantes: 1 })
    assert.equal(puntos.length, 2)
    assert.ok(puntos.every(zonaLibre))
    for (const p of puntos) evitar.push({ x: p.x - 100, y: p.y - 110, ancho: 200, alto: 180 })
  }
})
