import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AGUA_LOBITO, avanzarLobito, crearLobito, prepararSaltoLobito } from '../logica/lobito.js'
import { avanzarVentisca, avisarVentisca, crearVentisca, desvio, empuje, intensidadVentisca } from '../logica/ventisca.js'

function prepararSalto(vocal = 'o') {
  const lobito = crearLobito(48)
  const { x } = avanzarLobito(lobito, lobito.duracion)
  const letra = { id: 9, vocal, x, y: 405, vx: 0, vy: 100, gravedad: 0, yMar: 650, estado: 'volando' }
  return { lobito, letra }
}

test('Lobito está ausente en el nivel 1 y nada en su franja del mar', () => {
  assert.equal(crearLobito(1, 1), null)
  assert.equal(avanzarLobito(null, 30), null)
  const lobito = crearLobito(48, 2)
  assert.ok(lobito.duracion >= 8 && lobito.duracion <= 12)
  assert.equal(avanzarLobito(lobito, 1).x, 450)
  const giro = avanzarLobito(lobito, 7)
  assert.ok(giro.x >= 380 && giro.x <= 820)
  assert.equal(giro.direccion, -1)
})

test('Lobito solo avisa por una letra que baja y salta después de 0,6 segundos', () => {
  const { lobito, letra } = prepararSalto()
  for (const candidata of [{ ...letra, vy: -100 }, { ...letra, x: 200 }, { ...letra, estado: 'al_mar' }]) {
    assert.equal(avanzarLobito(lobito, lobito.duracion, { letras: [candidata] }).fase, 'nadando')
  }
  const ambiente = { letras: [letra] }
  const aviso = avanzarLobito(lobito, lobito.duracion, ambiente)
  assert.equal(aviso.fase, 'avisando')
  assert.equal(aviso.objetivo.id, letra.id)
  const burbujas = avanzarLobito(aviso, 0.59, ambiente)
  assert.equal(burbujas.fase, 'avisando')
  const salto = avanzarLobito(burbujas, 0.01, ambiente)
  assert.equal(salto.fase, 'saltando')
  assert.equal(avanzarLobito(salto, 0.35, { letras: [] }).y, 470)
  assert.equal(avanzarLobito(salto, 0.7, { letras: [] }).fase, 'nadando')
  for (const fase of [aviso, salto]) {
    const cerca = { x: fase.x, y: fase.y - 100 }
    const zambullida = avanzarLobito(fase, 0.01, { ...ambiente, bolas: [{ x: 0, y: 0 }, cerca] })
    assert.equal(zambullida.fase, 'zambullendose')
    assert.equal(zambullida.mordida, null)
    assert.equal(zambullida.objetivo, null)
  }
})

test('el salto preparado espera la próxima letra que pueda alcanzar', () => {
  const nadando = crearLobito(1, 3)
  for (const preparado of [prepararSaltoLobito(nadando), avanzarLobito(nadando, nadando.duracion)]) {
    const esperando = avanzarLobito(preparado, 0.3)
    assert.equal(esperando.fase, 'nadando')
    assert.notEqual(esperando.x, preparado.x)
    const letra = { id: 1, x: esperando.x, y: 405, vy: 100, estado: 'volando' }
    const aviso = avanzarLobito(esperando, 0.25, { letras: [letra] })
    assert.equal(aviso.fase, 'avisando')
    assert.equal(aviso.x, esperando.x)
    const bola = { anterior: { x: aviso.x - 160, y: aviso.y }, x: aviso.x + 160, y: aviso.y }
    assert.equal(avanzarLobito(aviso, 0.01, { bolas: [bola] }).fase, 'zambullendose')
  }
})

