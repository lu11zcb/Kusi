import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ESCENARIO } from '../datos/escenario.js'
import { LADO_BLOQUE } from '../dibujos/letras.js'
import { apuntar, avanzarBola, crearBola, puedeLanzar } from '../logica/lanzar.js'
import { NIVELES } from '../logica/niveles.js'
import { entradasDeLetras } from '../logica/tandas.js'
import { avanzarLetra, crearLetra } from '../logica/vuelo.js'

test('un toque sigue a la letra más cercana aunque se mueva', () => {
  const desde = { x: 230, y: 600 }
  const letra = { id: 1, x: 850, y: 440, estado: 'volando' }
  const objetivo = apuntar({ x: 835, y: 420 }, [{ id: 2, x: 800, y: 450 }, letra])
  assert.equal(objetivo.idLetra, letra.id)
  let bola = crearBola(desde, objetivo)
  assert.ok(Math.abs(Math.hypot(bola.vx, bola.vy) - 1500) < 1e-9)
  for (let i = 0; i < 60 && bola.estado === 'volando'; i++) {
    letra.y -= 7
    bola = avanzarBola(bola, 1 / 60, { letras: [letra] })
  }
  assert.equal(bola.golpe, letra.id)
  assert.ok(Math.hypot(bola.x - letra.x, bola.y - letra.y) <= 70 + 1e-9)
})

test('en la parte visible elige el bloque de atrás aunque el de adelante tenga el centro más cerca', () => {
  const atras = { id: 1, x: 500, y: 300, lado: 124 }
  const adelante = { id: 2, x: 483, y: 350, lado: 124 }
  assert.equal(apuntar({ x: 558, y: 358 }, [atras, adelante]).idLetra, atras.id)
})

test('en el cruce elige el bloque de adelante aunque el centro de atrás quede más cerca', () => {
  const atras = { id: 1, x: 500, y: 300, lado: 124 }
  const adelante = { id: 2, x: 570, y: 300, lado: 124 }
  assert.equal(apuntar({ x: 525, y: 300 }, [atras, adelante]).idLetra, adelante.id)
})

test('un toque a 95 px queda sin objetivo y la bola cae donde se tocó', () => {
  const toque = { x: 500, y: 600 }
  const letras = [{ id: 1, x: 500, y: 505 }, { id: 2, ...toque, estado: 'al_mar' }]
  const objetivo = apuntar(toque, letras)
  assert.equal(objetivo.idLetra, null)
  const bola = crearBola({ x: 230, y: 600 }, objetivo)
  const caida = avanzarBola(bola, 0.3, { letras })
  assert.equal(caida.x, toque.x)
  assert.equal(caida.y, toque.y)
  assert.equal(caida.estado, 'cae')
})

test('el lanzamiento espera 0,45 s y a que se suelte la bola anterior', () => {
  assert.equal(puedeLanzar(null, 0, -Infinity), true)
  assert.equal(puedeLanzar({ estado: 'preparando' }, 0.46, 0), false)
  assert.equal(puedeLanzar(null, 0.44, 0), false)
  assert.equal(puedeLanzar(null, 0.45, 0), true)
})

test('la ventisca desvía la bola de lado', () => {
  const bola = crearBola({ x: 230, y: 600 }, apuntar({ x: 230, y: 200 }, []))
  const calma = avanzarBola(bola, 0.2)
  const viento = avanzarBola(bola, 0.2, { empuje: 90 })
  assert.ok(Math.abs(calma.y - viento.y) < 0.01)
  assert.ok(viento.x > calma.x)
})

test('la bola pasa por la letra que se cruza y golpea la letra tocada', () => {
  const lejana = { id: 1, x: 850, y: 440 }
  const cercana = { id: 2, x: 440, y: 505 }
  const letras = [lejana, cercana]
  const bola = crearBola({ x: 230, y: 600 }, apuntar(lejana, letras))
  assert.equal(avanzarBola(bola, 1, { letras }).golpe, lejana.id)
})

