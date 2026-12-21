// Prepara el subagente revisor que usa el supervisor cuando el taller corre con Codex CLI.
//
// Codex define un subagente con un archivo TOML: su modelo, su esfuerzo y sus instrucciones.
// Este script arma ese archivo con taller/agentes/revisor.md, leído igual que los demás roles
// (sin su cabecera y con la carpeta desde donde parten sus enlaces), más un aviso de seguridad.
// Así las instrucciones del revisor viven en un solo lugar: si cambian, se vuelve a correr.
// roles.ejemplo.json ya apunta al archivo que se crea aquí.
//
// Uso, desde juego/:
//   node taller/preparar_revisor.mjs [--modelo <modelo>] [--esfuerzo <esfuerzo>] [--salida <archivo>] [--forzar]
//
// Por defecto escribe taller/.local/revisor.toml, que no se sube, y no reemplaza uno que ya
// exista salvo con --forzar.

import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { leerAgentes } from './trabajador/roles.js'

const CARPETA_TALLER = path.dirname(fileURLToPath(import.meta.url))
// Los mismos valores que usa el supervisor de roles.ejemplo.json: se cambian con las opciones.
const MODELO_POR_DEFECTO = 'gpt-6.2-sol'
const ESFUERZO_POR_DEFECTO = 'high'

// Lo que el revisor nunca debe hacer, al final de sus instrucciones.
export const AVISO_REVISOR = 'Nunca abras .env, credenciales ni archivos de otras actividades. ' +
  'Escribe solo los informes y capturas de esta revisión en la carpeta del trabajo asignado.'

// Un texto como cadena de TOML. JSON.stringify ya escapa comillas, barras, saltos de línea y
// los demás caracteres de control con las mismas secuencias que acepta TOML; solo falta el
// carácter DEL (U+007F), que TOML no admite sin escapar.
export function cadenaToml(texto) {
  return JSON.stringify(String(texto)).replace(/\u007f/g, '\\u007F')
}

// El contenido completo del archivo del revisor. «instrucciones» es el texto que da leerAgentes.
export function armarRevisorToml({ instrucciones, modelo = MODELO_POR_DEFECTO, esfuerzo = ESFUERZO_POR_DEFECTO }) {
  return 'model = ' + cadenaToml(modelo) + '\n' +
    'model_reasoning_effort = ' + cadenaToml(esfuerzo) + '\n' +
    'developer_instructions = ' + cadenaToml(String(instrucciones).trim() + '\n' + AVISO_REVISOR + '\n') + '\n'
}

async function principal() {
  const { values: opciones } = parseArgs({
    options: {
      modelo: { type: 'string', default: MODELO_POR_DEFECTO },
      esfuerzo: { type: 'string', default: ESFUERZO_POR_DEFECTO },
      salida: { type: 'string', default: path.join(CARPETA_TALLER, '.local', 'revisor.toml') },
      forzar: { type: 'boolean', default: false },
    },
  })
  const salida = path.resolve(opciones.salida)
  if (existsSync(salida) && !opciones.forzar) {
    console.log('Ya existe ' + salida + ': no se cambió. Usa --forzar para reemplazarlo.')
    return
  }
  const revisor = (await leerAgentes()).revisor
  if (!revisor) throw new Error('no se encontró taller/agentes/revisor.md.')
  const instrucciones = revisor.instrucciones
  await mkdir(path.dirname(salida), { recursive: true })
  await writeFile(salida, armarRevisorToml({ instrucciones, modelo: opciones.modelo, esfuerzo: opciones.esfuerzo }))
  console.log('Listo: ' + salida + ' (modelo ' + opciones.modelo + ', esfuerzo ' + opciones.esfuerzo + ').')
}

// Solo corre al llamarlo desde la terminal; las pruebas importan las funciones sin escribir nada.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().catch((error) => {
    console.error('No se pudo preparar el revisor: ' + error.message)
    process.exitCode = 1
  })
}
