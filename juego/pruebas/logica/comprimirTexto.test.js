import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Duplex } from 'node:stream'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'

// Pasa la petición por Vite y captura la respuesta HTTP sin abrir un puerto. El cuerpo queda en bytes: puede venir
// comprimido.
async function pedir(servidor, ruta, encabezados = {}) {
  const partes = []
  const conexion = new Duplex({
    read() {},
    write(parte, _codificacion, terminar) {
      partes.push(parte)
      terminar()
    },
  })
  const peticion = new IncomingMessage(conexion)
  Object.assign(peticion, {
    method: 'GET',
    url: '/' + ruta,
    headers: { host: 'localhost', accept: '*/*', ...encabezados },
  })
  const respuesta = new ServerResponse(peticion)
  respuesta.assignSocket(conexion)
  const fin = once(respuesta, 'finish')
  servidor.middlewares(peticion, respuesta)
  await fin
  const todo = Buffer.concat(partes)
  const corte = todo.indexOf('\r\n\r\n')
  return {
    estado: respuesta.statusCode,
    codificacion: respuesta.getHeader('content-encoding'),
    huella: respuesta.getHeader('etag'),
    cuerpo: todo.subarray(corte + 4),
  }
}

test('el servidor del juego comprime el código para el túnel y deja igual los dibujos', async (t) => {
  const raiz = await mkdtemp(path.join(tmpdir(), 'kusi-comprimir-'))
  let servidor
  t.after(async () => {
    await servidor?.close()
    await rm(raiz, { recursive: true, force: true })
  })
  // Un código que se repite mucho, como Phaser: comprimido debe pesar mucho menos.
  const codigo = 'export const frases = [' + Array.from({ length: 400 }, (_, i) => "'frase " + i + "'").join(', ') + ']\n'
  await writeFile(path.join(raiz, 'grande.js'), codigo)
  await writeFile(path.join(raiz, 'dibujo.png'), Buffer.alloc(4096, 7))
  servidor = await createServer({
    root: raiz,
    configFile: fileURLToPath(new URL('../../vite.config.js', import.meta.url)),
    publicDir: false,
    cacheDir: path.join(raiz, '.vite'),
    server: { middlewareMode: true, watch: null, ws: false },
  })

  const comprimido = await pedir(servidor, 'grande.js', { 'accept-encoding': 'gzip, deflate, br' })
  assert.equal(comprimido.estado, 200)
  assert.equal(comprimido.codificacion, 'gzip')
  const descomprimido = gunzipSync(comprimido.cuerpo).toString('utf8')
  assert.ok(descomprimido.includes("'frase 399'"))
  assert.ok(comprimido.cuerpo.length < descomprimido.length / 3)

  // La segunda vez sale de lo guardado y es idéntica.
  const otraVez = await pedir(servidor, 'grande.js', { 'accept-encoding': 'gzip' })
  assert.deepEqual(otraVez.cuerpo, comprimido.cuerpo)

  // Quien no acepta gzip recibe el código tal cual.
  const sinGzip = await pedir(servidor, 'grande.js')
  assert.equal(sinGzip.codificacion, undefined)
  assert.ok(sinGzip.cuerpo.toString('utf8').includes("'frase 399'"))

  // Con la misma huella, Vite responde 304 sin cuerpo y no hay nada que comprimir.
  const igual = await pedir(servidor, 'grande.js', { 'accept-encoding': 'gzip', 'if-none-match': comprimido.huella })
  assert.equal(igual.estado, 304)
  assert.equal(igual.codificacion, undefined)

  // Los dibujos ya vienen comprimidos y llegan sin tocar.
  const dibujo = await pedir(servidor, 'dibujo.png', { 'accept-encoding': 'gzip' })
  assert.equal(dibujo.estado, 200)
  assert.equal(dibujo.codificacion, undefined)
  assert.deepEqual(dibujo.cuerpo, Buffer.alloc(4096, 7))
})
