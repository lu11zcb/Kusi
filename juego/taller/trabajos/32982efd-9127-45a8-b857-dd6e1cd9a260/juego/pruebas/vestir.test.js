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
test('detención y paso', () => {
 let d = avanzarDetencion(crearDetencion(),{zona:'cabeza',velocidad:0,segundos:0.3}); assert.equal(d.detectada,null)
 d = avanzarDetencion(d,{zona:'cabeza',velocidad:0,segundos:0.2}); assert.equal(d.detectada,'cabeza')
 d = avanzarDetencion(d,{zona:'tronco',velocidad:100,segundos:1}); assert.equal(d.detectada,null)
})
