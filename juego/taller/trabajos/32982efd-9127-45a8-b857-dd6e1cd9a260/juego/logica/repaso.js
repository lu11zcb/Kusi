import { PARTES, ZONAS, parteDeZona } from '../datos/partes.js'
import { FRASES } from './fases.js'

export const INICIO_REPASO = '¡Antes de bailar, un repaso!'
export const CIERRE_REPASO = '¡Muy bien! ¡A bailar!'

const PREGUNTAS = {
  cabeza: 'Toca la parte que protege el cerebro.',
  tronco: 'Toca la parte que une el cuerpo.',
  coger: 'Toca una parte que sirve para coger.',
  caminar: 'Toca una parte que sirve para caminar.',
}
const ACIERTOS = {
  cabeza: FRASES.descubrir.sombrero,
  tronco: FRASES.descubrir.poncho,
  brazos: FRASES.descubrir.manga,
  manos: '¡Sí! Las manos sirven para coger.',
  piernas: '¡Sí! Las piernas sirven para caminar.',
  pies: '¡Sí! Los pies sirven para caminar.',
}
const SINGULAR = {
  cabeza: 'la cabeza', tronco: 'el tronco', brazos: 'el brazo',
  manos: 'la mano', piernas: 'la pierna', pies: 'el pie',
}
const corregir = (parte) => (SINGULAR[parte].startsWith('la ') ? 'Esa es ' : 'Ese es ') + SINGULAR[parte] + '. Prueba otra.'
const revelar = (parte) => 'Es esta: ' + SINGULAR[parte] + '.'

export function frasesDeRepaso() {
  return [
    INICIO_REPASO, CIERRE_REPASO, ...Object.values(PREGUNTAS), ...Object.values(ACIERTOS),
    ...PARTES.map(({ id }) => corregir(id)), ...PARTES.map(({ id }) => revelar(id)),
  ]
}

export function crearRepaso(azar = Math.random) {
  const grupos = [azar() < 0.5 ? 'cabeza' : 'tronco', 'coger', 'caminar']
  for (let i = grupos.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    const grupo = grupos[i]
    grupos[i] = grupos[j]
    grupos[j] = grupo
  }
  return { grupos, indice: 0, intentos: 0 }
}

export function preguntaActual(estado) {
  const grupo = estado.grupos[estado.indice]
  if (!grupo) return null
  const partes = PARTES.filter((parte) => parte.grupo === grupo).map((parte) => parte.id)
  const zonas = Object.keys(ZONAS).filter((zona) => partes.includes(ZONAS[zona]))
  return { pregunta: PREGUNTAS[grupo], zonas }
}

export function contestarRepaso(estado, zona) {
  const actual = preguntaActual(estado)
  const parte = parteDeZona(zona)
  if (!actual || !parte) return null
  const correcto = actual.zonas.includes(zona)
  // El docente recibe el primer toque. Los demás sirven para practicar.
  const aviso = estado.intentos === 0
    ? { nivel: 3, reto: 'Repaso · ' + actual.pregunta, respuesta: parte.id, correcto }
    : null
  const revelada = !correcto && estado.intentos === 1 ? actual.zonas[0] : null
  const avanza = correcto || !!revelada
  const frase = correcto ? ACIERTOS[parte.id] : revelada ? revelar(ZONAS[revelada]) : corregir(parte.id)
  return {
    estado: { ...estado, indice: estado.indice + Number(avanza), intentos: avanza ? 0 : 1 },
    aviso, frase, correcto, revelada, avanza,
  }
}
