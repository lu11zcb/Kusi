import { TintModes } from 'phaser'
import { estiloTexto } from '#kit/reproductor/medidas.js'
import { darVida, sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import {
  ALTO_GLOBO, ANCHO_GLOBO, COLA_CORDON, CORDON, MITAD_ARCO, ORIGEN_GLOBO_Y, escalaPareja,
} from '../logica/isla.js'
import { COLORES } from '../logica/pedidos.js'

export const TINTA = 0x4b211b

export function pieza(escena, clave, x, y, alto, origenY = 0.95) {
  const dibujo = escena.add.image(x, y, clave)
  const escala = escalaPareja(alto, dibujo.height)
  return dibujo.setOrigin(0.5, origenY).setScale(escala.x, escala.y)
}

export function palmera(escena, x, y, alto, profundidad, lejana = false) {
  const alturaDibujo = lejana ? alto * 0.86 : alto
  const palma = pieza(escena, 'palmera', x, y, alturaDibujo).setDepth(profundidad)
  if (lejana) palma.setAlpha(1).setTint(0x344344).setTintMode(TintModes.SCREEN)
  sombraBajo(escena, palma, { ancho: alturaDibujo * 0.2, alto: 13, alfa: 0.14 })
  darVida(escena, palma, 'mecer', { fuerza: 0.48 })
  return palma
}

function prepararGlobo(escena, color) {
  const clave = 'globos-isla-globo-' + (color ?? 'blanco')
  if (escena.textures.exists(clave)) return escena.textures.get(clave)
  const fuente = escena.textures.get('globo').getSourceImage()
  const textura = escena.textures.createCanvas(clave, 128, 152)
  const lienzo = textura.getContext()
  const tono = COLORES[color]?.tinta ?? 0xffffff
  const canales = [tono >> 16, (tono >> 8) & 255, tono & 255]
  if (fuente.width === 256 && fuente.height === 256 && !fuente.getContext) {
    // Recorta el margen transparente y el cordel para mover este último por separado.
    lienzo.drawImage(fuente, 64, 25, 128, 152, 0, 0, 128, 152)
    if (color) {
      const pixeles = lienzo.getImageData(0, 0, 128, 152)
      const datos = pixeles.data
      for (let i = 0; i < datos.length; i += 4) {
        const luz = Math.min(datos[i], datos[i + 1], datos[i + 2])
        const diferencia = Math.max(datos[i], datos[i + 1], datos[i + 2]) - luz
        if (!datos[i + 3] || luz < 150 || diferencia > 29) continue
        const sombra = Math.min(1, luz / 248)
        const brillo = Math.max(0, luz - 254) / 6
        for (let canal = 0; canal < 3; canal += 1) {
          datos[i + canal] = canales[canal] * sombra + (255 - canales[canal]) * brillo
        }
      }
      lienzo.putImageData(pixeles, 0, 0)
    }
  } else {
    lienzo.fillStyle = '#' + tono.toString(16).padStart(6, '0')
    lienzo.strokeStyle = '#4b211b'
    lienzo.lineWidth = 6
    lienzo.beginPath()
    lienzo.ellipse(64, 72, 59, 66, 0, 0, 2 * Math.PI)
    lienzo.fill()
    lienzo.stroke()
    lienzo.fillRect(59, 137, 10, 10)
  }
  textura.refresh()
  return textura
}

function trazarCordel(cuerda) {
  cuerda.lineStyle(3, TINTA, 0.87).beginPath().moveTo(0, 0)
  for (let i = 1; i <= 16; i += 1) {
    cuerda.lineTo(Math.sin(i * 0.56) * 5, i * COLA_CORDON / 16)
  }
  cuerda.strokePath()
}

export function dibujoGlobo(escena, { color, numero }, x, y) {
  const textura = prepararGlobo(escena, color)
  const cuerda = escena.add.graphics({ y: CORDON })
  trazarCordel(cuerda)
  const imagen = escena.add.image(0, 0, textura.key).setOrigin(0.5, ORIGEN_GLOBO_Y)
    .setDisplaySize(ANCHO_GLOBO, ALTO_GLOBO)
  const dibujos = [cuerda, imagen]
  if (numero != null) {
    dibujos.push(
      escena.add.circle(0, 0, 32, 0xffffff).setStrokeStyle(2, TINTA, 0.85),
      escena.add.text(0, 0, String(numero), estiloTexto(48)).setOrigin(0.5, 0.53),
    )
  }
  darVida(escena, cuerda, 'mecer', { fuerza: 4 })
  const pixel = textura.getContext().getImageData(24, 72, 1, 1).data
  return escena.add.container(x, y, dibujos).setDepth(12)
    .setData('colorPintado', '#' + Array.from(pixel.slice(0, 3), (canal) => canal.toString(16).padStart(2, '0')).join(''))
}

function alturaCuerda(meta, x) {
  // Los globos del repaso pasan por debajo de los que ya están colgados.
  return (meta.y - 185) + 24 * ((x - meta.centroArco) / MITAD_ARCO) ** 2
}

export function puntoArco(meta, indice, total) {
  const paso = Math.min(82, 512 / Math.max(1, total - 1))
  const x = meta.centroArco + (indice - (total - 1) / 2) * paso
  return { x, y: alturaCuerda(meta, x) - 26 }
}

export function colgarGlobo(escena, globo, punto) {
  return dibujoGlobo(escena, { color: globo.color }, punto.x, punto.y).setScale(0.48).setDepth(6)
}

export function ponerArco(escena, meta) {
  const { centroArco, y } = meta
  const izquierda = centroArco - MITAD_ARCO
  const derecha = centroArco + MITAD_ARCO
  for (const x of [izquierda, derecha]) palmera(escena, x, y, 350, 2)
  const cuerda = escena.add.graphics().setDepth(3)
  cuerda.lineStyle(5, TINTA, 0.82).beginPath().moveTo(izquierda, alturaCuerda(meta, izquierda))
  for (let x = izquierda + 7; x <= derecha; x += 7) cuerda.lineTo(x, alturaCuerda(meta, x))
  cuerda.strokePath()
  const telas = [0xe9ae96, 0xf7d28b, 0xa3cabb, 0xa9cce9, 0xc7afe0]
  for (let i = 0; i < 13; i += 1) {
    const x = izquierda + 30 + i * 44
    const alto = alturaCuerda(meta, x)
    cuerda.fillStyle(telas[i % telas.length], 1).fillTriangle(x - 11, alto - 1, x + 11, alto - 1, x + 2, alto + 24)
    cuerda.lineStyle(1.4, TINTA, 0.53).strokeTriangle(x - 11, alto - 1, x + 11, alto - 1, x + 2, alto + 24)
  }
  const baul = pieza(escena, 'baul', centroArco + 173, y, 145).setDepth(4)
  const brillo = escena.add.star(baul.x + 24, y - 74, 4, 3, 13, 0xfff0aa, 0.8).setDepth(5)
  darVida(escena, brillo, 'brillar', { fuerza: 0.5 })
}

const ESPERA = 'figura-loro-espera'
const CELEBRA = 'figura-loro-celebra'

export function ponerLoro(escena, meta) {
  for (const [clave, fps, pausa] of [[ESPERA, 3, 1500], [CELEBRA, 8, 0]]) {
    const textura = escena.textures.get(clave)
    const fuente = textura.getSourceImage()
    const lado = fuente.height
    if (fuente.width !== 3 * lado || !lado || escena.anims.exists(clave)) continue
    // El reproductor ya cargó el PNG. Corta esa misma textura en cuadros.
    escena.textures.addSpriteSheet('', textura, { frameWidth: lado, frameHeight: lado })
    escena.anims.create({ key: clave, frames: [0, 1, 2, 1].map((frame) => ({ key: clave, frame })),
      frameRate: fps, repeat: -1, repeatDelay: pausa })
  }
  const { x, y } = meta
  const espera = escena.anims.exists(ESPERA)
  const loro = (espera ? escena.add.sprite(x, y, ESPERA, 1).setOrigin(0.5, 0.96).setScale(154 / escena.textures.get(ESPERA).getSourceImage().height)
    : pieza(escena, ESPERA, x, y, 134)).setDepth(8)
  loro.animarLoro = (celebrando) => {
    if (escena.vida && espera) loro.play(celebrando && escena.anims.exists(CELEBRA) ? CELEBRA : ESPERA, true)
  }
  loro.animarLoro(false)
  return loro
}

export function lineasDeBrisa(grafico, tiempo, ancho) {
  grafico.clear().lineStyle(3, 0xffffff, 0.7)
  for (let i = 0; i < 8; i += 1) {
    const x = (i * 185 + tiempo * 260) % (ancho + 130) - 130
    const y = 196 + (i % 4) * 44
    grafico.beginPath().moveTo(x, y).lineTo(x + 100, y).strokePath()
  }
}
