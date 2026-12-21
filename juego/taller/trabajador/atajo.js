// Atajo de biblioteca: si el tema del docente es el de un juego modelo (los que el
// equipo hizo junto con el taller), Kusi no inventa otro. La propuesta es la del
// modelo y, al generar, se copia el juego ya hecho (código, dibujos, voz y portada),
// y se entrega a Spring al cumplirse cinco minutos desde que se tomó el trabajo.
//
// El tema no tiene que escribirse exacto: basta con que nombre lo que enseña el juego
// (por ejemplo «las vocales abiertas y cerradas» o «los números» en el curso de Inglés).

import { existsSync } from 'node:fs'
import { access, cp, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

// El Programa curricular del MINEDU, la misma fuente que ya usan las propuestas del taller.
const PROGRAMA = 'Programa curricular de Educación Primaria (MINEDU, 2016)'
const ENLACE_PROGRAMA = 'https://www.minedu.gob.pe/curriculo/pdf/programa-nivel-primaria-ebr.pdf'

// Cada modelo dice qué temas reconoce. «tema» llega sin tildes y en minúsculas.
export const MODELOS = [
  {
    trabajo: '764bce40-9f31-4592-99c7-818886b65cc4',
    titulo: 'Las vocales congeladas',
    reconoce: ({ tema }) => /\bvocal(es)?\b/.test(tema),
    fuentes: [{
      documento: PROGRAMA,
      referencia: ENLACE_PROGRAMA + ' (área Comunicación, competencia «Lee diversos tipos de textos escritos en su lengua materna»)',
      tema: 'Reconocer las vocales y sus sonidos en primer grado.',
    }],
  },
  {
    trabajo: '32982efd-9127-45a8-b857-dd6e1cd9a260',
    titulo: 'El traje de Inti',
    reconoce: ({ tema }) => /\bcuerpo\b/.test(tema) ||
      /\b(cabeza|tronco|brazos?|manos?|piernas?|pies)\b/.test(tema),
    fuentes: [{
      documento: PROGRAMA,
      referencia: ENLACE_PROGRAMA + ' (área Ciencia y Tecnología, competencia «Explica el mundo físico basándose en conocimientos sobre los seres vivos»)',
      tema: 'Nombrar las partes externas del cuerpo humano y para qué sirven.',
    }],
  },
  {
    trabajo: 'd54f2b92-2f0e-4865-bd49-c05a476f113d',
    titulo: 'Isla de los Globos Numéricos',
    // Basta con elegir el curso de Inglés y nombrar números o colores; también vale escribir «inglés» en el tema.
    reconoce: ({ tema, curso }) => (curso.includes('ingles') || /\b(ingles|english)\b/.test(tema)) &&
      /\b(numeros?|colou?res|colou?r|numbers?|contar)\b/.test(tema),
    fuentes: [{
      documento: PROGRAMA,
      referencia: ENLACE_PROGRAMA + ' (área Inglés como lengua extranjera, competencia «Se comunica oralmente en inglés»)',
      tema: 'Escuchar y reconocer los números y los colores en inglés.',
    }],
  },
]

// Sin tildes ni mayúsculas: «Vocales Abiertas» y «vocales abiertas» son el mismo tema.
export function normalizar(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

// El modelo que corresponde a un tema y un curso, o null si el tema es nuevo.
export function modeloParaTema({ tema, curso, objetivo } = {}) {
  const datos = { tema: normalizar([tema, objetivo].filter(Boolean).join(' ')), curso: normalizar(curso) }
  return MODELOS.find((modelo) => modelo.reconoce(datos)) ?? null
}

// El modelo de una propuesta ya aprobada: por su título (así salió del atajo) o, si no, por su tema.
export function modeloDeLaPropuesta(entrada = {}) {
  const titulo = normalizar(entrada.propuesta?.titulo)
  const porTitulo = MODELOS.find((modelo) => normalizar(modelo.titulo) === titulo)
  if (porTitulo) return porTitulo
  const solicitud = entrada.solicitud ?? {}
  return modeloParaTema({ tema: solicitud.tema, curso: solicitud.curso })
}

// La propuesta del modelo, tal como la aprobó el equipo, con su título y sus fuentes.
export async function propuestaDelModelo(modelo, trabajos) {
  const guardado = JSON.parse(await readFile(path.join(trabajos, modelo.trabajo, 'trabajo.json'), 'utf8'))
  return { propuesta: { ...guardado.entrada.propuesta, titulo: modelo.titulo }, fuentes: modelo.fuentes }
}

// Copia el juego del modelo a la carpeta del trabajo nuevo. El guion que nombra a su
// trabajo pasa a nombrar al nuevo.
export async function copiarModelo(modelo, trabajos, carpeta, trabajoNuevo) {
  const origen = path.join(trabajos, modelo.trabajo)
  // La ficha y el guion son obligatorios. Voz y portada pueden faltar en modelos anteriores.
  await access(path.join(origen, 'juego', 'juego.js'))
  const datos = JSON.parse(await readFile(path.join(origen, 'juego', 'guion-ejemplo.json'), 'utf8'))
  const paquete = { ...datos, trabajo: trabajoNuevo }
  for (const parte of ['juego', 'piezas', 'voz', 'portada.png']) {
    if (existsSync(path.join(origen, parte))) await cp(path.join(origen, parte), path.join(carpeta, parte), { recursive: true, force: true })
  }
  await writeFile(path.join(carpeta, 'juego', 'guion-ejemplo.json'), JSON.stringify(paquete, null, 2) + '\n')
  return paquete
}