test('un toque en el vacío pasa por encima de las letras del camino sin golpearlas', () => {
  const lejana = { id: 1, x: 850, y: 600 }
  const cercana = { id: 2, x: 440, y: 600 }
  const letras = [lejana, cercana]
  const objetivo = apuntar({ x: 1000, y: 600 }, letras)
  assert.equal(objetivo.idLetra, null)
  const bola = crearBola({ x: 230, y: 600 }, objetivo)
  const pasado = avanzarBola(bola, 0.45, { letras })
  assert.ok(pasado.x > lejana.x)
  assert.equal(pasado.estado, 'volando')
  assert.equal(pasado.golpe, null)
  const caida = avanzarBola(pasado, 0.2, { letras })
  assert.equal(caida.golpe, null)
  assert.equal(caida.estado, 'cae')
})

function desdePico({ cantor, vocal }, viento) {
  const { x, y, alto, pico, volteado } = ESCENARIO.coro[cantor]
  const [px, py] = pico[vocal === 'a' ? 0 : 1]
  const dx = px * alto / 705 * (volteado ? -1 : 1)
  const dy = (py - 739) * alto / 705
  const angulo = -Math.sign(viento) * 4 * Math.PI / 180
  return { x: x + dx * Math.cos(angulo) - dy * Math.sin(angulo),
    y: y + dx * Math.sin(angulo) + dy * Math.cos(angulo) }
}

function marco(letra, edad, escala, vida) {
  const lado = LADO_BLOQUE * escala * (vida ? 0.3 + 0.7 * Math.min(1, edad / 0.25) : 1)
  const giro = vida ? Math.abs(letra.giro * 0.32) : 0
  // El marco incluye las esquinas del bloque cuando gira.
  const mitad = lado * (Math.cos(giro) + Math.sin(giro)) / 2
  return { x: letra.x, y: letra.y, lado, mitad }
}

function areaComun(a, b) {
  const ancho = Math.min(a.x + a.mitad, b.x + b.mitad) - Math.max(a.x - a.mitad, b.x - b.mitad)
  const alto = Math.min(a.y + a.mitad, b.y + b.mitad) - Math.max(a.y - a.mitad, b.y - b.mitad)
  return Math.max(0, ancho) * Math.max(0, alto)
}

function comprobarSeparacion(entradas, viento, desfase, vida) {
  const arcos = entradas.map((entrada, i) => ({
    ...entrada, salida: entrada.demora + (i % 2 ? desfase : 0),
    letra: crearLetra({ ...entrada, desde: desdePico(entrada, viento) }),
  }))
  const ultimaCaida = arcos.at(-1).salida + arcos.at(-1).duracion * 1000
  for (let ms = 0; ms < ultimaCaida; ms += 10) {
    const marcos = arcos.filter(({ salida, duracion }) => ms >= salida && ms < salida + duracion * 1000)
      .map(({ letra, salida, escala }) => {
        const edad = (ms - salida) / 1000
        return marco(avanzarLetra(letra, edad, viento), edad, escala, vida)
      })
    for (const [i, a] of marcos.entries()) {
      for (const b of marcos.slice(i + 1)) {
        assert.ok(areaComun(a, b) <= Math.min(a.lado, b.lado) ** 2 / 4,
          'Dos bloques se tapan a los ' + ms + ' ms, con empuje ' + viento)
      }
    }
  }
}

test('ninguna tanda de los tres niveles ni del repaso tapa más de un cuarto de un bloque en vuelo', () => {
  const estados = [
    ...[1, 2, 3].map((nivel) => ({ nivel, fase: 'practicar', cantidades: NIVELES[nivel].letrasPorTanda })),
    { nivel: 3, fase: 'repaso', cantidades: [3] },
  ]
  for (const estado of estados) {
    for (const cantidad of estado.cantidades) {
      // A e I representan los dos cuadros posibles del pico de cada cantor.
      for (let mezcla = 0; mezcla < 2 ** cantidad; mezcla++) {
        const vocales = Array.from({ length: cantidad }, (_, i) => (mezcla & (1 << i)) ? 'i' : 'a')
        const entradas = entradasDeLetras(estado, vocales)
        const empujes = estado.nivel === 3 && estado.fase !== 'repaso' ? [-90, 0, 90] : [0]
        for (const viento of empujes) {
          for (const desfase of [-50, 50]) {
            for (const vida of [false, true]) comprobarSeparacion(entradas, viento, desfase, vida)
          }
        }
      }
    }
  }
})
