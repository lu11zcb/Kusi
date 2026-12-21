import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PARTES,parteDeZona,parteDePrenda,partesDelGrupo,partesDelNivel } from '../datos/partes.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { revisarPartes } from '#kit/reproductor/logica/partesDeFigura.js'
import { evaluarPuesta,evaluarPedido,crearDetencion,avanzarDetencion } from '../logica/vestir.js'
import { crearNivel,encontrarPrenda,ponerPrenda,estrellas,FRASES,retoActual } from '../logica/fases.js'
import { crearViento,avanzarViento,avisaViento,soplaViento,empujeDelViento } from '../logica/viento.js'
import { crearLana,avanzarLana,quitarPrenda } from '../logica/lana.js'
import { validarTraje } from '../datos/validarTraje.js'
test('frases y validador', () => {
 const frases = Object.values(FRASES).flatMap((v) => typeof v === 'function' ? [] : typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : Array.isArray(v) ? v : [v]); for (const { prenda } of PARTES) frases.push(FRASES.otraParte(prenda)); for (const f of frases) { assert.ok(f.length <= 90); assert.doesNotMatch(f,/cuy|mal|error|incorrecto|perdiste/i) }
 const guion=JSON.parse(readFileSync(new URL('../guion-ejemplo.json',import.meta.url))); assert.deepEqual(validarTraje(guion),{valido:true,errores:[]})
 assert.equal(validarTraje({...guion,historia:['hola']}).valido,false); assert.equal(validarTraje({...guion,retos:[...guion.retos,guion.retos[0]]}).valido,false)
 const copia=structuredClone(guion); copia.retos[0].ayudas[0]='a'.repeat(91); assert.equal(validarTraje(copia).valido,false)
})


test('palabras completas y páginas adicionales', () => {
 const guion = JSON.parse(readFileSync(new URL('../guion-ejemplo.json', import.meta.url)))
 assert.equal(validarTraje({ ...guion, titulo: 'Un animal normal' }).valido, true)
 assert.equal(validarTraje({ ...guion, titulo: 'Eso está mal' }).valido, false)
 assert.equal(validarTraje({ ...guion, historia: Array(4).fill('Una frase ' + 'larga '.repeat(20) + '.').join(' ') }).valido, false)
})
