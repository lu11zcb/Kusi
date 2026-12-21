// Prepara una pieza nueva: le quita el fondo blanco y la deja con las medidas de la guía de estilo.
// Hay dos herramientas que hacen lo mismo:
//   - portátil (quitar_fondo.mjs): funciona en Windows, Linux y macOS. Es la de siempre.
//   - macos (preparar_pieza.swift, con la visión de macOS): se elige con TALLER_RECORTE=macos.
//     La primera vez se compila en kit/herramientas/.compilado/, que no se sube. Si no hay
//     Swift (faltan las herramientas de línea de comandos de Xcode), se usa la portátil.
//
//   node kit/herramientas/preparar_pieza.mjs <original.png> <pieza.png> [--apoyado | --fondo | --figura]

import { execFile } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { prepararPiezaPortatil } from './quitar_fondo.mjs'

const ejecutar = promisify(execFile)
const CARPETA = path.dirname(fileURLToPath(import.meta.url))
const FUENTE = path.join(CARPETA, 'preparar_pieza.swift')
const PROGRAMA = path.join(CARPETA, '.compilado', 'preparar_pieza')

// Se recompila si cambió el código fuente.
async function compilar() {
  if (existsSync(PROGRAMA) && statSync(PROGRAMA).mtimeMs >= statSync(FUENTE).mtimeMs) return PROGRAMA
  await mkdir(path.dirname(PROGRAMA), { recursive: true })
  await ejecutar('swiftc', ['-O', FUENTE, '-o', PROGRAMA], { timeout: 180_000 })
  return PROGRAMA
}

// Qué herramienta quita el fondo: la portátil, salvo que TALLER_RECORTE pida la de macOS
// (y solo en macOS).
export function motorDeRecorte(entorno = process.env, sistema = process.platform) {
  const pedido = String(entorno.TALLER_RECORTE ?? '').trim().toLowerCase()
  return pedido === 'macos' && sistema === 'darwin' ? 'macos' : 'portatil'
}

// Devuelve lo que informó la herramienta ({ tipo, lado_mayor, instancias, motor }) o lanza un
// error con su motivo (por ejemplo, «No se encontró ninguna figura en la imagen»).
export async function prepararPieza(original, destino, { apoyado = false, fondo = false, figura = false, recorte = false,
  motor = motorDeRecorte() } = {}) {
  const portatil = async () => ({ ...(await prepararPiezaPortatil(original, destino, { apoyado, fondo, figura, recorte })), motor: 'portatil' })
  if (motor !== 'macos') return portatil()
  let programa
  try {
    programa = await compilar()
  } catch {
    return portatil()
  }
  const opciones = recorte ? ['--recorte'] : fondo ? ['--fondo'] : figura ? ['--figura'] : apoyado ? ['--apoyado'] : []
  try {
    const { stdout } = await ejecutar(programa, [original, destino, ...opciones], { timeout: 60_000 })
    return { ...JSON.parse(stdout.trim().split('\n').at(-1)), motor: 'macos' }
  } catch (error) {
    throw new Error(String(error.stderr || error.message).trim())
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [original, destino] = process.argv.slice(2)
  if (!original || !destino) {
    console.error('Uso: node kit/herramientas/preparar_pieza.mjs <original.png> <pieza.png> [--apoyado | --fondo | --figura]')
    process.exit(2)
  }
  try {
    console.log(JSON.stringify(await prepararPieza(original, destino, {
      apoyado: process.argv.includes('--apoyado'), fondo: process.argv.includes('--fondo'), figura: process.argv.includes('--figura'),
    })))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
