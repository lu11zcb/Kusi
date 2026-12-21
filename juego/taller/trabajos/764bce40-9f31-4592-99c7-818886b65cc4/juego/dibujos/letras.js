import { COLOR, estiloTexto } from '#kit/reproductor/medidas.js'
import { VOCALES } from '../datos/vocales.js'

export const LADO_LETRA = 160
export const LADO_BLOQUE = 124
const MITAD = LADO_LETRA / 2
const PREFIJO = 'vocales-hielo-letra-'
export const texturaLetra = (id) => PREFIJO + id

function texturaDeHielo(escena, clave) {
  const fuente = escena.textures.get('bloque-hielo').getSourceImage()
  // La pieza de 256 tiene 200 píxeles de hielo y un margen transparente.
  const escala = (fuente.width === 256 ? 158 : LADO_BLOQUE) / fuente.width
  return escena.textures.addDynamicTexture(clave, LADO_LETRA, LADO_LETRA)
    .stamp('bloque-hielo', null, MITAD, MITAD, { scale: escala })
}

export function prepararLetras(escena) {
  for (const { id, letra } of Object.values(VOCALES)) {
    const clave = texturaLetra(id)
    if (escena.textures.exists(clave)) continue
    const textura = texturaDeHielo(escena, clave)
    const texto = escena.make.text({ x: MITAD - 9, y: MITAD + 6, text: letra,
      style: estiloTexto(78, COLOR.tinta, { fontStyle: '700' }), add: false }).setOrigin(0.5)
    textura.draw(texto).render()
    texto.destroy()
  }
}

export function texturaHieloDePractica(escena) {
  const clave = PREFIJO + 'practica'
  if (escena.textures.exists(clave)) return clave
  const x = MITAD - 9
  const y = MITAD + 6
  const copo = escena.make.graphics({ x: 0, y: 0 }, false)
  copo.lineStyle(4, 0x286781)
  for (let brazo = 0; brazo < 6; brazo++) {
    const angulo = brazo * Math.PI / 3 - Math.PI / 2
    const dx = Math.cos(angulo)
    const dy = Math.sin(angulo)
    const ramaX = x + 14 * dx
    const ramaY = y + 14 * dy
    copo.lineBetween(x, y, x + 25 * dx, y + 25 * dy)
    copo.lineBetween(ramaX, ramaY, ramaX + 7 * dx - 7 * dy, ramaY + 7 * dy + 7 * dx)
    copo.lineBetween(ramaX, ramaY, ramaX + 7 * dx + 7 * dy, ramaY + 7 * dy - 7 * dx)
  }
  texturaDeHielo(escena, clave).draw(copo).render()
  copo.destroy()
  return clave
}
