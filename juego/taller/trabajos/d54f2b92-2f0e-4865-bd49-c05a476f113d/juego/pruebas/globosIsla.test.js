import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avanzarCuerpo, crearCuerpo, separacionComoda } from '#kit/reproductor/logica/plataformas.js'
import { partirHistoria } from '#kit/reproductor/logica/historia.js'
import { validarGlobosIsla } from '../datos/validarGlobosIsla.js'
import { frasesDeKusi } from '../frases.js'
import guion from '../guion-ejemplo.json' with { type: 'json' }
import {
  ALTO_CANGREJO_CHOQUE, AMPLITUD_BRISA, FLOTACION, RADIO_TOQUE,
  alcanzaMeta, apoyosAlcanzables, avanzarCangrejo, choqueConCangrejo, crearCangrejo, dejarAlLadoDelLoro,
  distribuirApoyos, escalaPareja, globoAlAlcanceDelCangrejo, globoAlcanzable, metaDelNivel, puntoSeguroDelCangrejo, tocaGlobo,
} from '../logica/isla.js'
import {
  AVISO_CANGREJO, AYUDA_LENTA, CAIDA_POZA, CHOQUE_CANGREJO, PISOTON,
  aceptaToque, claveGlobo, evaluarToque, frasePedido, frasesDePractica, palabrasNuevas,
} from '../logica/pedidos.js'

test('Pide número y color y explica si cambia uno o cambian los dos', () => {
  const pedido = { numero: 3, color: 'red', espanol: true }
  assert.equal(frasePedido(pedido), 'Busca el globo three, red: el tres rojo.')
  assert.equal(frasePedido({ ...pedido, espanol: false }), 'Busca el globo three, red.')
  assert.equal(AYUDA_LENTA(pedido), 'Escucha: three, red. Es el tres rojo.')
  assert.deepEqual(evaluarToque(pedido, pedido), {
    correcto: true, objeto: 'three-red', frase: '¡Sí! Es el globo three, red: el tres rojo.',
  })
  assert.equal(evaluarToque(pedido, { numero: 3, color: 'blue' }).frase, 'Ese es blue: azul. Yo pedí red: rojo.')
  assert.equal(evaluarToque(pedido, { numero: 2, color: 'red' }).frase, 'Ese es two. Yo pedí three.')
  assert.equal(evaluarToque(pedido, { numero: 2, color: 'blue' }).frase, 'Ese globo es distinto. Yo pedí three, red.')
  assert.match(evaluarToque(pedido, { numero: 2, color: 'blue' }, true).frase, /pedí three, red/)
})

test('Cinco toques seguidos dan una sola respuesta mientras Kusi habla', () => {
  const estado = { fase: 'pedido', recuperando: false, respuesta: null }
  let respuestas = 0
  for (let toque = 0; toque < 5; toque += 1) {
    if (!aceptaToque(estado)) continue
    estado.respuesta = { hablada: false }
    respuestas += 1
  }
  assert.equal(respuestas, 1)
  assert.equal(aceptaToque(estado), false)
  assert.equal(aceptaToque({ ...estado, respuesta: null }), true)
  assert.equal(aceptaToque({ ...estado, respuesta: null, fase: 'aprender' }), false)
})

test('El repaso espera a que Kusi termine el primer pedido con y sin efectos', () => {
  for (const vida of [true, false]) {
    const estado = { vida, recuperando: false, respuesta: null }
    for (const fase of ['respuesta', 'meta', 'celebracion']) {
      assert.equal(aceptaToque({ ...estado, fase }), false)
    }
    assert.equal(aceptaToque({ ...estado, fase: 'pedido', turnoKusi: true }), false)
    assert.equal(aceptaToque({ ...estado, fase: 'pedido', turnoKusi: false }), true)
  }
})

