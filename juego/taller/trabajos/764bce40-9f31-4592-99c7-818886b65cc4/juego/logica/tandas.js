import { ESCENARIO } from '../datos/escenario.js'
import { NIVELES, siguienteTanda } from './niveles.js'

export const PAUSA_TANDA = 600
const DEMORAS = [0, 850, 1700, 2800]
const ALTURAS = [300, 260, 210, 320]
const CAIDAS = [495, 530, 570, 630]
const CANTORES = [0, 1, 2, 2]
const CAIDAS_REPASO = [435, 550, 670]
const DEMORAS_REPASO = [0, 500, 1000]

// El último cantor vuelve a cantar cuando su primera letra ya va por delante.
// Los arcos dejan margen para que el viento pueda moverlos sin juntarlos.
export function entradasDeTanda(estado, azar) {
  const { letras } = siguienteTanda(estado, azar)
  return entradasDeLetras(estado, letras)
}

export function entradasDeLetras(estado, letras) {
  const descubrir = estado.fase === 'descubrir'
  const repaso = estado.fase === 'repaso'
  return letras.map((vocal, orden) => ({
    vocal,
    // Las letras ya se barajaron: el cantor depende solo del turno de salida.
    cantor: CANTORES[orden],
    demora: (repaso ? DEMORAS_REPASO : DEMORAS)[orden],
    escala: descubrir ? 1.16 : 1,
    alturaMaxima: descubrir ? 220 : ALTURAS[orden],
    xCaida: repaso ? CAIDAS_REPASO[orden] : descubrir ? 490 : CAIDAS[orden],
    yMar: ESCENARIO.mar.caida,
    duracion: NIVELES[estado.nivel].duracion + (descubrir ? 0.65 : 0),
    arrastre: estado.nivel === 3 ? 3 : 0,
  }))
}
