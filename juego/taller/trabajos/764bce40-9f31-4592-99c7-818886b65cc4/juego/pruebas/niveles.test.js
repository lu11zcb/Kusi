import assert from 'node:assert/strict'
import { test } from 'node:test'
import { frasesDeKusi } from '../frases.js'
import { crearBrilloDeAyuda } from '../logica/brilloAyuda.js'
import { crearNivel, evaluarCorte, marcador, NIVELES, registrarCorte, siguienteTanda, terminarSecreto } from '../logica/niveles.js'
import { crearRepaso, responder, siguienteTanda as siguienteRepaso } from '../logica/repaso.js'

const descubrimientos = {
  1: [['a'], ['e'], ['i']],
  2: [['o'], ['u']],
  3: [],
}
const tipos = {
  1: ['sonido', 'sonido', 'sonido', 'sonido', 'sonido', 'sonido'],
  2: ['sonido', 'sonido', 'sonido', 'cosa', 'cosa', 'cosa'],
  3: ['fuerte', 'debil', 'fuerte', 'debil', 'boca_abierta', 'boca_cerrada'],
}

for (const n of [1, 2, 3]) {
  test('nivel ' + n + ': descubre sin avisos y completa seis pedidos con distractores', () => {
    let estado = crearNivel(n, 14)
    for (const esperadas of descubrimientos[n]) {
      assert.equal(estado.fase, 'descubrir')
      assert.deepEqual(siguienteTanda(estado).letras, esperadas)
      const corte = registrarCorte(estado, esperadas.at(-1))
      assert.equal(corte.correcto, true)
      assert.equal(corte.aviso, null)
      assert.equal(corte.notaGanada, false)
      assert.equal(corte.estado.notas, 0)
      estado = corte.estado
    }

    if (n === 3) {
      assert.equal(estado.fase, 'secreto')
      assert.equal(estado.pedido, null)
      assert.deepEqual(siguienteTanda(estado), { letras: [], pedido: null })
      assert.equal(registrarCorte(estado, 'a').estado, estado)
      estado = terminarSecreto(estado)
      assert.equal(estado.notas, 0)
    }

    const pedidos = []
    for (let i = 0; i < 6; i++) {
      assert.equal(estado.fase, 'practicar')
      const tanda = siguienteTanda(estado, () => 0.1)
      assert.equal(tanda.pedido.tipo, tipos[n][i])
      assert.ok(NIVELES[n].letrasPorTanda.includes(tanda.letras.length))
      assert.ok(tanda.letras.length >= 3)
      assert.equal(new Set(tanda.letras).size, tanda.letras.length)
      const correcta = tanda.letras.find((id) => evaluarCorte(tanda.pedido, id).correcto)
      const distinta = tanda.letras.find((id) => !evaluarCorte(tanda.pedido, id).correcto)
      assert.ok(correcta && distinta)
      assert.deepEqual(siguienteTanda(estado, () => 0.9).pedido, tanda.pedido)
      const intento = registrarCorte(estado, distinta)
      assert.equal(intento.estado, estado)
      assert.equal(intento.notaGanada, false)
      assert.equal(intento.aviso.correcto, false)
      assert.equal(intento.frase.tipo, 'respuesta')
      const corte = registrarCorte(estado, correcta)
      assert.equal(corte.notaGanada, true)
      assert.equal(corte.nivelTerminado, i === 5)
      assert.deepEqual(corte.aviso, { tipo: 'accion', nivel: n, reto: corte.aviso.reto,
        respuesta: correcta.toUpperCase(), correcto: true })
      assert.ok(corte.aviso.reto.startsWith('Nivel ' + n + ' · '))
      assert.equal(estado.notas, i)
      assert.equal(marcador(corte.estado), i + 1 + ' / 6')
      pedidos.push(tanda.pedido)
      estado = corte.estado
    }
    if (n === 2) assert.equal(pedidos.at(-1).cosa, 'ballena')
    assert.equal(estado.fase, 'terminado')
    assert.deepEqual(siguienteTanda(estado), { letras: [], pedido: null })
  })
}