test('Cada nivel presenta los números nuevos uno a uno y después sus colores nuevos', () => {
  const lecciones = guion.retos.map(({ descubre }) => palabrasNuevas(descubre).map(({ numero, color }) => numero ?? color))
  assert.deepEqual(lecciones, [[1, 2, 3, 'red', 'blue', 'yellow'], [4, 5, 'green'], [6, 7, 8, 9, 10, 'orange', 'purple']])
  assert.deepEqual(frasesDePractica({ numero: 1 }), {
    presentacion: ['Este es one. One es uno.', 'Salta y tócalo.'], felicitacion: '¡Muy bien! One.',
  })
  assert.deepEqual(frasesDePractica({ color: 'red' }), {
    presentacion: ['Este globo es red. Red es rojo.', 'Salta y tócalo.'], felicitacion: '¡Muy bien! Red.',
  })
})

test('Cada globo tiene un apoyo desde el que se alcanza con la física del kit', () => {
  for (const reto of guion.retos) {
    const apoyos = apoyosAlcanzables(reto.plataformas, reto.inicio)
    assert.equal(apoyos.size, reto.plataformas.length)
    for (const ronda of [reto, reto.repaso].filter(Boolean)) {
      for (const globo of ronda.globos) {
        assert.ok(globoAlcanzable(globo, apoyos), claveGlobo(globo))
        for (const oscilacion of [-FLOTACION, FLOTACION]) {
          const blanco = { ...globo, y: globo.y + oscilacion, alturaBase: globo.y }
          const seToca = [...apoyos].some((apoyo) => {
            const x = Math.max(apoyo.x + 15, Math.min(apoyo.x + apoyo.ancho - 15, globo.x))
            const cuerpo = crearCuerpo({ x, y: apoyo.y })
            avanzarCuerpo(cuerpo, {}, reto.plataformas, 1 / 60)
            for (let cuadro = 0; cuadro < 60; cuadro += 1) {
              avanzarCuerpo(cuerpo, { saltar: cuadro === 0 }, reto.plataformas, 1 / 60)
              if (tocaGlobo(cuerpo, blanco, apoyo.y)) return true
            }
            return false
          })
          assert.ok(seToca, reto.id + ' / ' + claveGlobo(globo))
        }
      }
    }
  }
})

test('Las pozas tienen salto cómodo y una caída devuelve al apoyo', () => {
  for (const { ancho, pozas, plataformas } of guion.retos.slice(1)) {
    assert.equal(pozas.length, 2)
    const { hueco } = separacionComoda()
    for (const poza of pozas) {
      assert.ok(poza.ancho <= hueco)
      const cuerpo = crearCuerpo({ x: poza.x + 60, y: 650 })
      cuerpo.seguro = { x: poza.x - 20, y: 480 }
      for (let i = 0; i < 30 && !cuerpo.reaparecio; i += 1) {
        avanzarCuerpo(cuerpo, {}, plataformas, 1 / 60, { limites: { izquierda: 45, derecha: ancho - 45, abajo: 670 } })
      }
      assert.equal(cuerpo.reaparecio, true)
      assert.equal(cuerpo.x, poza.x - 20)
    }
  }
})

test('Caminar nunca cuenta y los globos altos necesitan un salto elevado', () => {
  for (const reto of guion.retos) {
    for (const ronda of [reto, reto.repaso].filter(Boolean)) {
      for (const globo of ronda.globos) {
        const blanco = { ...globo, alturaBase: globo.y }
        for (const apoyo of reto.plataformas) {
          assert.equal(tocaGlobo({ x: globo.x, y: apoyo.y, enSuelo: true }, blanco, null), false)
        }
        if (globo.y < 260) assert.equal(tocaGlobo({ x: globo.x, y: globo.y + 66, enSuelo: false }, blanco, 480), false)
      }
    }
  }
})

