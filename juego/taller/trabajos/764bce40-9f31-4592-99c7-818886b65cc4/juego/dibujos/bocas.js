import { ajustarATamano } from '#kit/reproductor/dibujos/dibujos.js'
import { COLOR, estiloTexto } from '#kit/reproductor/medidas.js'
import { vocal } from '../datos/vocales.js'

function dibujarBoca(graficos, abierta) {
  graficos.fillStyle(0xb83958, 1)
  graficos.fillEllipse(0, 0, abierta ? 53 : 51, abierta ? 69 : 28)
  graficos.fillStyle(0xe56880, 1)
  if (abierta) {
    graficos.fillEllipse(0, 0, 47, 63)
  } else {
    graficos.fillEllipse(-9, -4, 27, 17)
    graficos.fillEllipse(9, -4, 27, 17)
    graficos.fillEllipse(0, 5, 43, 17)
  }
  graficos.fillStyle(0x4b210e, 1)
  graficos.fillEllipse(0, 0, abierta ? 36 : 23, abierta ? 52 : 9)
  if (abierta) {
    graficos.fillStyle(0xef8a9e, 1)
    graficos.fillEllipse(0, 15, 24, 15)
  }
}

export function crearBoca(escena, id, lado) {
  const { dibujoBoca, tipo } = vocal(id)
  const textura = escena.textures.exists(dibujoBoca) && escena.textures.get(dibujoBoca)
  // Cuando falta la pieza, el reproductor genera una textura de lienzo.
  if (textura && !textura.source[0].isCanvas) {
    return ajustarATamano(escena.add.image(0, 0, dibujoBoca), lado, lado)
  }
  const boca = escena.add.graphics()
  dibujarBoca(boca, tipo === 'fuerte')
  return boca.setScale(lado / 76)
}

export function crearTarjetaBoca(escena, id, x, y, conLetra = false) {
  const lado = conLetra ? 150 : 166
  const marco = escena.add.image(0, 0, 'bloque-hielo').setDisplaySize(lado, lado)
  const dibujo = crearBoca(escena, id, 120)
  dibujo.setPosition(conLetra ? 0 : -5, 0)
  const escala = dibujo.scaleX
  const boca = escena.add.container(x, y, [marco, dibujo]).setDepth(24)
  let letra
  if (conLetra) {
    // El margen transparente del hielo y el espacio sobre el glifo cuentan para los 8 px visibles.
    letra = escena.add.text(0, 49, vocal(id).letra, estiloTexto(44, COLOR.tinta, {
      fontStyle: '700',
      stroke: '#ffffff',
      strokeThickness: 6,
    })).setOrigin(0.5, 0)
    boca.add(letra)
  }
  return {
    boca,
    marco,
    letra,
    latir(tiempo, hablando, pausa) {
      const pulso = pausa ? 0.08 * (1 + Math.sin(tiempo * 5)) / 2
        : hablando ? 0.14 + 0.06 * Math.sin(tiempo * 19) : 0
      dibujo.setScale(escala * (1 + pulso))
    },
  }
}

const RADIO_CUERPO = 31
const ESCALA_CUERPO = 1.5
const RADIOS_ONDAS = [55, 64]
const CRECIMIENTO_ONDAS = 0.075
const SALTO_MICROFONO = 6
const SEMIALTO_CUERPO = (RADIO_CUERPO + 1) * ESCALA_CUERPO

// La separación se mide con las ondas totalmente abiertas y el salto máximo.
export const LIMITES_MICROFONO = {
  semiancho: Math.ceil((RADIOS_ONDAS.at(-1) + 1) * (1 + CRECIMIENTO_ONDAS)),
  arriba: SEMIALTO_CUERPO + SALTO_MICROFONO,
  abajo: SEMIALTO_CUERPO,
}

export function crearIconoMicrofono(escena) {
  const cuerpo = escena.add.graphics().setScale(ESCALA_CUERPO)
  cuerpo.fillStyle(0xf0fbff).fillCircle(0, 0, RADIO_CUERPO)
  cuerpo.lineStyle(2, 0x24647d).strokeCircle(0, 0, RADIO_CUERPO)
  cuerpo.fillStyle(0x163f53).fillRoundedRect(-7, -18, 14, 26, 7)
  cuerpo.lineStyle(3, 0x163f53)
  cuerpo.beginPath()
  cuerpo.arc(0, 1, 12, 0, Math.PI)
  cuerpo.moveTo(0, 13).lineTo(0, 20)
  cuerpo.moveTo(-6, 20).lineTo(6, 20)
  cuerpo.strokePath()
  const alfaEnSilencio = 0.22
  const ondas = escena.add.graphics().setAlpha(alfaEnSilencio)
  ondas.lineStyle(2, 0x24647d)
  for (const radio of RADIOS_ONDAS) {
    ondas.beginPath().arc(0, -4, radio, -0.45, 0.45).strokePath()
    ondas.beginPath().arc(0, -4, radio, Math.PI - 0.45, Math.PI + 0.45).strokePath()
  }
  const icono = escena.add.container(0, 0, [cuerpo, ondas]).setDepth(25).setVisible(false)
  return {
    icono,
    alNivel(nivel) {
      // El kit puede enviar el último cero cuando la escena ya se cerró.
      if (!icono.scene) return
      const salto = -SALTO_MICROFONO * nivel
      cuerpo.setY(salto)
      ondas.setY(salto).setScale(1 + CRECIMIENTO_ONDAS * nivel)
        .setAlpha(alfaEnSilencio + (1 - alfaEnSilencio) * nivel)
    },
  }
}
