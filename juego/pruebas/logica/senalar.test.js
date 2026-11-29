import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ANGULO_DEL_DEDO, MARGEN, posicionDeSenal } from '../../kit/reproductor/logica/senalar.js'

const vista = { ancho: 1280, alto: 720 }
const direccionDelDedo = (giro) => giro + ANGULO_DEL_DEDO

test('si la cosa se ve, el dedo queda debajo y apunta hacia arriba, sin taparla', () => {
  const lugar = posicionDeSenal({ punto: { x: 600, y: 300 }, vista, alto: 100 })
  assert.equal(lugar.dentro, true)
  assert.equal(lugar.x, 600)
  assert.ok(lugar.y > 300 + 50)
  assert.equal(direccionDelDedo(lugar.giro), -90)
})

test('si la cosa está fuera de la pantalla, la mano espera en el borde y apunta hacia allá', () => {
  const derecha = posicionDeSenal({ punto: { x: 2000, y: 360 }, vista })
  assert.equal(derecha.dentro, false)
  assert.equal(derecha.x, vista.ancho - MARGEN)
  assert.equal(direccionDelDedo(derecha.giro), 0)
  const arribaIzquierda = posicionDeSenal({ punto: { x: -500, y: -500 }, vista })
  assert.deepEqual([arribaIzquierda.x, arribaIzquierda.y], [MARGEN, MARGEN])
  assert.equal(direccionDelDedo(arribaIzquierda.giro), -135)
})