test('Los tres recorridos tienen grupos separados y dejan libres los saltos del cangrejo', () => {
  const separacion = 2 * RADIO_TOQUE + 20
  for (const [indice, reto] of guion.retos.entries()) {
    assert.equal(reto.ancho, [5100, 6400, 7700][indice])
    assert.equal(reto.globos.length, [9, 12, 15][indice])
    assert.ok(reto.plataformas.some((p) => p.x + p.ancho === reto.ancho))
    assert.ok(reto.globos.some((g) => g.x > reto.ancho * 0.9))
    const brisa = reto.brisa ? AMPLITUD_BRISA : 0
    for (const ronda of [reto, reto.repaso].filter(Boolean)) {
      const rondaNormal = ronda === reto
      const ordenados = [...ronda.globos].sort((a, b) => a.x - b.x)
      let grupo = 1
      const tamanos = []
      for (let i = 1; i < ordenados.length; i += 1) {
        const distancia = ordenados[i].x - ordenados[i - 1].x
        assert.ok(distancia >= separacion, claveGlobo(ordenados[i]))
        if (distancia < 350) grupo += 1
        else {
          tamanos.push(grupo)
          grupo = 1
        }
      }
      tamanos.push(grupo)
      assert.ok(tamanos.every((tamano) => tamano <= (rondaNormal ? 3 : 2)))
      assert.ok(tamanos.includes(1) && tamanos.some((tamano) => tamano >= 2))
      for (const globo of ronda.globos) {
        assert.ok(globo.x >= 60 && globo.x + brisa <= reto.ancho - 60)
        for (const tramo of reto.cangrejos) {
          assert.equal(globoAlAlcanceDelCangrejo(globo, tramo, reto.brisa), false, claveGlobo(globo))
        }
      }
    }
    for (const globo of reto.repaso?.globos ?? []) {
      assert.ok(globo.x - 60 >= metaDelNivel(reto).inicioRepaso)
      assert.ok(reto.cangrejos.every((c) => globo.x < c.desde || globo.x > c.hasta))
    }
  }
})

test('El validador rechaza globos encimados y posiciones fuera del recorrido', () => {
  const encimados = structuredClone(guion)
  encimados.retos[0].globos[1].x = encimados.retos[0].globos[0].x
  const resultado = validarGlobosIsla(encimados)
  assert.equal(resultado.valido, false)
  assert.match(resultado.errores.join(' '), /separa .* al menos 160 px/)

  const fuera = structuredClone(guion)
  fuera.retos[0].ancho = 3799
  fuera.retos[0].globos[0].y = 165
  fuera.retos[1].globos[0].x = 750
  fuera.retos[1].globos[0].y = 310
  fuera.retos[2].repaso.globos[0].x = 420
  fuera.retos[2].repaso.globos[1].x = 800
  fuera.retos[2].repaso.globos[2].y = 165
  const errores = validarGlobosIsla(fuera).errores.join(' ')
  assert.match(errores, /ancho de 3800 a 9000/)
  assert.match(errores, /fuera de las franjas de Kusi y de los controles/)
  assert.match(errores, /salto en el tramo del cangrejo quede libre/)
  assert.match(errores, /Repaso: coloca one-blue en el tramo final del recorrido/)
  assert.match(errores, /Repaso: mueve nine-blue para que un salto en el tramo del cangrejo quede libre/)
  assert.match(errores, /Repaso: mueve six-red fuera de las franjas de Kusi y de los controles/)
})

test('El validador rechaza una fila de globos del repaso a 116 px', () => {
  const enFila = structuredClone(guion)
  enFila.retos[2].repaso.globos.forEach((globo, i) => {
    globo.x = 6480 + i * 116
    globo.y = i % 2 ? 314 : 306
  })
  const resultado = validarGlobosIsla(enFila)
  assert.equal(resultado.valido, false)
  assert.match(resultado.errores.join(' '), /Repaso: separa one-blue y nine-blue por al menos 160 px/)
})

