import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avanzarLetra, crearLetra, lanzamiento, relanzar } from '../logica/vuelo.js'
import { anguloDelCorte, avanzarVuelo, cortesDelCuadro, crearVuelo, rebotar, segmentoTocaCirculo } from '../logica/corte.js'

const desde = { x: 900, y: 500 }
const arco = { desde, alturaMaxima: 230, xCaida: 450, yMar: 650, duracion: 2.6 }
const cerca = (real, esperado) => assert.ok(Math.abs(real - esperado) < 1e-7, real + ' frente a ' + esperado)

test('la letra alcanza su altura y llega al mar en la duración prevista', () => {
  const letra = crearLetra({ id: 5, vocal: 'a', ...arco })
  const { gravedad, vy } = lanzamiento(arco)
  const cima = avanzarLetra(letra, -vy / gravedad)
  cerca(cima.y, arco.alturaMaxima)
  cerca(cima.vy, 0)
  assert.equal(avanzarLetra(letra, 2.59).estado, 'volando')
  const caida = avanzarLetra(cima, 2.6 + vy / gravedad)
  assert.equal(caida.estado, 'al_mar')
  cerca(caida.x, arco.xCaida)
  cerca(caida.y, arco.yMar)
  assert.equal(letra.y, desde.y)
  const nueva = relanzar(caida, desde)
  assert.equal(nueva.estado, 'volando')
  assert.equal(nueva.vocal, 'a')
  assert.equal(nueva.id, 5)
})

test('el viento cambia poco a poco el desplazamiento lateral de la letra', () => {
  const letra = crearLetra({ id: 5, vocal: 'a', ...arco })
  const primerPaso = avanzarLetra(letra, 0.2, 90)
  const segundoPaso = avanzarLetra(primerPaso, 0.2, 90)
  cerca(primerPaso.vx - letra.vx, 18)
  cerca(primerPaso.x - avanzarLetra(letra, 0.2).x, 1.8)
  cerca(segundoPaso.x - avanzarLetra(letra, 0.4).x, 7.2)
  cerca(segundoPaso.y, avanzarLetra(letra, 0.4).y)
})

const tempano = { x: 0, y: 600 }
const dedo = { x: 500, y: 240 }

test('el vuelo sigue el dedo, vuelve al soltar y deja de cortar durante el regreso', () => {
  const parado = crearVuelo(tempano)
  const vuelo = avanzarVuelo(parado, { dedo, segundos: 0.08 })
  assert.equal(vuelo.fase, 'volando')
  assert.deepEqual(vuelo.anterior, tempano)
  cerca(vuelo.x, 475)
  cerca(vuelo.y, 258)
  const vuelta = avanzarVuelo(vuelo, { segundos: 0.15 })
  assert.equal(vuelta.fase, 'volviendo')
  assert.deepEqual(cortesDelCuadro(vuelta, [{ id: 1, x: vuelta.x, y: vuelta.y }], 30), [])
  const aterriza = avanzarVuelo(vuelta, { segundos: 0.3 })
  assert.equal(aterriza.fase, 'parado')
  assert.deepEqual({ x: aterriza.x, y: aterriza.y }, tempano)
})

test('el vuelo corta el trazo desde el primer toque e ignora las letras de camino', () => {
  const apoyo = { x: 0, y: 240 }
  const primerToque = { x: 450, y: 240 }
  const dedo = { x: 450, y: 450 }
  const letras = [
    { id: 'camino', x: 270, y: 240 },
    { id: 'trazo', x: 450, y: 400 },
  ]
  let vuelo = avanzarVuelo(crearVuelo(apoyo), { primerToque, dedo, segundos: 0.025 })
  assert.ok(vuelo.x >= letras[0].x)
  assert.equal(vuelo.y, primerToque.y)
  assert.deepEqual(cortesDelCuadro(vuelo, letras), [])

  vuelo = avanzarVuelo(vuelo, { dedo, segundos: 0.035 })
  assert.ok(vuelo.x > primerToque.x - 90)
  assert.deepEqual(cortesDelCuadro(vuelo, letras), [])

  vuelo = avanzarVuelo(vuelo, { dedo, segundos: 0.08 })
  assert.deepEqual(cortesDelCuadro(vuelo, letras), ['trazo'])
})

