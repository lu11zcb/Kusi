import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { estadoInti } from '../logica/estadoInti.js'
import { TIRAS_INTI, tiraParaGesto } from '../logica/gestosInti.js'

const LADO = 768
const PASOS = {
  frio: { cuadros: 4, espera: 250 },
  comer: { cuadros: 6, espera: 1000 / 6 },
  flauta: { cuadros: 4, espera: 400 },
}

export function prepararCuadrosInti(escena) {
  for (const clave of TIRAS_INTI) {
    if (!escena.textures.exists(clave)) continue
    const textura = escena.textures.get(clave)
    const fuente = textura.getSourceImage()
    // La figura simple del reproductor no tiene cuadros.
    if (fuente.width !== LADO * 2 || fuente.height !== LADO) continue
    for (let i = 0; i < 2; i++) {
      if (!textura.has(i)) textura.add(i, 0, i * LADO, 0, LADO, LADO)
    }
  }
}

export function terminarGestoInti(dibujo) {
  if (!dibujo.gesto) return
  dibujo.gesto.remove()
  dibujo.gesto = null
  dibujo.cuerpo.setTexture(dibujo.textura).setDisplaySize(dibujo.alto, dibujo.alto)
  dibujo.cara.setVisible(true)
}

export function animarGestoInti(escena, dibujo, gesto, alCuadro, alTerminar) {
  if (!vidaActiva()) return false
  const tira = tiraParaGesto(gesto, estadoInti(escena.estado.puestas))
  if (!tira || !escena.textures.get(tira).has(1)) return false
  terminarGestoInti(dibujo)
  dibujo.cuerpo.setTexture(tira, '0').setDisplaySize(dibujo.alto, dibujo.alto)
  dibujo.cara.setVisible(false)
  const { cuadros, espera } = PASOS[gesto]
  let paso = 0
  dibujo.gesto = escena.time.addEvent({
    delay: espera, repeat: cuadros - 1,
    callback: () => {
      paso++
      if (paso === cuadros) {
        terminarGestoInti(dibujo)
        alTerminar?.()
      } else {
        dibujo.cuerpo.setFrame(String(paso % 2))
        alCuadro?.(paso)
      }
    },
  })
  alCuadro?.(paso)
  return true
}
