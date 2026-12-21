import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PARTES,ZONAS,parteDeZona,parteDePrenda,partesDelGrupo,partesDelNivel } from '../datos/partes.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { revisarPartes } from '#kit/reproductor/logica/partesDeFigura.js'
import { evaluarPuesta,evaluarPedido,crearDetencion,avanzarDetencion } from '../logica/vestir.js'
import { crearNivel,encontrarPrenda,ponerPrenda,estrellas,FRASES,retoActual } from '../logica/fases.js'
import { crearViento,avanzarViento,avisaViento,soplaViento,empujeDelViento } from '../logica/viento.js'
import { crearLana,avanzarLana,avanzarCarrera,esconderPrenda,prendaEnEscondite,quitarPrenda } from '../logica/lana.js'
import { validarTraje } from '../datos/validarTraje.js'
const zona = (id) => Object.keys(ZONAS).find((z) => ZONAS[z] === id)
test('Lana persigue solo con carga y deja lejos', () => {
 let l = crearLana(1,{x:0,y:0},[{x:0,y:0}]); for (let i=0;i<30;i++) l=avanzarLana(l,{x:10,y:0},true,0.05); assert.equal(l.estado,'patrulla')
 l = crearLana(2,{x:0,y:0}); for (let i=0;i<100;i++) l=avanzarLana(l,{x:100,y:0},false,0.05); assert.ok(l.x <= 0); assert.equal(l.capturo,false)
 l=avanzarLana(l,{x:l.x + 100,y:0},true,0.05); assert.equal(l.estado,'aviso')
 const r=quitarPrenda({quitadas:0},'bota',[{x:10,y:0,nombre:'árbol'},{x:500,y:0,nombre:'pileta'}],{x:0,y:0},()=>0); assert.equal(r.escondite.nombre,'pileta'); assert.equal(r.estado.quitadas,1)
})

test('la pista conserva el artículo del escondite', () => {
 const r = quitarPrenda({ quitadas: 0 }, 'bota', [{ x: 500, y: 0, cerca: 'cerca del árbol' }], { x: 0, y: 0 }, () => 0)
 assert.equal(r.pista, 'Lana la escondió cerca del árbol.')
})

test('Lana corre hacia la prenda de la ráfaga al 60 % en los tres niveles', () => {
  const prenda = { x: 100, y: 0 }, protagonista = { x: 500, y: 0 }
  for (const nivel of [1, 2, 3]) {
    const lana = crearLana(nivel, { x: 0, y: 0 })
    const resultado = avanzarCarrera(lana, prenda, protagonista, protagonista, 0.05, { velocidadProtagonista: 400 })
    assert.equal(resultado.ganador, null)
    assert.equal(resultado.lana.estado, 'carrera')
    assert.equal(resultado.lana.x, 12)
  }
})

test('la prenda va a quien entra primero, incluso si ambos llegan en el mismo cuadro', () => {
  const prenda = { x: 100, y: 0 }
  const lana = { ...crearLana(1, { x: 50, y: 0 }), capturas: 2 }
  const contexto = { velocidadProtagonista: 400 }
  const fin = { x: 40, y: 0 }
  const primeroElNino = avanzarCarrera(lana, prenda, { x: 29, y: 0 }, fin, 0.05, contexto)
  assert.equal(primeroElNino.ganador, 'protagonista')
  assert.equal(primeroElNino.lana.estado, 'patrulla')
  assert.ok(primeroElNino.lana.x < 54)

  const primeraLana = avanzarCarrera(lana, prenda, { x: 15, y: 0 }, { x: 35, y: 0 }, 0.05, contexto)
  assert.equal(primeraLana.ganador, 'lana')
  assert.equal(primeraLana.lana.x, 54)
  assert.equal(primeraLana.lana.capturas, 2)
  assert.equal(primeraLana.lana.capturo, false)

  const empate = avanzarCarrera(lana, prenda, { x: 25, y: 0 }, fin, 0.05, contexto)
  assert.equal(empate.ganador, 'protagonista')
})

test('una prenda que Lana esconde en la canasta deja las mangas disponibles para el nivel 2', () => {
  const canasta = { x: 500, y: 0, nivel: 2, prenda: 'manga', descubierto: false, cerca: 'cerca de la canasta' }
  const resultado = esconderPrenda([{ x: 10, y: 0 }, canasta], { x: 0, y: 0 }, () => 0)
  assert.equal(resultado.escondite, canasta)
  assert.equal(resultado.pista, 'Lana la escondió cerca de la canasta.')
  assert.equal(prendaEnEscondite({ ...canasta, prendaRobada: 'sombrero' }, 1), 'sombrero')
  assert.equal(prendaEnEscondite(canasta, 1), null)
  assert.equal(prendaEnEscondite(canasta, 2), 'manga')
})