test('Lobito estornuda durante un segundo si mordió la letra pedida', () => {
  for (const vocal of ['o', 'i']) {
    const { lobito, letra } = prepararSalto(vocal)
    const aviso = avanzarLobito(lobito, lobito.duracion, { letras: [letra] })
    const salto = avanzarLobito(aviso, 0.6, { letras: [letra] })
    const mordida = avanzarLobito(salto, 0.35, { letras: [{ ...letra, y: 490 }], pedido: { tipo: 'sonido', vocal: 'o' } })
    assert.equal(mordida.mordida, letra.id)
    const zambullida = avanzarLobito(mordida, 0.15)
    assert.equal(zambullida.mordida, null)
    assert.equal(zambullida.fase, 'zambullendose')
    const asomando = avanzarLobito(zambullida, 0.35)
    assert.equal(asomando.fase, 'asomando')
    assert.ok(asomando.y > AGUA_LOBITO)
    const despues = avanzarLobito(asomando, 0.3)
    assert.equal(despues.y, AGUA_LOBITO)
    if (vocal === 'o') {
      assert.equal(despues.fase, 'estornudando')
      const estornudo = avanzarLobito(despues, 0.99)
      assert.equal(estornudo.fase, 'estornudando')
      assert.equal(estornudo.relanzar, null)
      assert.equal(avanzarLobito(estornudo, 0.01).relanzar, letra.id)
    } else {
      assert.equal(despues.fase, 'nadando')
      assert.equal(avanzarLobito(despues, 1).relanzar, null)
    }
  }
})

test('la ventisca se reserva al nivel 3 y avisa 1,5 segundos', () => {
  for (const nivel of [1, 2]) {
    const calma = crearVentisca(nivel, 4)
    assert.equal(avanzarVentisca(calma, 120).fase, 'calma')
    assert.equal(empuje(calma), 0)
    assert.equal(desvio(calma), 0)
  }
  const calma = crearVentisca(3, 4)
  assert.ok(calma.duracion >= 9 && calma.duracion <= 13)
  const aviso = avanzarVentisca(calma, calma.duracion)
  assert.equal(aviso.fase, 'aviso')
  assert.equal(empuje(aviso), 0)
  assert.equal(avanzarVentisca(aviso, 1.49).fase, 'aviso')
  assert.equal(avanzarVentisca(aviso, 1.5).fase, 'sopla')
})

test('la ventisca gana fuerza, baja de a poco y acaba a los tres segundos', () => {
  const calma = crearVentisca(3, 4)
  const viento = avanzarVentisca(calma, calma.duracion + 1.5)
  const al = (segundos) => avanzarVentisca(viento, segundos)
  assert.equal(empuje(viento), 0)
  assert.ok(Math.abs(empuje(al(0.15))) < Math.abs(empuje(al(0.5))))
  assert.equal(Math.abs(empuje(al(1.5))), 90)
  assert.equal(Math.abs(desvio(al(1.5))), 120)
  assert.ok(Math.abs(desvio(al(2.9))) < Math.abs(desvio(al(2.5))))
  assert.equal(al(2.99).fase, 'sopla')
  assert.equal(al(3).fase, 'calma')
  assert.equal(empuje(al(3)), 0)
})

test('el atajo empieza el aviso y el efecto visual enlaza las fases', () => {
  const nivelDos = crearVentisca(2)
  assert.equal(avisarVentisca(nivelDos), nivelDos)
  const aviso = avisarVentisca(crearVentisca(3))
  assert.equal(aviso.fase, 'aviso')
  assert.equal(avisarVentisca(aviso), aviso)
  assert.equal(intensidadVentisca(aviso), 0)
  assert.ok(intensidadVentisca(avanzarVentisca(aviso, 1)) > 0)
  const antes = intensidadVentisca(avanzarVentisca(aviso, 1.499))
  const despues = intensidadVentisca(avanzarVentisca(aviso, 1.5))
  assert.ok(Math.abs(antes - despues) < 0.001)
  assert.ok(intensidadVentisca(avanzarVentisca(aviso, 4.499)) < 0.001)
  assert.equal(intensidadVentisca(avanzarVentisca(aviso, 4.5)), 0)
})
