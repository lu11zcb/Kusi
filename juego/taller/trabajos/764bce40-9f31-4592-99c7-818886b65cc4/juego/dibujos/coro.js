import { NUMERO } from '#kit/reproductor/medidas.js'
import { darVida, sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import { ESCENARIO } from '../datos/escenario.js'
import { avanzarCiclo, crearCiclo, edadDelCiclo } from '../logica/mundoVivo.js'
import { prepararTira } from './tiras.js'

const LADO = 768
const PIES = 739
const ALTO_DIBUJADO = 705
const DIRIGE = 'figura-director-dirige'
const CELEBRA = 'figura-director-celebra'
const BAILE = [0, 1, 2, 1]
const SALTITO = { minimo: 4, maximo: 7, duracion: 0.36 }
const RITMOS = [2.8, 3.15, 3.35]
const OJOS = {
  'figura-coro1-canta': [
    [[373, 177, 61], [497, 157, 34]], [[353, 147, 58], [455, 105, 28]], [[370, 179, 58], [491, 157, 34]],
  ],
  'figura-coro2-canta': [
    [[349, 277, 63], [502, 262, 39]], [[348, 240, 62], [482, 196, 42]], [[349, 267, 65], [503, 251, 38]],
  ],
  'figura-coro1-aletea': [
    [[252, 251, 54], [417, 201, 58]], [[304, 215, 54], [456, 214, 54]], [[252, 203, 58], [423, 251, 55]],
  ],
  'figura-coro2-aletea': [
    [[287, 362, 52], [435, 312, 52]], [[306, 318, 52], [463, 317, 52]], [[336, 315, 53], [484, 360, 52]],
  ],
}

function figura(escena, sitio, clave, cuadro) {
  const { x, y, alto, volteado } = sitio
  const escala = alto / ALTO_DIBUJADO
  const base = escena.add.container(x, y).setDepth(5)
  const sombra = escena.vida ? sombraBajo(escena, base, { ancho: alto * 0.62, alto: 15, alfa: 0.22 }) : null
  const dibujo = clave
    ? escena.add.image(0, 0, clave, String(cuadro)).setOrigin(0.5, PIES / LADO).setScale(escala).setFlipX(Boolean(volteado))
    : escena.add.ellipse(0, -alto / 2, alto * 0.74, alto, 0xc4eaf4).setStrokeStyle(4, NUMERO.tinta)
  base.add(dibujo)
  darVida(escena, dibujo, 'respirar', { fuerza: 0.65 })
  return { base, dibujo, sombra, escala }
}

export function crearCoro(escena, azar = Math.random) {
  return ESCENARIO.coro.map((sitio, indice) => {
    const { clave, pico, volteado } = sitio
    const aletea = clave.replace('-canta', '-aletea')
    const canta = prepararTira(escena, clave)
    const baila = prepararTira(escena, aletea)
    const inicial = canta ? clave : baila ? aletea : null
    const { base, dibujo, sombra, escala } = figura(escena, sitio, inicial, 0)
    let cantando = 0
    let celebrandoHasta = -Infinity
    let salto = crearCiclo(SALTITO, azar)
    let viento = 0
    const parpados = inicial && escena.vida && escena.estado.nivel === 3
      ? OJOS[inicial][0].map(() => escena.add.ellipse(0, 0, 1, 1, 0xf9ebd4).setVisible(false))
      : []
    base.add(parpados)

    function actualizar(tiempo) {
      const celebrando = tiempo < celebrandoHasta
      const bailando = escena.vida && !cantando
      const aletas = baila && (celebrando || bailando || !canta)
      const tira = aletas ? aletea : inicial
      const paso = aletas && escena.vida ? BAILE[Math.floor(tiempo * RITMOS[indice] + indice * 1.25) % BAILE.length] : 0
      const cuadro = aletas ? (celebrando ? 1 : paso) : cantando
      if (tira) {
        if (dibujo.texture.key !== tira) dibujo.setTexture(tira, String(cuadro))
        else if (dibujo.frame.name !== String(cuadro)) dibujo.setFrame(String(cuadro))
      }

      salto = avanzarCiclo(salto, SALTITO, tiempo, azar)
      const edad = edadDelCiclo(salto, SALTITO, tiempo)
      const altura = bailando && !celebrando && edad !== null ? 14 * Math.sin(Math.PI * edad / SALTITO.duracion) : 0
      dibujo.y = -altura
      sombra?.setAlpha(0.22 - 0.09 * altura / 14)
      parpados.forEach((parpado, i) => {
        const fuerza = Math.abs(viento)
        const [x, y, ancho] = OJOS[tira][cuadro][i]
        parpado.setPosition((x - LADO / 2) * dibujo.scaleX * (volteado ? -1 : 1),
          dibujo.y + (y - PIES) * dibujo.scaleY)
          .setScale(ancho * escala, 30 * escala).setAlpha(fuerza).setVisible(fuerza > 0)
      })
    }

    actualizar(0)
    return {
      actualizar,
      cuadro(cuadro) {
        cantando = cuadro
        if (cuadro) celebrandoHasta = -Infinity
        actualizar(escena.tiempoMundo)
      },
      celebrar(tiempo) {
        if (!escena.vida) return
        celebrandoHasta = tiempo + 0.72
        actualizar(tiempo)
      },
      pico(cuadro) {
        const [dx, y] = pico[cuadro - 1]
        return base.getWorldTransformMatrix().transformPoint(dx * escala * (volteado ? -1 : 1), (y - PIES) * escala)
      },
      ventisca(fuerza) {
        viento = fuerza
        base.angle = -4 * fuerza
      },
    }
  })
}

export function crearDirector(escena) {
  const dirige = prepararTira(escena, DIRIGE)
  const celebra = prepararTira(escena, CELEBRA)
  const { base, dibujo, sombra } = figura(escena, ESCENARIO.director, dirige ? DIRIGE : celebra ? CELEBRA : null, dirige ? 2 : 0)
  let gesto
  return {
    pedir(duracion = 330) {
      if (dirige) {
        // Se cancelan todos los cuadros de un pedido anterior si llega otro corte.
        gesto?.remove()
        dibujo.setTexture(DIRIGE, '0')
        let cuadro = 0
        const paso = Math.min(165, duracion / 2)
        gesto = escena.time.addEvent({ delay: paso, repeat: Math.ceil(duracion / paso) - 1,
          callback: () => {
            cuadro++
            dibujo.setFrame(String(cuadro * paso >= duracion ? 2 : cuadro % 2))
          } })
      } else {
        if (celebra) dibujo.setTexture(CELEBRA, '0')
        if (escena.vida) {
          escena.tweens.killTweensOf(base)
          escena.tweens.add({ targets: base, y: ESCENARIO.director.y - 8, duration: 150, yoyo: true,
            onUpdate: () => sombra?.setPosition(base.x, ESCENARIO.director.y) })
        }
      }
    },
    celebrar(veces = 1) {
      if (!celebra) return
      gesto?.remove()
      if (!escena.vida) return
      // El último cuadro es una reverencia y se queda hasta el cambio de nivel.
      dibujo.setTexture(CELEBRA, '0')
      let cuadro = 0
      gesto = escena.time.addEvent({ delay: 270, repeat: 3 * veces - 2,
        callback: () => dibujo.setFrame(String(++cuadro % 3)) })
    },
  }
}