test('un toque sobre una letra corta aunque se suelte antes del primer cuadro', () => {
  const apoyo = { x: 0, y: 240 }
  const letra = { id: 'tocada', x: 450, y: 240 }
  const primerToque = { x: letra.x, y: letra.y }
  const vuelo = avanzarVuelo(crearVuelo(apoyo), {
    primerToque, destinoFinal: { ...primerToque }, segundos: 0.05,
  })
  assert.deepEqual(cortesDelCuadro(vuelo, [letra]), ['tocada'])
})

test('a los 1,2 segundos vuelve y espera que se suelte el dedo', () => {
  const vuelo = avanzarVuelo(crearVuelo(tempano), { dedo, segundos: 1.19 })
  assert.equal(vuelo.fase, 'volando')
  const vuelta = avanzarVuelo(vuelo, { dedo, segundos: 0.01 })
  assert.equal(vuelta.fase, 'volviendo')
  cerca(vuelta.tiempoVuelo, 1.2)
  const parado = avanzarVuelo(vuelta, { dedo, segundos: 0.6 })
  assert.equal(avanzarVuelo(parado, { dedo, segundos: 0.1 }).fase, 'parado')
  const liberado = avanzarVuelo(parado, { segundos: 0.01 })
  assert.equal(avanzarVuelo(liberado, { dedo, segundos: 0.1 }).fase, 'volando')
})

test('el rebote se aleja del hielo durante 0,25 segundos y vuelve al témpano', () => {
  const vuelo = avanzarVuelo(crearVuelo(tempano), { dedo, segundos: 0.08 })
  const golpe = rebotar(vuelo, { x: 500, y: vuelo.y })
  const rebote = avanzarVuelo(golpe, { dedo, segundos: 0.2 })
  assert.equal(rebote.fase, 'rebotando')
  assert.ok(rebote.x < golpe.x)
  const vuelta = avanzarVuelo(rebote, { dedo, segundos: 0.05 })
  assert.equal(vuelta.fase, 'volviendo')
  const parado = avanzarVuelo(vuelta, { dedo, segundos: 0.45 })
  assert.equal(parado.fase, 'parado')
  assert.equal(parado.x, tempano.x)
})

test('sobre el coro el vuelo queda en y ≤ 470 y el rebote va a la izquierda', () => {
  const objetivo = { x: 1000, y: 620 }
  let vuelo = avanzarVuelo(crearVuelo(tempano), { dedo: objetivo, segundos: 0.18 })
  assert.ok(vuelo.x > 600)
  assert.ok(vuelo.y <= 470)

  // Se acerca desde la derecha. El rebote habitual lo empujaría a la derecha.
  vuelo = avanzarVuelo(vuelo, { dedo: { x: 760, y: 620 }, segundos: 0.03 })
  assert.ok(vuelo.vx < 0)
  const golpe = rebotar(vuelo, { x: vuelo.x - 10, y: vuelo.y })
  const rebote = avanzarVuelo(golpe, { segundos: 0.1 })
  assert.ok(rebote.x < golpe.x && rebote.x > 600)
  assert.ok(rebote.y <= 470)
  const vuelta = avanzarVuelo(rebote, { segundos: 0.16 })
  assert.equal(vuelta.fase, 'volviendo')
  assert.ok(vuelta.x > 600 && vuelta.y <= 470)
  assert.equal(avanzarVuelo(vuelta, { segundos: 0.45 }).fase, 'parado')
})

test('el corte cuenta desde 400 px/s y ordena las letras por el punto de entrada', () => {
  const anterior = { x: 0, y: 0 }
  const tramo = { anterior, x: 100, y: 0, vx: 400, vy: 0 }
  const vuelo = { tramoDeCorte: tramo }
  const letras = [
    { id: 'última', x: 90, y: 2 },
    { id: 'fuera', x: 45, y: 15 },
    { id: 'primera', x: 25, y: 0 },
    { id: 'al mar', x: 30, y: 0, estado: 'al_mar' },
  ]
  assert.equal(segmentoTocaCirculo(anterior, tramo, { x: 25, y: 10 }, 10), true)
  assert.equal(segmentoTocaCirculo(anterior, tramo, letras[1], 10), false)
  assert.deepEqual(cortesDelCuadro(vuelo, letras, 10), ['primera', 'última'])
  assert.deepEqual(cortesDelCuadro({ tramoDeCorte: { ...tramo, vx: 399 } }, letras, 10), [])
  const quieto = { tramoDeCorte: { ...tramo, x: 0, vx: 0 } }
  assert.deepEqual(cortesDelCuadro(quieto, [{ id: 'quieta', ...anterior }], 10), [])
  assert.equal(anguloDelCorte(vuelo), 0)
})