test('Lana ignora cosas y espera seis segundos tras capturar', () => {
 let lana = crearLana(2, { x: 0, y: 0 })
 lana = avanzarLana(lana, { x: 10, y: 0 }, 'manzana', 0.05)
 assert.equal(lana.estado, 'patrulla')
 lana = { ...lana, estado: 'persigue', esperaTrasCaptura: 0 }
 lana = avanzarLana(lana, { x: 10, y: 0 }, 'manga', 0.05)
 assert.equal(lana.capturo, true)
 assert.equal(lana.esperaTrasCaptura, 6)
 for (let i = 0; i < 119; i++) {
   lana = avanzarLana(lana, { x: 10, y: 0 }, 'manga', 0.05)
   assert.notEqual(lana.estado, 'aviso')
   assert.equal(lana.capturo, false)
 }
 lana = avanzarLana(lana, { x: lana.x + 100, y: lana.y }, 'manga', 0.051)
 assert.equal(lana.estado, 'aviso')
})


test('Lana conserva ventaja y retrocede sin carga en niveles 2 y 3', () => {
  for (const [nivel, separacion] of [[2, 320], [3, 260]]) {
    const protagonista = { x: 700, y: 400 }
    let lana = crearLana(nivel, { x: 100, y: 400 })
    for (let i = 0; i < 160; i++) lana = avanzarLana(lana, protagonista, null, 0.05)
    assert.ok(Math.abs(protagonista.x - lana.x - separacion) <= 1)
    lana = { ...lana, x: 650 }
    const antes = lana.x
    lana = avanzarLana(lana, protagonista, null, 0.05)
    assert.ok(lana.x < antes)
    assert.ok(antes - lana.x <= 380 * 0.2 * 0.05 + 0.001)
    for (let i = 0; i < 160; i++) lana = avanzarLana(lana, protagonista, null, 0.05)
    assert.ok(Math.abs(protagonista.x - lana.x - separacion) <= 1)
    assert.equal(lana.capturo, false)
  }
})


test('Lana persigue al 50 o 55 por ciento durante como máximo cuatro segundos', () => {
  for (const [nivel, proporcion] of [[2, 0.5], [3, 0.55]]) {
    let lana = { ...crearLana(nivel, { x: 0, y: 0 }), estado: 'persigue' }
    const objetivo = { x: 10000, y: 0 }
    lana = avanzarLana(lana, objetivo, 'bota', 0.05, { velocidadProtagonista: 400 })
    assert.equal(lana.x, 400 * proporcion * 0.05)
    lana = { ...lana, reloj: 3.94 }
    lana = avanzarLana(lana, objetivo, 'bota', 0.05)
    assert.equal(lana.estado, 'persigue')
    lana = avanzarLana(lana, objetivo, 'bota', 0.05)
    assert.equal(lana.estado, 'descansa')
    assert.equal(lana.capturo, false)
  }
})

test('tras tres prendas Lana duerme sin seguir ni perseguir y despierta en el siguiente nivel', () => {
  for (const nivel of [2, 3]) {
    let lana = crearLana(nivel, { x: 0, y: 0 })
    for (let captura = 1; captura <= 3; captura++) {
      lana = { ...lana, estado: 'persigue', esperaTrasCaptura: 0 }
      lana = avanzarLana(lana, { x: lana.x + 10, y: lana.y }, 'manga', 0.05)
      assert.equal(lana.capturo, true)
      assert.equal(lana.capturas, captura)
    }
    const posicion = { x: lana.x, y: lana.y }
    lana = avanzarLana(lana, { x: 800, y: 800 }, 'bota', 0.05)
    assert.equal(lana.durmio, true)
    for (let i = 0; i < 200; i++) {
      lana = avanzarLana(lana, { x: 800, y: 800 }, i % 2 ? null : 'bota', 0.05)
      assert.equal(lana.estado, 'descansa')
      assert.equal(lana.dormida, true)
      assert.equal(lana.durmio, false)
      assert.equal(lana.capturo, false)
      assert.equal(lana.alerto, false)
      assert.equal(lana.x, posicion.x)
      assert.equal(lana.y, posicion.y)
    }
    const despierta = crearLana(3, lana)
    assert.equal(despierta.capturas, 0)
    assert.equal(despierta.dormida, false)
    assert.equal(avanzarLana(despierta, { x: lana.x + 100, y: lana.y }, 'bota', 0.05).estado, 'aviso')
  }
})