test('El validador deja libres los saltos de pozas y huecos en ambas rondas', () => {
  const sobrePoza = structuredClone(guion)
  const pozas = sobrePoza.retos[1]
  pozas.globos.find((g) => claveGlobo(g) === 'five-green').x = 2290
  const resultado = validarGlobosIsla(sobrePoza)
  assert.equal(resultado.valido, false)
  assert.ok(resultado.errores.includes('Nivel 2. Pedidos: mueve five-green para que el salto sobre la poza 1 (x = 2260) quede libre.'))

  pozas.pozas = []
  assert.match(validarGlobosIsla(sobrePoza).errores.join(' '), /five-green .* el hueco de x = 2260 a x = 2395/)

  const conBrisa = structuredClone(guion)
  const nivel = conBrisa.retos[1]
  nivel.globos.find((g) => claveGlobo(g) === 'four-green').x = nivel.pozas[0].x - 2 * RADIO_TOQUE - AMPLITUD_BRISA
  assert.match(validarGlobosIsla(conBrisa).errores.join(' '), /four-green .* la poza 1/)

  const conRepaso = structuredClone(guion)
  conRepaso.retos[2].pozas.push({ x: 6470, ancho: 40 })
  assert.match(validarGlobosIsla(conRepaso).errores.join(' '), /Repaso: mueve six-red .* la poza 3/)
})

test('El cangrejo avisa, persigue más lento y descansa', () => {
  const cangrejo = crearCangrejo(guion.retos[0].cangrejos[0])
  const protagonista = { x: cangrejo.x + 100, y: cangrejo.y }
  assert.equal(avanzarCangrejo(cangrejo, protagonista, 0.02), true)
  assert.equal(cangrejo.estado, 'avisa')
  avanzarCangrejo(cangrejo, protagonista, 0.6)
  assert.equal(cangrejo.estado, 'persigue')
  cangrejo.x -= 200
  const antes = cangrejo.x
  avanzarCangrejo(cangrejo, protagonista, 0.05)
  assert.ok(cangrejo.x - antes <= 380 * 0.55 * 0.05 + 0.001)
  avanzarCangrejo(cangrejo, protagonista, 4)
  assert.equal(cangrejo.estado, 'cansado')
  avanzarCangrejo(cangrejo, protagonista, 2)
  assert.equal(cangrejo.estado, 'patrulla')
})

test('Pisa al cangrejo al caer sobre su lomo', () => {
  const cangrejo = { x: 200, y: 480 }
  const lomo = cangrejo.y - ALTO_CANGREJO_CHOQUE
  const cuerpo = crearCuerpo({ x: 199, y: lomo - 17 })
  const yAnterior = cuerpo.y
  cuerpo.vy = 450
  avanzarCuerpo(cuerpo, {}, [{ x: 0, y: 480, ancho: 500 }], 0.05)
  assert.equal(choqueConCangrejo({ ...cuerpo, yAnterior }, cangrejo), 'pisa')
})

test('Choca con el cangrejo de lado en el suelo, al subir o al llegar tarde al lomo', () => {
  const cangrejo = { x: 200, y: 480 }
  const lomo = cangrejo.y - ALTO_CANGREJO_CHOQUE
  assert.equal(choqueConCangrejo({ x: 157, y: 480, vy: 0 }, cangrejo), 'choca')
  assert.equal(choqueConCangrejo({ x: 157, y: lomo + 9, yAnterior: lomo + 20, vy: -700 }, cangrejo), 'choca')
  assert.equal(choqueConCangrejo({ x: 150, xAnterior: 125, y: lomo + 12, yAnterior: lomo - 2, vy: 600 }, cangrejo), 'choca')
})

test('El cangrejo queda intacto cuando los cuerpos no se tocan o el salto pasa por encima', () => {
  const cangrejo = { x: 200, y: 480 }
  const lomo = cangrejo.y - ALTO_CANGREJO_CHOQUE
  assert.equal(choqueConCangrejo({ x: 80, y: 480, vy: 0 }, cangrejo), null)
  assert.equal(choqueConCangrejo({ x: 200, y: lomo - 1, yAnterior: lomo - 12, vy: 680 }, cangrejo), null)
  assert.equal(choqueConCangrejo({ x: 280, y: lomo + 8, yAnterior: lomo - 6, vy: 710 }, cangrejo), null)
})

