import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PARTES,ZONAS,parteDeZona,parteDePrenda,partesDelGrupo,partesDelNivel } from '../datos/partes.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { revisarPartes } from '#kit/reproductor/logica/partesDeFigura.js'
import { evaluarPuesta,evaluarPedido,crearDetencion,avanzarDetencion } from '../logica/vestir.js'
import { crearNivel,encontrarPrenda,ponerPrenda,estrellas,FRASES,retoActual } from '../logica/fases.js'
import { crearViento,avanzarViento,avisaViento,soplaViento,empujeDelViento } from '../logica/viento.js'
import { crearLana,avanzarLana,quitarPrenda } from '../logica/lana.js'
import { validarTraje } from '../datos/validarTraje.js'
const zona = (id) => Object.keys(ZONAS).find((z) => ZONAS[z] === id)
test('una sola vuelta termina cada nivel y avisa cada intento', () => {
 let anteriores = []
 for (let nivel=1;nivel<=3;nivel++) {
  let e = crearNivel(nivel,anteriores)
  for (const [i,p] of partesDelNivel(nivel).entries()) {
   const encontrado = encontrarPrenda(e,p.prenda)
   assert.equal(encontrado.frase,FRASES.encontrar[p.prenda])
   e = encontrado.estado
   const otra = PARTES.find((otra) => otra.id !== p.id)
   const intento = ponerPrenda(e,p.prenda,zona(otra.id))
   assert.equal(intento.estado,e)
   assert.deepEqual(intento.aviso,{tipo:'accion',nivel,reto:retoActual(e),respuesta:p.prenda + ' → ' + otra.id,correcto:false})
   const puesto = ponerPrenda(e,p.prenda,zona(p.id))
   assert.deepEqual(puesto.aviso,{tipo:'accion',nivel,reto:'Nivel ' + nivel + ' · Vestir a Inti',respuesta:p.prenda + ' → ' + p.id,correcto:true})
   assert.equal(puesto.frase,FRASES.descubrir[p.prenda])
   e = puesto.estado
   assert.equal(e.fase,i === 0 ? 'descubrir' : 'terminado')
  }
  anteriores = e.puestas
 }
 assert.deepEqual([0,1,2,3,4].map(estrellas),[3,3,2,2,1])
})

test('las seis prendas tienen una indicación al encontrarlas y al abrir el probador', () => {
 for (const p of PARTES) for (const grupo of [FRASES.encontrar,FRASES.dondeVa]) {
  assert.equal(typeof grupo[p.prenda],'string')
  assert.ok(grupo[p.prenda].length <= 60)
 }
})
