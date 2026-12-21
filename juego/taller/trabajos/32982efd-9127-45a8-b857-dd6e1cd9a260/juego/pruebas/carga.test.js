import test from 'node:test'
import assert from 'node:assert/strict'
import { cambiarCarga, actualizarEspera, prepararSuelta } from '../logica/carga.js'

const plaza = {
  limites: { izquierda: 0, derecha: 400, arriba: 0, abajo: 300 },
  obstaculos: [], semiancho: 20, semialto: 15,
}

test('se puede cambiar cualquier prenda o cosa sin alterar los objetos', () => {
  const ids = ['sombrero', 'poncho', 'manga', 'guante', 'pantalon', 'bota', 'manzana', 'flauta']
  const pies = { x: 130, y: 220 }
  for (const id of ids) {
    for (const otro of ids) {
      const cargada = { id, origen: { x: 220, y: 70 } }, suelto = { id: otro, x: 100, y: 200 }
      const copia = { ...suelto }
      const cambio = cambiarCarga(cargada, suelto, 90000)
      assert.equal(cambio.deja, cargada)
      assert.equal(cambio.toma, suelto)
      assert.equal(cambio.recogerDesde, 91500)
      assert.deepEqual(prepararSuelta(pies, cambio.recogerDesde, plaza), { ...pies, recogerDesde: 91500, esperaAlejarse: true })
      assert.deepEqual(suelto, copia)
    }
  }
})

test('lo dejado espera 1,5 segundos antes de poder recogerse otra vez', () => {
  const suelto = { id: 'sombrero', recogerDesde: 91500 }
  assert.equal(cambiarCarga(null, suelto, 91499), null)
  assert.equal(cambiarCarga({ id: 'poncho' }, suelto, 91499), null)
  assert.equal(cambiarCarga(null, suelto, 91500).toma, suelto)
  assert.equal(cambiarCarga(suelto, suelto, 92000), null)
  assert.equal(cambiarCarga(null, null, 92000), null)
})

test('lo dejado no se recoge quieto aunque pase el tiempo; alejarse y volver lo permite', () => {
  const cambio = cambiarCarga({ id: 'poncho' }, { id: 'sombrero' }, 90000)
  let suelto = { ...cambio.deja, ...prepararSuelta({ x: 100, y: 200 }, cambio.recogerDesde, plaza) }
  for (const ahora of [90000, 91500, 100000, 1000000]) {
    suelto = actualizarEspera(suelto, { x: 100, y: 200 })
    assert.equal(cambiarCarga(cambio.toma, suelto, ahora), null)
    assert.equal(cambiarCarga(null, suelto, ahora), null)
  }
  suelto = actualizarEspera(suelto, { x: 160, y: 280 })
  assert.equal(suelto.esperaAlejarse, true) // Exactamente 100 px todavía no basta.
  const liberado = actualizarEspera(suelto, { x: 160, y: 281 })
  assert.equal(suelto.esperaAlejarse, true) // La lógica no modifica el dato recibido.
  assert.equal(liberado.esperaAlejarse, false)
  assert.equal(cambiarCarga(null, liberado, 90999), null)
  assert.equal(cambiarCarga(null, liberado, 91499), null)
  suelto = actualizarEspera(liberado, { x: 100, y: 200 })
  assert.equal(cambiarCarga(cambio.toma, suelto, 91500).toma, suelto)
})

test('al soltar en el borde, aterriza entera y espera a que el niño se aleje', () => {
  const pies = { x: 390, y: 298 }
  const suelto = prepararSuelta(pies, 90000, plaza)
  assert.deepEqual(suelto, { x: 380, y: 285, recogerDesde: 90000, esperaAlejarse: true })
  assert.equal(cambiarCarga(null, actualizarEspera(suelto, pies), 95000), null)
  assert.ok(cambiarCarga(null, actualizarEspera(suelto, { x: 250, y: 285 }), 95000))
})

test('elige el punto libre más cercano entre los bordes de dos obstáculos', () => {
  const obstaculos = [{ x: 90, y: 65, ancho: 35, alto: 70 }, { x: 60, y: 85, ancho: 20, alto: 45 }]
  const suelto = prepararSuelta({ x: 100, y: 100 }, 90000, { ...plaza, obstaculos })
  assert.deepEqual(suelto, { x: 70, y: 70, recogerDesde: 90000, esperaAlejarse: true })
})

test('si no hay sitio para soltar, la carga se conserva', () => {
  const obstaculos = [{ x: 0, y: 0, ancho: 400, alto: 300 }]
  assert.equal(prepararSuelta({ x: 100, y: 100 }, 90000, { ...plaza, obstaculos }), null)
})
