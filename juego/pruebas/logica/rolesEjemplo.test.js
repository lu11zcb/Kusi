import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { armarComando, leerAgentes, leerRoles } from '../../taller/trabajador/roles.js'
import { AVISO_REVISOR, armarRevisorToml, cadenaToml } from '../../taller/preparar_revisor.mjs'

// El ejemplo de roles que copia quien clona el proyecto (taller/roles.ejemplo.json) y el script
// que prepara al revisor. No se lanza ningún programa: solo se revisa que el ejemplo se lea, que
// cada marcador tenga valor y que no lleve datos de una máquina en particular.

const TALLER = fileURLToPath(new URL('../../taller/', import.meta.url))
const EJEMPLO = path.join(TALLER, 'roles.ejemplo.json')
const ROLES = ['supervisor', 'programador', 'dibujante', 'proponedor', 'sabio']
const VALORES = {
  pedido: 'Pedido de prueba.', instrucciones: 'Instrucciones de prueba.', agentes: '{}',
  carpeta: '/tmp/trabajo', juego: '/tmp/juego', raiz: '/tmp', temporal: '/tmp/temporal',
}

test('el ejemplo se lee como un archivo de roles y trae los cinco roles con su programa', async () => {
  const roles = await leerRoles(EJEMPLO)
  for (const rol of ROLES) {
    assert.equal(typeof roles[rol]?.programa, 'string', 'Falta el programa de «' + rol + '».')
    assert.ok(Array.isArray(roles[rol].argumentos), 'Faltan los argumentos de «' + rol + '».')
  }
})

test('cada rol del ejemplo arma su comando sin marcadores pendientes', async () => {
  const roles = await leerRoles(EJEMPLO)
  for (const rol of ROLES) {
    const comando = armarComando(roles[rol], VALORES)
    const todo = [comando.programa, ...comando.argumentos].join(' ')
    assert.doesNotMatch(todo, /\{[a-z_]+\}/, 'Quedó un marcador sin reemplazar en «' + rol + '».')
  }
})

test('el ejemplo no lleva rutas ni datos de una máquina en particular', async () => {
  const texto = await readFile(EJEMPLO, 'utf8')
  assert.doesNotMatch(texto, /\/Users\/|\/home\/|[A-Z]:\\\\/)
  assert.match(texto, /\{juego\}\/taller\/\.local\/revisor\.toml/)
})

test('cada rol del ejemplo tiene sus instrucciones en taller/agentes/', async () => {
  const agentes = await leerAgentes()
  for (const rol of ROLES) assert.ok(agentes[rol], 'No hay instrucciones para «' + rol + '».')
  assert.ok(agentes.revisor, 'No hay instrucciones para el revisor.')
})

test('el revisor lleva sus instrucciones, desde dónde parten sus enlaces y el aviso de seguridad', async () => {
  const { revisor } = await leerAgentes()
  const toml = armarRevisorToml({ instrucciones: revisor.instrucciones })
  const instrucciones = JSON.parse(toml.split('\n').find((linea) => linea.startsWith('developer_instructions = ')).slice(25))
  assert.match(instrucciones, /^# Revisor\n/)
  assert.doesNotMatch(instrucciones, /^---\nrol:/)
  assert.match(instrucciones, /sus enlaces relativos parten de esa carpeta/)
  assert.ok(instrucciones.endsWith(AVISO_REVISOR + '\n'))
})

test('el texto pasa a TOML con comillas, saltos de línea y caracteres especiales escapados', () => {
  assert.equal(cadenaToml('Dice "hola"\ny se va\\'), '"Dice \\"hola\\"\\ny se va\\\\"')
  assert.equal(cadenaToml('a\u007fb'), '"a\\u007Fb"')
  const toml = armarRevisorToml({ instrucciones: '# Revisor', modelo: 'modelo-x', esfuerzo: 'medium' })
  assert.equal(toml, 'model = "modelo-x"\nmodel_reasoning_effort = "medium"\n' +
    'developer_instructions = ' + JSON.stringify('# Revisor\n' + AVISO_REVISOR + '\n') + '\n')
})

test('el script crea el archivo del revisor y no reemplaza uno que ya existe sin --forzar', async () => {
  const carpeta = await mkdtemp(path.join(tmpdir(), 'kusi-revisor-'))
  try {
    const salida = path.join(carpeta, 'revisor.toml')
    const correr = (...extra) => promisify(execFile)(process.execPath,
      [path.join(TALLER, 'preparar_revisor.mjs'), '--salida', salida, ...extra])
    await correr('--modelo', 'modelo-x')
    const primero = await readFile(salida, 'utf8')
    assert.match(primero, /^model = "modelo-x"\n/)
    assert.match(primero, /developer_instructions = "# Revisor\\n/)
    const { stdout } = await correr('--modelo', 'modelo-y')
    assert.match(stdout, /no se cambió/)
    assert.equal(await readFile(salida, 'utf8'), primero)
    await correr('--modelo', 'modelo-y', '--forzar')
    assert.match(await readFile(salida, 'utf8'), /^model = "modelo-y"\n/)
  } finally {
    await rm(carpeta, { recursive: true, force: true })
  }
})
