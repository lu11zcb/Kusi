import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ESCENARIO, PANTALLA } from '../datos/escenario.js'
import { VOCES_DEL_CORO, VOZ_DEL_DIRECTOR } from '../datos/notas.js'
import { LIMITES_MICROFONO } from '../dibujos/bocas.js'
import { LADO_LETRA } from '../dibujos/letras.js'
import { disposicionDescubrir, FILAS_SECRETO } from '../escenas/lecciones.js'
import { pasosDelSecreto } from '../logica/leccion.js'
import { crearNivel, registrarCorte, siguienteTanda, terminarSecreto } from '../logica/niveles.js'
import { entradasDeTanda, PAUSA_TANDA } from '../logica/tandas.js'
import { vocal } from '../datos/vocales.js'
import { empuje } from '../logica/ventisca.js'
import { avanzarLetra, crearLetra } from '../logica/vuelo.js'

test('el coro y el director pisan sobre el hielo y el témpano flota en el mar', () => {
  const { plataforma, escalones, arco, mar, tempano, director, coro } = ESCENARIO
  assert.deepEqual(PANTALLA, { ancho: 1280, alto: 720 })
  assert.equal(plataforma.izquierda, 620)
  assert.equal(plataforma.frente, 551)
  assert.ok(escalones.izquierda < plataforma.izquierda && escalones.derecha > plataforma.izquierda)
  assert.ok(arco.izquierda > coro.at(-1).x && arco.derecha === PANTALLA.ancho)
  assert.equal(coro.length, 3)
  for (const { x, y } of [...coro, director]) {
    assert.ok(x >= plataforma.izquierda && x <= plataforma.derecha)
    assert.ok(y >= plataforma.fondo && y < plataforma.frente)
  }
  assert.ok(tempano.x < escalones.izquierda)
  assert.ok(mar.frente <= tempano.pies && tempano.y >= mar.frente && tempano.y < PANTALLA.alto)
})

test('la entrada conserva el orden de la tanda y reparte los arcos del coro', () => {
  let estado = crearNivel(1)
  const descubierta = entradasDeTanda(estado)
  assert.deepEqual(descubierta.map(({ vocal }) => vocal), ['a'])
  for (const vocal of ['a', 'e', 'i']) estado = registrarCorte(estado, vocal).estado
  const azar = () => 0.28
  const entradas = entradasDeTanda(estado, azar)
  assert.deepEqual(entradas.map(({ vocal }) => vocal), siguienteTanda(estado, azar).letras)
  assert.deepEqual(entradas.map(({ cantor }) => cantor), [0, 1, 2])
  assert.equal(entradas[0].demora, 0)
  assert.ok(entradas.every((entrada, i) => i === 0 || entrada.demora > entradas[i - 1].demora))
  assert.ok(descubierta[0].duracion > entradas[0].duracion && descubierta[0].escala > entradas[0].escala)
  assert.equal(PAUSA_TANDA, 600)
  assert.equal(new Set(entradas.map(({ xCaida }) => xCaida)).size, entradas.length)
  assert.equal(new Set(entradas.map(({ alturaMaxima }) => alturaMaxima)).size, entradas.length)

  for (const entrada of [...descubierta, ...entradas]) {
    const { x, y } = ESCENARIO.coro[entrada.cantor]
    const letra = crearLetra({ ...entrada, id: entrada.cantor, desde: { x, y: y - 95 } })
    const cima = avanzarLetra(letra, -letra.vy / letra.gravedad)
    assert.ok(cima.y >= 200 && cima.y <= 330)
    const llegada = avanzarLetra(letra, entrada.duracion)
    assert.equal(llegada.estado, 'al_mar')
    assert.ok(llegada.x >= 400 && llegada.x <= 720)
    assert.equal(llegada.y, ESCENARIO.mar.caida)
  }

})

function desdePico(entrada, direccion) {
  const { x, y, alto, pico, volteado } = ESCENARIO.coro[entrada.cantor]
  const [px, py] = pico[vocal(entrada.vocal).tipo === 'fuerte' ? 0 : 1]
  const dx = px * alto / 705 * (volteado ? -1 : 1)
  const dy = (py - 739) * alto / 705
  const angulo = -direccion * 4 * Math.PI / 180
  return { x: x + dx * Math.cos(angulo) - dy * Math.sin(angulo),
    y: y + dx * Math.sin(angulo) + dy * Math.cos(angulo) }
}

function rectangulo({ x, y }, ancho, alto = ancho) {
  return { izquierda: x - ancho / 2, derecha: x + ancho / 2, arriba: y - alto / 2, abajo: y + alto / 2 }
}

const hud = { izquierda: 0, derecha: PANTALLA.ancho, arriba: 0, abajo: 220 }
const cantores = [...ESCENARIO.coro, ESCENARIO.director].map(({ x, y, alto }, i) => {
  // El cuadro mide 768 px, se apoya en y = 739 e incluye margen para el salto y la respiración.
  const escala = alto / 705
  return [i === 3 ? 'el director' : 'el coro', {
    izquierda: x - 384 * escala, derecha: x + 384 * escala,
    arriba: y - 739 * escala * 1.03 - 14, abajo: y + 29 * escala,
  }]
})

