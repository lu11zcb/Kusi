import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PARTES,ZONAS,ORDEN_ROPA,PONERSE,parteDeZona,parteDePrenda,partesDelGrupo,partesDelNivel } from '../datos/partes.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { revisarPartes } from '#kit/reproductor/logica/partesDeFigura.js'
import { evaluarPuesta,evaluarPedido,crearDetencion,avanzarDetencion } from '../logica/vestir.js'
import { crearNivel,encontrarPrenda,ponerPrenda,estrellas,FRASES,retoActual } from '../logica/fases.js'
import { crearViento,avanzarViento,avisaViento,soplaViento,empujeDelViento } from '../logica/viento.js'
import { crearLana,avanzarLana,quitarPrenda } from '../logica/lana.js'
import { validarTraje } from '../datos/validarTraje.js'
const zona = (id) => Object.keys(ZONAS).find((z) => ZONAS[z] === id)
test('partes, zonas y prendas', () => {
 assert.equal(PARTES.length,6); assert.deepEqual(revisarPartes(ZONAS_INTI),[])
 for (const p of PARTES) { assert.equal(parteDePrenda(p.prenda),p); assert.ok(partesDelNivel(p.nivel).includes(p)); assert.ok(partesDelGrupo(p.grupo).includes(p)); assert.equal(evaluarPuesta(p.prenda,zona(p.id)).resultado,'acierto') }
 for (const z of Object.keys(ZONAS)) assert.ok(parteDeZona(z))
 assert.equal(evaluarPuesta('sombrero','pie_izquierdo').resultado,'otra_parte'); assert.equal(evaluarPuesta('manzana','cabeza').resultado,'no_es_ropa')
 for (const p of partesDelGrupo('coger')) assert.equal(evaluarPedido({tipo:'funcion',grupo:'coger'},p.prenda,zona(p.id)).correcto,true)
 assert.equal(evaluarPedido({tipo:'funcion',grupo:'coger'},'bota','pie_izquierdo').correcto,false)
})

test('las seis prendas tienen su capa puesta y orden de dibujo', () => {
 const ficha = readFileSync(new URL('../juego.js', import.meta.url), 'utf8')
 const piezas = ficha.match(/piezas:\[([^\]]+)\]/)[1].match(/'([^']+)'/g).map((id) => id.slice(1, -1))
 assert.equal(ORDEN_ROPA.length, 6)
 assert.deepEqual(new Set(ORDEN_ROPA), new Set(PARTES.map((p) => p.prenda)))
 for (const p of PARTES) assert.ok(piezas.includes('puesta-' + p.prenda))
})

test('las seis prendas tienen el desplazamiento y la curva al ponérselas', () => {
 assert.deepEqual(PONERSE, {
   sombrero: { desplazamiento: -70, curva: 'Back.Out' },
   poncho: { desplazamiento: -45, curva: 'Sine.Out' },
   manga: { desplazamiento: 40, curva: 'Sine.Out' },
   guante: { desplazamiento: 30, curva: 'Back.Out' },
   pantalon: { desplazamiento: 80, curva: 'Sine.Out' },
   bota: { desplazamiento: 40, curva: 'Back.Out' },
 })
})
