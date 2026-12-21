import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crearConcierto } from '../escenas/concierto.js'
import { crearRepasoEnEscena } from '../escenas/repaso.js'
import { FRASES, frasesDeCierre, frasesDeKusi } from '../frases.js'
import { DURACION_ACORDE, DURACION_NOTA, notasDelConcierto } from '../logica/concierto.js'

test('el repaso resuelve solo el primer golpe y repone una tanda sin golpe', () => {
  const voces = []
  const cortes = []
  const avisos = []
  const letras = new Map()
  let conciertos = 0
  const repaso = crearRepasoEnEscena({
    time: { now: 0 }, estado: { fase: 'repaso', nivel: 3 }, letras,
    ritmo: { libre: () => true },
    decir(frase) { if (frase) voces.push(frase.texto) },
    cantarPedido(pedido, frase) {
      assert.deepEqual(pedido, { tipo: 'sonido', vocal: 'e' })
      this.decir(frase)
    },
    lanzar({ vocal }) {
      letras.set(vocal, { letra: { vocal } })
    },
    avisar(tipo, datos) { avisos.push({ tipo, ...datos }) },
    romperLetra(id) { cortes.push(id); letras.delete(id) },
    vaciarTanda(hundirSobrantes) {
      assert.equal(hundirSobrantes, true)
      letras.clear()
    },
    iniciarConcierto() { conciertos += 1 },
  })
  const actualizar = (tiempo) => repaso.actualizar(tiempo, tiempo)
  actualizar(0)
  actualizar(1)
  actualizar(500)
  assert.deepEqual([...letras.keys()], ['a'])
  actualizar(501)
  actualizar(1001)
  assert.deepEqual([...letras.keys()], ['a', 'e', 'u'])
  letras.clear()
  actualizar(1100)
  actualizar(1700)
  actualizar(2200)
  actualizar(2700)
  assert.deepEqual([...letras.keys()], ['a', 'e', 'u'])
  assert.equal(voces.filter((frase) => frase === 'Toca la E.').length, 1)
  assert.equal(repaso.cortar('a'), false)
  assert.equal(repaso.cortar('e'), false)
  assert.equal(letras.size, 0)
  assert.equal(voces.at(-1), 'Era la E: eee.')
  assert.equal(avisos.length, 1)
  actualizar(2800)
  actualizar(3400)
  actualizar(3401)
  actualizar(3901)
  actualizar(4401)
  assert.equal(repaso.cortar('i'), true)
  actualizar(4500)
  actualizar(5100)
  actualizar(5101)
  assert.equal(repaso.cortar('o'), true)
  actualizar(5601)
  assert.equal(letras.size, 0)
  actualizar(6201)
  assert.equal(conciertos, 1)
  assert.deepEqual(cortes, ['i', 'o'])
  assert.deepEqual(avisos.map(({ tipo, respuesta, correcto }) => [tipo, respuesta, correcto]),
    [['accion', 'A', false], ['accion', 'I', true], ['accion', 'O', true]])
})

test('el concierto espera a Kusi, canta cinco notas y un acorde, y después se despide', () => {
  const partitura = notasDelConcierto()
  assert.deepEqual(partitura.map(({ vocal, cuadro }) => [vocal, cuadro]),
    [['a', 1], ['e', 1], ['i', 2], ['o', 1], ['u', 2]])
  const melodias = []
  const acorde = []
  const bocas = []
  const voces = []
  const mensaje = '¡El coro cantó todas sus vocales! Gracias por viajar conmigo.'
  let finales = 0
  let libre = false
  const escena = {
    vida: false, tiempoMundo: 0, apoyo: { y: 630 }, vuelo: { fase: 'parado' },
    posicionApoyo: () => ({ x: 230, y: 579 }),
    actor: { setPosition() { return this }, setAngle() {} },
    personaje: { mostrarEstado(estado) { assert.equal(estado, 'feliz') } },
    coro: [0, 1, 2].map((i) => ({ cuadro(cuadro) { if (cuadro) bocas.push([i, cuadro]) } })),
    director: { pedir(duracion) { assert.equal(duracion, 3900) }, celebrar() {} },
    lejos: { ballenaSalta() {} },
    publico: { desfilar() {}, cantar() {}, acertar() {} },
    canto: {
      coro(notas, { tempo }) { melodias.push({ notas, tempo }) },
      cantar(vocal, opciones) { acorde.push({ vocal, ...opciones }) },
    },
    decir(frase) { voces.push(frase.texto) },
    datos: { paquete: { cierre: { mensaje } } },
    ritmo: {
      libre: () => libre,
      reservarCanto() { libre = false },
      liberarCanto() {},
    },
  }
  const concierto = crearConcierto(escena, () => { finales += 1 })
  concierto.actualizar(0, 0.016)
  assert.deepEqual(melodias, [])
  libre = true
  for (const [indice, nota] of partitura.entries()) {
    concierto.actualizar(indice * DURACION_NOTA, 0.016)
    assert.equal(concierto.estado().vocal, nota.vocal)
    concierto.actualizar((indice + 1) * DURACION_NOTA - 1, 0.016)
    assert.equal(concierto.estado().vocal, nota.vocal)
  }
  assert.deepEqual(melodias, [{ notas: partitura, tempo: 100 }])
  assert.deepEqual(bocas, partitura.map(({ cantor, cuadro }) => [cantor, cuadro]))
  assert.deepEqual(voces, [])
  concierto.actualizar(3000, 0.016)
  assert.deepEqual(acorde.map(({ vocal, voz, nota }) => [vocal, voz, nota]), [
    ['a', 'media', 'do4'], ['a', 'media', 'mi4'], ['a', 'aguda', 'sol4'], ['a', 'grave', 'do3'],
  ])
  assert.ok(acorde.every(({ duracion }) => duracion === DURACION_ACORDE / 1000))
  assert.deepEqual(voces, [])
  concierto.actualizar(3000 + DURACION_ACORDE, 0.016)
  assert.deepEqual(voces, [...FRASES.final, ...frasesDeCierre(mensaje)].map(({ texto }) => texto))
  for (const texto of voces) assert.ok(frasesDeKusi().includes(texto) && texto.length <= 60)
  assert.equal(finales, 0)
  libre = true
  concierto.actualizar(4000, 0.016)
  concierto.actualizar(5000, 0.016)
  assert.equal(finales, 1)
})
