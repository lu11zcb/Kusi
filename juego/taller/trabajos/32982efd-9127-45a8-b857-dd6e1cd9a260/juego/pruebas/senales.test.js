import test from 'node:test'
import assert from 'node:assert/strict'
import { ajustarCaida } from '../logica/senales.js'
import { FRASES, crearNivel, ponerPrenda } from '../logica/fases.js'

test('las caídas se apartan del retrato y de los indicadores con cámara desplazada', () => {
  const vista = { x: 640, y: 360, ancho: 1280 }
  assert.deepEqual(ajustarCaida(1840, 400, vista), { x: 1690, y: 550 })
  assert.deepEqual(ajustarCaida(700, 400, vista), { x: 850, y: 550 })
  assert.deepEqual(ajustarCaida(1480, 700, vista), { x: 1480, y: 700 })
})
test('los regalos no cambian el reto ni emiten un aviso de colocación', () => {
  for (const prenda of ['manzana', 'flauta']) {
    const estado = crearNivel(1)
    const resultado = ponerPrenda(estado, prenda, 'cabeza')
    assert.equal(resultado.aviso, null)
    assert.equal(resultado.estado, estado)
  }
  assert.equal(new Set([FRASES.inti.calientito, FRASES.inti.gracias, FRASES.inti.abrigado]).size, 3)
})

test('la flecha de lo que está fuera va al borde y no tapa la interfaz', async () => {
  const { lugarDeFlecha, MARGEN_FLECHA } = await import('../logica/senales.js')
  // A la derecha, a media altura: pegada al borde derecho.
  const derecha = lugarDeFlecha(2000, 0, 1280, 720)
  assert.equal(Math.round(derecha.x), 1280 - MARGEN_FLECHA)
  assert.equal(Math.round(derecha.y), 360)
  // Muy arriba a la izquierda: no queda sobre el globo de Kusi.
  const arriba = lugarDeFlecha(-300, -900, 1280, 720)
  assert.ok(arriba.y >= 175)
  // Arriba a la derecha: debajo de los indicadores.
  const esquina = lugarDeFlecha(900, -900, 1280, 720)
  assert.ok(esquina.y >= 290)
  // Abajo a la izquierda: a la derecha del joystick.
  const joystick = lugarDeFlecha(-900, 900, 1280, 720)
  assert.ok(joystick.x >= 250)
  // Siempre lejos del centro: nunca en el medio de la pantalla.
  for (const [dx, dy] of [[1, -3], [-2, -1], [0, 5], [-5, 0.5]]) {
    const p = lugarDeFlecha(dx * 500, dy * 500, 1280, 720)
    assert.ok(Math.hypot(p.x - 640, p.y - 360) > 180)
  }
})
