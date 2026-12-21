import test from 'node:test'
import assert from 'node:assert/strict'
import { accesoProbador, areaDeToque } from '../logica/probador.js'

test('el probador exige carga y una nueva aproximación después de cerrar', () => {
  assert.equal(accesoProbador(129, true, false).abrir, true)
  assert.equal(accesoProbador(130, true, false).abrir, false)
  assert.equal(accesoProbador(90, false, false).abrir, false)
  assert.deepEqual(accesoProbador(100, true, true), { abrir: false, bloqueado: true })
  assert.equal(accesoProbador(180, true, true).bloqueado, true)
  const salida = accesoProbador(181, true, true)
  assert.equal(salida.bloqueado, false)
  assert.equal(accesoProbador(120, true, salida.bloqueado).abrir, true)
})
test('el área del dedo crece desde su centro sin cambiar el dibujo', () => {
  const zona = { x: 0.4, y: 0.8, ancho: 0.1, alto: 0.05 }
  const copia = { ...zona }
  const area = areaDeToque(zona, 600, 640, 700)
  assert.equal(area.ancho, 64)
  assert.equal(area.alto, 64)
  assert.equal(area.x, 610)
  assert.ok(Math.abs(area.y - 619) < 0.001)
  assert.deepEqual(zona, copia)
})
