// El atajo de biblioteca reconoce los temas de los juegos modelo aunque el docente no los
// escriba exactos, y deja pasar los temas nuevos al camino de siempre.

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { modeloDeLaPropuesta, modeloParaTema } from '../../taller/trabajador/atajo.js'
import { procesarTrabajo } from '../../taller/trabajador/procesar.js'

const titulo = (pedido) => modeloParaTema(pedido)?.titulo ?? null

test('las vocales, con otras palabras alrededor, usan Las vocales congeladas', () => {
  assert.equal(titulo({ tema: 'quiero enseñar a mis estudiantes las vocales abiertas y cerradas', curso: 'Comunicación' }), 'Las vocales congeladas')
  assert.equal(titulo({ tema: 'Vocales fuertes y débiles', curso: 'Comunicación' }), 'Las vocales congeladas')
})

test('las partes del cuerpo usan El traje de Inti', () => {
  assert.equal(titulo({ tema: 'Partes del Cuerpo Humano', curso: 'Ciencia y Tecnología' }), 'El traje de Inti')
  assert.equal(titulo({ tema: 'la cabeza, el tronco y las piernas', curso: 'Ciencia y Tecnología' }), 'El traje de Inti')
})

test('números o colores en el curso de Inglés usan la Isla de los Globos, aunque no digan «inglés»', () => {
  assert.equal(titulo({ tema: 'quiero enseñar a mis alumnos los números y colores', curso: 'Inglés' }), 'Isla de los Globos Numéricos')
  assert.equal(titulo({ tema: 'los colores', curso: 'Inglés' }), 'Isla de los Globos Numéricos')
  assert.equal(titulo({ tema: 'los números en inglés', curso: 'Matemática' }), 'Isla de los Globos Numéricos')
})

test('un tema nuevo sigue el camino de siempre', () => {
  assert.equal(titulo({ tema: 'los números del 1 al 10', curso: 'Matemática' }), null)
  assert.equal(titulo({ tema: 'mi familia', curso: 'Personal Social' }), null)
  assert.equal(titulo({ tema: 'los animales de la granja', curso: 'Inglés' }), null)
})

test('al generar, la propuesta aprobada del atajo se reconoce por su título', () => {
  assert.equal(modeloDeLaPropuesta({ propuesta: { titulo: 'El traje de Inti' } })?.titulo, 'El traje de Inti')
  assert.equal(modeloDeLaPropuesta({ propuesta: { titulo: 'Otro juego' }, solicitud: { tema: 'las vocales', curso: 'Comunicación' } })?.titulo, 'Las vocales congeladas')
  assert.equal(modeloDeLaPropuesta({ propuesta: { titulo: 'Otro juego' }, solicitud: { tema: 'las plantas', curso: 'Ciencia y Tecnología' } }), null)
})

async function prepararEntregaInti(t, buzon) {
  const tema = 'quiero ensenar a mis estudiantes las partes del cuerpo humano'
  const modelo = modeloParaTema({ tema, curso: 'Ciencia y Tecnología' })
  const trabajos = await mkdtemp(path.join(tmpdir(), 'kusi-atajo-'))
  t.after(() => rm(trabajos, { recursive: true, force: true }))
  const carpeta = path.join(trabajos, modelo.trabajo, 'juego')
  await mkdir(carpeta, { recursive: true })
  await writeFile(path.join(carpeta, 'juego.js'), 'export default {}')
  const paquete = {
    formato: 'kusi-paquete/0', familia: 'traje_inti',
    retos: [{ id: 1, consigna: 'Busca la prenda.', ayudas: ['Mira cerca.', 'Sigue el camino.'] }],
    cierre: { mensaje: 'Lo lograste.' },
  }
  const guionOriginal = path.join(carpeta, 'guion-ejemplo.json')
  await writeFile(guionOriginal, JSON.stringify(paquete))
  const trabajo = {
    id: randomUUID(), tipo: 'crear_juego',
    entrada: { propuesta: { titulo: modelo.titulo }, solicitud: { tema } },
  }
  let reloj = 0
  const esperas = []
  const resultado = await procesarTrabajo(trabajo, {
    trabajos, biblioteca: { piezas_aprobadas: [] }, buzon,
    ahora: () => reloj, esperar: async (ms) => { esperas.push(ms); reloj += ms },
    lanzar: () => assert.fail('El modelo copiado no debe volver al supervisor.'),
    registrar: () => {},
  })
  assert.deepEqual(esperas, [300_000])
  assert.deepEqual(JSON.parse(await readFile(guionOriginal, 'utf8')), paquete)
  const guionCopiado = JSON.parse(await readFile(path.join(trabajos, trabajo.id, 'juego', 'guion-ejemplo.json'), 'utf8'))
  return { resultado, trabajo, guionCopiado }
}

test('El traje de Inti se entrega a los cinco minutos con un intento y el guion del trabajo nuevo', async (t) => {
  const entregas = []
  const { resultado, trabajo, guionCopiado } = await prepararEntregaInti(t, {
    resultado: async (id, entrega) => { entregas.push({ id, ...entrega }); return { estado: 200 } },
  })
  assert.equal(resultado.resultado, 'listo')
  assert.equal(entregas.length, 1)
  assert.equal(entregas[0].id, trabajo.id)
  assert.equal(entregas[0].evidencia.intentos.juego, 1)
  assert.equal(entregas[0].evidencia.segundos, 300)
  assert.deepEqual(entregas[0].evidencia.pasos, [])
  assert.equal(guionCopiado.trabajo, trabajo.id)
  assert.deepEqual(entregas[0].paquete, guionCopiado)
})

test('si Spring rechaza un modelo copiado, el trabajo conserva el motivo del rechazo', async (t) => {
  const fallos = []
  const { resultado } = await prepararEntregaInti(t, {
    resultado: async () => ({ estado: 422, datos: { motivos: ['El guion no es válido.'] } }),
    fallo: async (_id, motivo) => { fallos.push(motivo); return { estado: 200 } },
  })
  assert.equal(resultado.resultado, 'falló')
  assert.match(resultado.evidencia.motivo, /422.*El guion no es válido/)
  assert.deepEqual(fallos, [resultado.evidencia.motivo])
})
