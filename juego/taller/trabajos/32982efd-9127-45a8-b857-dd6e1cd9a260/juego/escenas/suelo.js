import { ordenarPorY, repartirYColocar } from '#kit/reproductor/efectos/mundoVivo.js'
import { profundidadPorY } from '#kit/reproductor/logica/decorado.js'
import { medidasVisibles } from '../datos/margenes.js'
import { zonasAProteger } from '../logica/decoracionPlaza.js'
import { MUNDO } from '../datos/plaza.js'

export function apoyarImagen(imagen, id, alto) {
  const medidas = medidasVisibles(id, alto, imagen.width / imagen.height)
  imagen.setOrigin(0.5, medidas.origen).setDisplaySize(medidas.altoImagen * imagen.width / imagen.height, medidas.altoImagen)
  ordenarPorY(imagen)
  return medidas.anchoVisible
}

export function sombraDeContacto(escena, objeto, anchoVisible, alto = 24) {
  return escena.add.ellipse(objeto.x, objeto.y - 4, anchoVisible * 0.75, alto, 0x000000, 0.32).setDepth(objeto.depth - 0.00001)
}

// Un tronco no se dobla con el viento: se mueven las hojas (correcciones.md, 43). Cada árbol se dibuja con dos copias
// recortadas de su imagen: el tronco, quieto en su base, y la copa encima, que gira desde su borde de abajo. Los
// cortes son fracciones del alto de la imagen, medidas donde la copa se angosta hasta el tronco; se superponen un poco
// para que no quede una raya entre las dos.
const CORTES_ARBOL = { 'arbol-plaza': { copa: 0.75, tronco: 0.72 }, 'arbol-molle': { copa: 0.86, tronco: 0.84 } }

function separarCopa(escena, tronco, corte) {
  const ancho = tronco.frame.width, alto = tronco.frame.height
  tronco.setCrop(0, corte.tronco * alto, ancho, (1 - corte.tronco) * alto)
  const copa = escena.add.image(tronco.x, tronco.y - (tronco.originY - corte.copa) * tronco.displayHeight, tronco.texture.key)
    .setOrigin(0.5, corte.copa).setDisplaySize(tronco.displayWidth, tronco.displayHeight).setFlipX(tronco.flipX)
    .setCrop(0, 0, ancho, corte.copa * alto).setDepth(tronco.depth + 0.0001)
  return copa
}

export function colocarEnSuelo(escena, dato, imagen = escena.add.image(dato.x, dato.y, dato.id)) {
  const anchoVisible = apoyarImagen(imagen, dato.id, dato.alto)
  imagen.setFlipX(!!dato.voltear)
  sombraDeContacto(escena, imagen, anchoVisible)
  // En un árbol, lo que se sacude y se mece es la copa; el tronco se queda.
  const corte = CORTES_ARBOL[dato.id]
  const visible = corte ? separarCopa(escena, imagen, corte) : imagen
  escena.refugios.push({ x: dato.x - anchoVisible / 2, y: dato.y - dato.alto, ancho: anchoVisible, alto: dato.alto, imagen: visible })
  const ancho = dato.id === 'baul' ? 70 : Math.min(90, anchoVisible * 0.6)
  escena.obstaculos.push({ x: dato.x - ancho / 2, y: dato.y - 18, ancho, alto: dato.id === 'baul' ? 26 : 30 })
  if (corte || dato.id === 'arbusto-plaza' || dato.id.startsWith('puesto-')) {
    escena.objetosViento.push({ imagen: visible, id: dato.id, escala: visible.scaleY, escalaX: visible.scaleX, fase: dato.x * 0.013 + dato.y * 0.007 })
  }
  return visible
}

export function repartirObjetosDeSuelo(escena) {
  const evitar = zonasAProteger()
  for (const [i, id] of ['vasijas-barro', 'costal-papas'].entries()) {
    const imagenes = repartirYColocar(escena, { area: { x: 70, y: 130, ancho: MUNDO.ancho - 140, alto: MUNDO.alto - 200 }, cantidad: 2, claves: [id], evitar, separacion: 180, semilla: 35 + i, vida: null })
    for (const imagen of imagenes) {
      const dato = { id, x: imagen.x, y: imagen.y, alto: 70 + Math.random() * 25, voltear: Math.random() < 0.5 }
      colocarEnSuelo(escena, dato, imagen)
      evitar.push({ x: dato.x - 100, y: dato.y - 110, ancho: 200, alto: 180 })
    }
  }
}

// Las cosas echadas quedan debajo de los pies y de los objetos de pie.
export function ordenarEnSuelo(objeto) {
  objeto.setDepth(profundidadPorY(objeto.y - 150))
}