function comprobarEspacioMicrofono({ x, y }, caso, objetos) {
  const { semiancho, arriba, abajo } = LIMITES_MICROFONO
  const icono = { izquierda: x - semiancho, derecha: x + semiancho, arriba: y - arriba, abajo: y + abajo }
  for (const [nombre, otro] of [['el HUD', hud], ...cantores, ...objetos]) {
    assert.ok(icono.derecha < otro.izquierda || otro.derecha < icono.izquierda ||
      icono.abajo < otro.arriba || otro.abajo < icono.arriba, caso + ': el micrófono toca ' + nombre)
  }
  return icono
}

test('al descubrir cada vocal, el micrófono queda a su izquierda con 20 px libres', () => {
  for (const nivel of [1, 2]) {
    const estado = crearNivel(nivel)
    for (const pedido of estado.porDescubrir) {
      const [entrada] = entradasDeTanda({ ...estado, pedido })
      const pico = desdePico(entrada, 0)
      const lado = LADO_LETRA * entrada.escala
      for (const balanceo of [-5, 0, 5]) {
        const letra = { x: pico.x + balanceo, y: pico.y - 105, displayWidth: lado }
        const { boca, microfono } = disposicionDescubrir(letra)
        const hielo = rectangulo(letra, lado)
        const icono = comprobarEspacioMicrofono(microfono, pedido.vocal, [
          ['la letra', hielo], ['la boca de hielo', rectangulo(boca, 166)],
        ])
        assert.equal(microfono.y, letra.y)
        assert.ok(hielo.izquierda - icono.derecha >= 20)
      }
    }
  }
})

test('en las dos pausas del secreto, el micrófono queda centrado bajo la fila y libre de obstáculos', () => {
  const tarjetas = FILAS_SECRETO.flatMap((fila) => fila.tarjetas)
  const bocasYLetras = tarjetas.map((tarjeta) => [
    'la boca o letra ' + tarjeta.id,
    // Se reserva también el espacio del texto que sale por debajo de la tarjeta.
    { ...rectangulo(tarjeta, 150), abajo: tarjeta.y + 120 },
  ])
  for (const { pausa } of pasosDelSecreto()) {
    if (!pausa) continue
    const { microfono, tarjetas } = FILAS_SECRETO.find(({ grupo }) => grupo === pausa.grupo)
    const icono = comprobarEspacioMicrofono(microfono, pausa.grupo, bocasYLetras)
    assert.equal(microfono.x, (tarjetas[0].x + tarjetas.at(-1).x) / 2)
    assert.ok(icono.arriba > tarjetas[0].y + 120)
  }
})

test('tras el secreto, los tres cantores pueden lanzar vocales de los dos grupos', () => {
  const estado = terminarSecreto(crearNivel(3))
  const clasesPorCantor = ESCENARIO.coro.map(() => new Set())
  for (let semilla = 1; semilla <= 15; semilla++) {
    for (const entrada of entradasDeTanda({ ...estado, semilla })) {
      clasesPorCantor[entrada.cantor].add(vocal(entrada.vocal).tipo)
    }
  }
  for (const clases of clasesPorCantor) assert.deepEqual(clases, new Set(['fuerte', 'debil']))
})

test('las salidas escalonadas guardan 110 px y llegan al mar aun con viento', () => {
  for (const nivel of [1, 2, 3]) {
    const inicio = crearNivel(nivel)
    const estados = inicio.porDescubrir.map((pedido) => ({ ...inicio, pedido }))
    estados.push(...inicio.pedidos.map((pedido) => ({ ...inicio, fase: 'practicar', pedido })))
    for (const estado of estados) {
      for (const azar of [() => 0.01, () => 0.99]) {
        const entradas = entradasDeTanda(estado, azar)
        for (const direccion of nivel === 3 ? [-1, 0, 1] : [0]) {
          for (const inicioViento of [-1.5, 0, 1.5]) {
            const letras = []
            let siguiente = 0
            for (let ms = 0; siguiente < entradas.length || letras.length; ms += 10) {
              const tiempo = ms / 1000 - inicioViento
              const fuerza = tiempo > 0 && tiempo < 3 ? empuje({ fase: 'sopla', direccion, tiempo, duracion: 3 }) : 0
              for (let i = letras.length - 1; i >= 0; i--) {
                letras[i] = avanzarLetra(letras[i], 0.01, fuerza)
                if (letras[i].estado === 'al_mar') {
                  assert.ok(letras[i].x >= 400 && letras[i].x <= 720)
                  letras.splice(i, 1)
                }
              }
              const entrada = entradas[siguiente]
              // El último cantor puede salir hasta un cuadro antes que el anterior en tiempo relativo.
              if (entrada && ms >= entrada.demora + (siguiente % 2 ? 40 : 0)) {
                letras.push(crearLetra({ ...entrada, id: siguiente, desde: desdePico(entrada, direccion) }))
                siguiente++
              }
              for (const [i, letra] of letras.entries()) {
                for (const otra of letras.slice(i + 1)) {
                  const distancia = Math.hypot(letra.x - otra.x, letra.y - otra.y)
                  assert.ok(distancia >= 110, 'Nivel ' + nivel + ', ' + letra.vocal + ' y ' + otra.vocal + ': ' + distancia)
                }
              }
            }
          }
        }
      }
    }
  }
})

test('cada pingüino tiene su voz y su nota', () => {
  assert.deepEqual(VOCES_DEL_CORO.map(({ voz }) => voz), ['media', 'media', 'aguda'])
  assert.equal(new Set(VOCES_DEL_CORO.map(({ nota }) => nota)).size, 3)
  assert.equal(VOZ_DEL_DIRECTOR.voz, 'grave')
})