test('los pedidos de clase y boca aceptan todas las vocales del grupo', () => {
  for (const id of ['a', 'e', 'i', 'o', 'u']) {
    const fuerte = ['a', 'e', 'o'].includes(id)
    assert.equal(evaluarCorte({ tipo: 'fuerte' }, id).correcto, fuerte)
    assert.equal(evaluarCorte({ tipo: 'boca_abierta' }, id).correcto, fuerte)
    assert.equal(evaluarCorte({ tipo: 'debil' }, id).correcto, !fuerte)
    assert.equal(evaluarCorte({ tipo: 'boca_cerrada' }, id).correcto, !fuerte)
  }
})

test('la pista por boca nombra la vocal que se cortó y se puede grabar', () => {
  const estado = terminarSecreto(crearNivel(3))
  const esperadas = {
    i: 'La I es débil: la boca casi se cierra. Busca una fuerte.',
    u: 'La U es débil: la boca casi se cierra. Busca una fuerte.',
    a: 'La A es fuerte: la boca se abre mucho. Busca una débil.',
    e: 'La E es fuerte: la boca se abre mucho. Busca una débil.',
    o: 'La O es fuerte: la boca se abre mucho. Busca una débil.',
  }
  const grabables = frasesDeKusi()
  for (const tipo of ['fuerte', 'debil', 'boca_abierta', 'boca_cerrada']) {
    const pedido = { tipo }
    for (const [id, texto] of Object.entries(esperadas)) {
      if (evaluarCorte(pedido, id).correcto) continue
      assert.deepEqual(registrarCorte({ ...estado, pedido }, id).frase, { texto, tipo: 'respuesta' })
      assert.ok(grabables.includes(texto))
    }
  }
})

test('el brillo espera una correcta y dura cuatro segundos en el mismo pedido', () => {
  const brillo = crearBrilloDeAyuda()
  const pedido = { tipo: 'fuerte' }
  assert.equal(brillo.ilumina(pedido, 'a', 100), false)
  brillo.activar(pedido)
  assert.equal(brillo.ilumina(pedido, 'i', 100), false)
  assert.equal(brillo.ilumina(pedido, 'u', 5000), false)
  assert.equal(brillo.ilumina(pedido, 'e', 6000), true)
  assert.equal(brillo.ilumina(pedido, 'a', 6010), true)
  assert.equal(brillo.ilumina(pedido, 'o', 9999), true)
  assert.equal(brillo.ilumina(pedido, 'i', 9999), false)
  assert.equal(brillo.ilumina({ tipo: 'fuerte' }, 'o', 9999), false)
  assert.equal(brillo.ilumina(pedido, 'o', 10000), false)
})

test('el repaso repone la tanda sin corte y registra solo el primero de cada una', () => {
  let estado = crearRepaso()
  assert.deepEqual(estado.letras, ['a', 'e', 'u'])
  assert.equal(siguienteRepaso(estado), estado)
  const primera = responder(estado, 'a')
  assert.deepEqual(primera.aviso, { tipo: 'accion', nivel: 3, reto: 'Repaso · Toca la E.', respuesta: 'A', correcto: false })
  assert.equal(primera.frase.texto, 'Era la E: eee.')
  assert.equal(responder(primera.estado, 'e').aviso, null)

  estado = siguienteRepaso(primera.estado)
  assert.deepEqual(estado.letras, ['a', 'o', 'i'])
  const segunda = responder(estado, 'i')
  assert.equal(segunda.aviso.reto, 'Repaso · Toca una vocal débil.')
  assert.equal(segunda.aviso.correcto, true)
  assert.equal(segunda.terminado, false)

  estado = siguienteRepaso(segunda.estado)
  assert.deepEqual(estado.letras, ['o', 'i', 'e'])
  const tercera = responder(estado, 'e')
  assert.equal(tercera.aviso.reto, 'Repaso · Escucha: ooola. Toca su vocal.')
  assert.equal(tercera.frase.texto, 'Era la O: ooola.')
  assert.equal(tercera.terminado, true)
  assert.equal(responder(tercera.estado, 'o').aviso, null)
})
