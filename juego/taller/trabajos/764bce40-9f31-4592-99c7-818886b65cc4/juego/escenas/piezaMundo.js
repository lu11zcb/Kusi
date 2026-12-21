import { NUMERO } from '#kit/reproductor/medidas.js'

export function piezaMundo(escena, clave, { x, y, ancho }, { origenY, color, alto, cuadro } = {}) {
  if (escena.textures.exists(clave)) {
    // Los dibujos de 256 px tienen 28 px de margen a cada lado.
    return escena.add.image(x, y, clave, cuadro).setOrigin(0.5, origenY / 256).setScale(ancho / 200)
  }
  return escena.add.ellipse(x, y, ancho, alto, color).setOrigin(0.5, 1).setStrokeStyle(2, NUMERO.tinta)
}