test('El cangrejo devuelve al último apoyo seguro o busca suelo firme del lado de entrada', () => {
  const cangrejo = { desde: 800, hasta: 1200, x: 820, y: 480 }
  const plataformas = [{ x: 0, ancho: 500, y: 480 }, { x: 600, ancho: 1300, y: 480 }]
  const limites = { izquierda: 45, derecha: 1855 }
  const ultimo = { x: 460, y: 480 }
  assert.deepEqual(puntoSeguroDelCangrejo(cangrejo, -1, plataformas, limites, [], ultimo), ultimo)
  assert.deepEqual(puntoSeguroDelCangrejo(cangrejo, -1, plataformas, limites), { x: 480, y: 480 })
  assert.deepEqual(puntoSeguroDelCangrejo(cangrejo, 1, plataformas, limites), { x: 1450, y: 480 })
  for (const reto of guion.retos) {
    for (const tramo of reto.cangrejos) {
      for (const lado of [-1, 1]) {
        const punto = puntoSeguroDelCangrejo(tramo, lado, reto.plataformas,
          { izquierda: 45, derecha: reto.ancho - 45 }, reto.cangrejos)
        assert.ok(punto && reto.plataformas.some((p) => p.y === punto.y && punto.x > p.x && punto.x < p.x + p.ancho))
        assert.ok(lado < 0 ? tramo.desde - punto.x >= 250 : punto.x - tramo.hasta >= 250)
      }
    }
  }
})

test('El validador acepta el ejemplo y explica por qué rechaza pedidos rotos', () => {
  assert.deepEqual(validarGlobosIsla(guion), { valido: true, errores: [] })
  assert.equal(partirHistoria(guion.historia).length, 2)
  const roto = structuredClone(guion)
  roto.retos[1].pedidos[0] = { numero: 2, color: 'red', espanol: true }
  roto.retos[0].globos[0].numero = 11
  roto.retos[2].repaso = { pedidos: null }
  const resultado = validarGlobosIsla(roto)
  assert.equal(resultado.valido, false)
  assert.match(resultado.errores.join(' '), /falta el globo two-red/)
  assert.match(resultado.errores.join(' '), /Nivel 1/)
  assert.match(resultado.errores.join(' '), /Nivel 3/)
})

test('Las frases de Kusi son breves y cubren las respuestas del guion', () => {
  const frases = frasesDeKusi()
  assert.ok(frases.every((frase) => frase.length > 0 && frase.length <= 60))
  for (const aviso of [AVISO_CANGREJO, PISOTON, CHOQUE_CANGREJO, CAIDA_POZA]) assert.ok(frases.includes(aviso))
  for (const reto of guion.retos) {
    assert.ok(frases.includes(reto.consigna))
    assert.ok(frases.includes(reto.ayudas[1]))
    for (const palabra of palabrasNuevas(reto.descubre)) {
      const { presentacion, felicitacion } = frasesDePractica(palabra)
      for (const frase of [...presentacion, felicitacion]) assert.ok(frases.includes(frase))
    }
    for (const ronda of [reto, reto.repaso].filter(Boolean)) {
      for (const pedido of ronda.pedidos) {
        assert.ok(frases.includes(frasePedido(pedido)))
        assert.ok(frases.includes(AYUDA_LENTA(pedido)))
        for (const globo of ronda.globos) {
          assert.ok(frases.includes(evaluarToque(pedido, globo, ronda === reto.repaso).frase))
        }
      }
    }
  }
})


