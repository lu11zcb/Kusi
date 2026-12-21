import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { quitarFondo, prepararPiezaPortatil } from '../../kit/herramientas/quitar_fondo.mjs'
import { motorDeRecorte } from '../../kit/herramientas/preparar_pieza.mjs'
import { comprobarPieza } from '../../kit/herramientas/comprobar_pieza.mjs'
import { guardarPng } from '../../kit/herramientas/animaciones/png_rgba.mjs'

const TINTA = [75, 33, 14]
const NARANJA = [240, 120, 48]
const BLANCO = [255, 255, 255]

// Un lienzo blanco como el que entrega la herramienta de imágenes. «pintar» recibe la distancia
// al centro de cada figura y devuelve un color o null (fondo). El borde de afuera se suaviza
// mezclando la tinta con el blanco, como en un dibujo real.
function lienzo(lado, figuras) {
  const datos = Buffer.alloc(lado * lado * 4, 255)
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    for (const { cx, cy, pintar } of figuras) {
      const color = pintar(Math.hypot(x - cx, y - cy), x - cx, y - cy)
      if (color) { datos.set([...color, 255], (y * lado + x) * 4); break }
    }
  }
  return { ancho: lado, alto: lado, datos }
}
const alfa = ({ ancho, datos }, x, y) => datos[(y * ancho + x) * 4 + 3]
const mezclar = (a, b, t) => a.map((valor, c) => Math.round(valor * (1 - t) + b[c] * t))

// Un círculo con contorno de tinta y borde suave; «relleno» decide el color de adentro.
const circulo = (radio, relleno = () => NARANJA, contorno = 12) => (d, dx, dy) => {
  if (d > radio + 1) return null
  if (d > radio) return mezclar(TINTA, BLANCO, d - radio)
  if (d > radio - contorno) return TINTA
  return relleno(d, dx, dy)
}

test('quita el blanco del hueco y deja las partes blancas de la figura', () => {
  // Una dona: el hueco del centro muestra el fondo y lo rodea el contorno.
  const dona = circulo(200, (d) => d < 70 ? BLANCO : d < 82 ? TINTA : NARANJA)
  // Una figura con una panza blanca rodeada de naranja (sin contorno): es parte del dibujo.
  const panza = circulo(200, (d) => d < 90 ? BLANCO : NARANJA)
  const imagen = lienzo(900, [{ cx: 250, cy: 450, pintar: dona }, { cx: 680, cy: 450, pintar: panza }])
  const { datos } = quitarFondo(imagen)
  const resultado = { ...imagen, datos }
  assert.equal(alfa(resultado, 5, 5), 0, 'el fondo de afuera se quita')
  assert.equal(alfa(resultado, 250, 450), 0, 'el hueco de la dona se quita')
  assert.equal(alfa(resultado, 250 + 140, 450), 255, 'la dona se queda')
  assert.equal(alfa(resultado, 680, 450), 255, 'la panza blanca se queda')
})

test('un corte angosto del contorno no deja entrar al fondo', () => {
  // El contorno tiene un corte de 3 px (como donde lo cruza un bigote) y adentro es crema claro.
  const crema = [246, 240, 232]
  const cortado = (d, dx, dy) => {
    const color = circulo(220, () => crema)(d, dx, dy)
    if (color && Math.abs(dy) <= 1 && dx < -180) return [236, 236, 236]
    return color
  }
  const imagen = lienzo(600, [{ cx: 300, cy: 300, pintar: cortado }])
  const resultado = { ...imagen, datos: quitarFondo(imagen).datos }
  assert.equal(alfa(resultado, 300, 300), 255, 'el centro crema se queda')
  assert.equal(alfa(resultado, 140, 300), 255, 'junto al corte, adentro, también')
})

test('borra las chispitas sueltas y cuenta una sola figura', () => {
  const imagen = lienzo(600, [
    { cx: 300, cy: 320, pintar: circulo(200) },
    { cx: 40, cy: 40, pintar: (d) => d <= 6 ? TINTA : null },
  ])
  const { datos, instancias } = quitarFondo(imagen)
  assert.equal(alfa({ ...imagen, datos }, 40, 40), 0)
  assert.equal(instancias, 1)
})

test('la pieza portátil queda en 256 × 256, con borde oscuro y sin halo, y pasa el filtro', async (t) => {
  const carpeta = await mkdtemp(path.join(tmpdir(), 'kusi-quitar-fondo-'))
  t.after(() => rm(carpeta, { recursive: true, force: true }))
  guardarPng(path.join(carpeta, 'original.png'), lienzo(800, [{ cx: 400, cy: 400, pintar: circulo(300, () => NARANJA, 20) }]))
  const informe = await prepararPiezaPortatil(path.join(carpeta, 'original.png'), path.join(carpeta, 'pieza.png'))
  assert.deepEqual(informe, { tipo: 'objeto', lado_mayor: 200, instancias: 1 })
  const filtro = comprobarPieza(path.join(carpeta, 'pieza.png'))
  assert.equal(filtro.pasa, true, filtro.respuestas.filter((r) => !r.si).map((r) => r.motivo).join(' | '))

  const figura = await prepararPiezaPortatil(path.join(carpeta, 'original.png'), path.join(carpeta, 'figura-prueba.png'), { figura: true })
  assert.equal(figura.lado_mayor, 704)
  assert.equal(comprobarPieza(path.join(carpeta, 'figura-prueba.png'), { figura: true }).pasa, true)

  const recorte = await prepararPiezaPortatil(path.join(carpeta, 'original.png'), path.join(carpeta, 'recorte.png'), { recorte: true })
  assert.equal(recorte.tipo, 'recorte')
  assert.ok(Math.abs(recorte.ancho - 603) <= 2 && Math.abs(recorte.alto - 603) <= 2, recorte.ancho + ' × ' + recorte.alto)
})

test('la herramienta portátil es la de siempre; la de macOS solo se usa si se pide en macOS', () => {
  assert.equal(motorDeRecorte({}, 'linux'), 'portatil')
  assert.equal(motorDeRecorte({}, 'win32'), 'portatil')
  assert.equal(motorDeRecorte({}, 'darwin'), 'portatil')
  assert.equal(motorDeRecorte({ TALLER_RECORTE: 'macos' }, 'darwin'), 'macos')
  assert.equal(motorDeRecorte({ TALLER_RECORTE: 'macos' }, 'linux'), 'portatil')
})
