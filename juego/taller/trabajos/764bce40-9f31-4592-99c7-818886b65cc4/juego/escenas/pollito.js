import { NUMERO } from '#kit/reproductor/medidas.js'
import { prepararTira } from '../dibujos/tiras.js'
import { salpicar } from '../efectos/escarcha.js'
import { SITIO_POLLITO, duracionPollito, esperaDelPollito, posePollito } from '../logica/pollito.js'

const DESLIZA = 'criatura-pollito'
const ZAMBULLE = 'figura-pollito-zambulle'
const { ancho, entrada, vuelta } = SITIO_POLLITO

export function crearPollito(escena, azar, inicio = -0.65, indice = 0) {
  const deslizamiento = prepararTira(escena, DESLIZA, 256)
  const zambullida = prepararTira(escena, ZAMBULLE)
  const claveInicial = deslizamiento ? DESLIZA : zambullida ? ZAMBULLE : null
  const imagen = claveInicial && escena.add.image(0, 0, claveInicial, '0').setDepth(6.3).setVisible(false)
  const figura = (!deslizamiento || !zambullida)
    ? escena.add.ellipse(0, 0, ancho, 47, 0xd6d7e8).setOrigin(0.5, 1)
      .setStrokeStyle(2, NUMERO.tinta).setDepth(6.3).setVisible(false)
    : null
  const sombra = escena.vida ? escena.add.ellipse(0, 0, 48, 7, 0x4f7599, 0.19).setDepth(6.2) : null
  const rastro = escena.vida ? escena.add.graphics().setDepth(6.7) : null
  let desde = entrada
  const hasta = indice ? entrada : vuelta
  let espera = esperaDelPollito(azar)
  let faseAnterior
  let terminado = false

  function dibujar(pose, tiempo) {
    const { fase, x, y, cuadro, izquierda, mar } = pose
    const sobreHielo = fase === 'deslizando' || fase === 'volviendo'
    const usaDeslizamiento = sobreHielo && deslizamiento
    const usaImagen = sobreHielo ? deslizamiento : zambullida
    imagen?.setVisible(usaImagen)
    figura?.setVisible(!usaImagen)

    if (usaImagen) {
      const clave = usaDeslizamiento ? DESLIZA : ZAMBULLE
      const lado = usaDeslizamiento ? 256 : 768
      const pie = usaDeslizamiento ? 242 : 735
      const escala = ancho / (usaDeslizamiento ? 200 : 700)
      const corte = mar === undefined ? lado : Math.min(lado, pie + (mar - y) / escala)
      if (imagen.texture.key !== clave) imagen.setTexture(clave, String(cuadro))
      else if (imagen.frame.name !== String(cuadro)) imagen.setFrame(String(cuadro))
      imagen.setPosition(x, y).setOrigin(0.5, pie / lado).setScale(escala).setFlipX(izquierda)
      if (corte < lado) imagen.setCrop(0, 0, lado, Math.max(0, corte))
      else imagen.setCrop()
      imagen.setVisible(corte > 0)
    } else {
      const visible = mar === undefined ? 1 : Math.max(0, Math.min(1, (mar - y + 47) / 47))
      figura.setPosition(x, mar === undefined ? y : Math.min(y, mar)).setScale(1, visible).setVisible(visible > 0)
    }

    sombra?.setPosition(x, y + 2).setVisible(mar === undefined)
    if (!rastro) return
    rastro.clear()
    if (sobreHielo) {
      for (let i = 0; i < 5; i++) {
        const avance = (tiempo * 2 + i / 5) % 1
        rastro.fillStyle(0xf4fdff, 0.79 * (1 - avance))
        rastro.fillCircle(x + (izquierda ? 1 : -1) * (29 + 54 * avance), y - 2 - avance * (8 + i * 2), 2 + 5 * avance)
      }
    } else if (fase === 'hundiendo' || fase === 'asomando') {
      for (let i = 0; i < 3; i++) {
        const avance = (tiempo * 1.6 + i / 3) % 1
        rastro.lineStyle(1.5, 0xd3f4ff, 0.7 * (1 - avance))
        rastro.strokeEllipse(x + 7, mar + 2, 18 + 67 * avance, 4 + 17 * avance)
      }
    }
    if (faseAnterior !== fase && (fase === 'hundiendo' || fase === 'saltando')) {
      salpicar(escena, x, mar, fase === 'hundiendo' ? 9 : 6, fase === 'hundiendo' ? 0.88 : 0.65)
    }
  }

  return {
    actualizar(tiempo) {
      if (terminado || tiempo < inicio) return null
      const duracion = duracionPollito(desde, hasta, espera)
      if (tiempo >= inicio + duracion) {
        // Los invitados terminan su pasada fuera de pantalla. El pollito principal gira en el hielo.
        if (indice) {
          terminado = true
          imagen && imagen.destroy()
          figura?.destroy()
          sombra?.destroy()
          rastro?.destroy()
          return null
        }
        inicio += duracion
        desde = hasta
        espera = esperaDelPollito(azar)
      }
      const pose = posePollito(tiempo - inicio, espera, desde, hasta, indice)
      dibujar(pose, tiempo)
      faseAnterior = pose.fase
      return pose
    },
    terminado: () => terminado,
  }
}