test('Los globos jugables quedan bajo el HUD y los cangrejos parten lejos', () => {
  for (const [indice, reto] of guion.retos.entries()) {
    for (const tramo of reto.cangrejos) {
      const distancia = Math.abs(crearCangrejo(tramo).x - reto.inicio.x)
      assert.ok(distancia >= (indice === 2 ? 600 : 500), reto.id)
    }
    for (const globo of [...reto.globos, ...reto.repaso?.globos ?? []]) {
      assert.ok(globo.y - 58 - FLOTACION >= 170, reto.id + ' / ' + claveGlobo(globo))
      assert.ok(globo.y + 90 + FLOTACION < 530, reto.id + ' / ' + claveGlobo(globo))
    }
  }
  const reto = guion.retos[0]
  const practica = { x: 310, y: 314, alturaBase: 314 }
  const cuerpo = crearCuerpo({ x: practica.x, y: reto.inicio.y })
  avanzarCuerpo(cuerpo, {}, reto.plataformas, 1 / 60)
  assert.equal(tocaGlobo(cuerpo, practica, null), false)
  let alcanzo = false
  for (let cuadro = 0; cuadro < 60 && !alcanzo; cuadro += 1) {
    avanzarCuerpo(cuerpo, { saltar: cuadro === 0 }, reto.plataformas, 1 / 60)
    alcanzo = tocaGlobo(cuerpo, practica, reto.inicio.y)
  }
  assert.equal(alcanzo, true)
})

test('La meta se alcanza en suelo firme a la izquierda del loro y con todos los pedidos hechos', () => {
  for (const reto of guion.retos) {
    const meta = metaDelNivel(reto)
    const alLado = { x: meta.x - 97, y: meta.y, enSuelo: true }
    assert.ok(meta.apoyo && meta.x > meta.inicioPantalla)
    assert.equal(alcanzaMeta(alLado, meta, 0), true)
    assert.equal(alcanzaMeta(alLado, meta, 1), false)
    assert.equal(alcanzaMeta({ ...alLado, x: meta.x - 150 }, meta, 0), false)
    assert.equal(alcanzaMeta({ ...alLado, x: meta.x + 97 }, meta, 0), false)
    const encima = { x: meta.x, y: meta.y - 70, enSuelo: false, vx: 0 }
    dejarAlLadoDelLoro(encima, meta)
    assert.equal(encima.x, meta.x)
    assert.equal(alcanzaMeta(encima, meta, 0), false)
    assert.equal(alcanzaMeta({ ...alLado, y: meta.y - 35 }, meta, 0), false)

    const cuerpo = crearCuerpo(encima)
    for (let i = 0; i < 60 && !cuerpo.enSuelo; i += 1) {
      avanzarCuerpo(cuerpo, {}, reto.plataformas, 1 / 60)
      dejarAlLadoDelLoro(cuerpo, meta)
    }
    assert.ok(cuerpo.enSuelo && cuerpo.x < meta.x)
    assert.equal(alcanzaMeta(cuerpo, meta, 0), true)
  }
})

test('Los barriles y las rocas conservan su forma al rellenar un apoyo', () => {
  assert.deepEqual(escalaPareja(50, 200), { x: 0.25, y: 0.25 })
  for (const medidas of [{ ancho: 158, alto: 200 }, { ancho: 200, alto: 98 }]) {
    const angosto = { x: 100, y: 365, ancho: 60 }
    const ancho = { ...angosto, ancho: 145 }
    const piezas = distribuirApoyos(ancho, 400, medidas)
    assert.ok(piezas.length > distribuirApoyos(angosto, 400, medidas).length)
    for (const { escala } of piezas) {
      assert.equal(escala.x, escala.y)
      assert.ok(Math.abs(400 - medidas.alto * escala.y - ancho.y) < 1e-9)
    }
    const primera = piezas[0]
    const ultima = piezas.at(-1)
    assert.ok(Math.abs(primera.x - primera.anchoVisible / 2 - ancho.x) < 1e-9)
    assert.ok(Math.abs(ultima.x + ultima.anchoVisible / 2 - ancho.x - ancho.ancho) < 1e-9)
  }
})
