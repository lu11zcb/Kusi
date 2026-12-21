import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PARTES,ZONAS,parteDeZona,parteDePrenda,partesDelGrupo,partesDelNivel } from '../datos/partes.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { revisarPartes } from '#kit/reproductor/logica/partesDeFigura.js'
import { evaluarPuesta,evaluarPedido,crearDetencion,avanzarDetencion } from '../logica/vestir.js'
import { crearNivel,encontrarPrenda,ponerPrenda,marcador,estrellas,FRASES,retoActual } from '../logica/fases.js'
import { crearViento,avanzarViento,avisaViento,soplaViento,empujeDelViento,quitarPrendaPorViento } from '../logica/viento.js'
import { crearLana,avanzarLana,quitarPrenda } from '../logica/lana.js'
import { validarTraje } from '../datos/validarTraje.js'
const zona = (id) => Object.keys(ZONAS).find((z) => ZONAS[z] === id)
test('viento avisa, sopla y tiene refugio', () => {
 let v = crearViento(1,1); v = avanzarViento(v,v.restante); assert.ok(avisaViento(v)); v = avanzarViento(v,1.5); assert.ok(soplaViento(v)); assert.equal(Math.abs(empujeDelViento(v,{x:500,y:500}).x),80)
 assert.equal(empujeDelViento(v,{x:500+v.direccion*50,y:500},[{x:500,y:500}]).x,0)
 v = avanzarViento(v,2); assert.equal(soplaViento(v),false); assert.ok(crearViento(3).fuerza > crearViento(1).fuerza)
})

test('el refugio protege a sotavento y no a barlovento', () => {
 const viento = { ...crearViento(1), fase: 'rafaga', direccion: 1 }
 const refugios = [{ x: 100, y: 100, ancho: 100, alto: 100 }]
 assert.equal(empujeDelViento(viento, { x: 250, y: 150 }, refugios).x, 0)
 assert.equal(empujeDelViento(viento, { x: 50, y: 150 }, refugios).x, 80)
})


test('la intensidad avisa, crece en la ráfaga y decae sin saltos', () => {
  let viento = crearViento(1)
  viento = avanzarViento(viento, viento.restante)
  assert.equal(viento.intensidad, 0)
  viento = avanzarViento(viento, 1.5)
  assert.ok(viento.intensidad > 0.43 && viento.intensidad <= 0.45)
  viento = avanzarViento(viento, 0.4)
  assert.ok(viento.intensidad > 0.97 && viento.intensidad <= 1)
  viento = avanzarViento(viento, 1.6)
  assert.equal(viento.fase, 'espera')
  assert.ok(viento.intensidad > 0.99)
  const direccion = viento.direccion
  const inicio = viento.intensidad
  viento = avanzarViento(viento, 0.05)
  assert.ok(viento.intensidad < inicio && viento.intensidad > 0.8)
  viento = avanzarViento(viento, 1.15)
  assert.ok(viento.intensidad < 0.05 && viento.intensidad >= 0)
  assert.equal(viento.direccion, direccion)
})

test('la ráfaga devuelve una prenda puesta del nivel sin alterar las estrellas', () => {
  const inicial = crearNivel(2, ['sombrero', 'poncho'])
  const viento = { ...crearViento(2), fase: 'rafaga' }
  assert.equal(quitarPrendaPorViento(inicial, viento), null)

  const encontrada = encontrarPrenda(inicial, 'manga').estado
  const puesta = ponerPrenda(encontrada, 'manga', 'brazo_izquierdo').estado
  assert.equal(quitarPrendaPorViento(puesta, { ...viento, fase: 'aviso' }), null)
  assert.equal(marcador(puesta), '1/2')
  const perdida = quitarPrendaPorViento(puesta, viento)
  assert.equal(perdida.prenda, 'manga')
  assert.deepEqual(puesta.puestas, ['sombrero', 'poncho', 'manga'])
  assert.deepEqual(perdida.estado.puestas, ['sombrero', 'poncho'])
  assert.deepEqual(perdida.estado.encontradas, ['manga'])
  assert.equal(perdida.estado.quitadas, puesta.quitadas)
  assert.equal(marcador(perdida.estado), '0/2')

  const recuperada = ponerPrenda(perdida.estado, 'manga', 'brazo_derecho').estado
  assert.equal(marcador(recuperada), '1/2')
  assert.equal(quitarPrendaPorViento(recuperada, viento), null)
  const siguiente = encontrarPrenda(crearNivel(3, recuperada.puestas), 'bota').estado
  const botaPuesta = ponerPrenda(siguiente, 'bota', 'pie_derecho').estado
  assert.equal(quitarPrendaPorViento(botaPuesta, viento).prenda, 'bota')
})

test('la última prenda completa el nivel aunque sople una ráfaga', () => {
  let estado = crearNivel(1)
  estado = ponerPrenda(encontrarPrenda(estado, 'sombrero').estado, 'sombrero', 'cabeza').estado
  estado = ponerPrenda(encontrarPrenda(estado, 'poncho').estado, 'poncho', 'tronco').estado
  const viento = { ...crearViento(1), fase: 'rafaga' }
  assert.equal(estado.fase, 'terminado')
  assert.equal(marcador(estado), '2/2')
  assert.equal(quitarPrendaPorViento(estado, viento), null)
  assert.equal(quitarPrendaPorViento({ ...estado, fase: 'descubrir' }, viento), null)
})
