const RADIO = 4
const DIFUSION = 14
const MARGEN = RADIO + DIFUSION + 2
const DORADO = 0xffd54a
const DURACION_DESTELLO = 350
const intervaloDestello = () => 500 + Math.random() * 400

function texturaDelBorde(texturas, figura) {
  const { frame, displayWidth: ancho, displayHeight: alto } = figura
  const clave = 'traje-inti-borde-' + figura.texture.key + '-' + ancho + 'x' + alto
  if (texturas.exists(clave)) return clave

  // La sombra difusa sale del alfa de la prenda. En el mismo lienzo se suma el contorno de 4 px
  // y se vacía el centro. La textura se guarda por tamaño y refresh la deja lista también para WebGL.
  const textura = texturas.createCanvas(clave, Math.ceil(ancho) + MARGEN * 2, Math.ceil(alto) + MARGEN * 2)
  const pincel = textura.getContext()
  const dibujar = (x, y) => pincel.drawImage(frame.source.image, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, x, y, ancho, alto)
  const color = '#' + DORADO.toString(16)
  pincel.shadowColor = color
  pincel.shadowBlur = DIFUSION
  dibujar(MARGEN, MARGEN)
  dibujar(MARGEN, MARGEN)
  pincel.shadowColor = 'transparent'
  pincel.shadowBlur = 0
  for (let paso = 0; paso < 16; paso++) {
    const angulo = paso * Math.PI / 8
    dibujar(MARGEN + Math.cos(angulo) * RADIO, MARGEN + Math.sin(angulo) * RADIO)
  }
  pincel.globalCompositeOperation = 'destination-out'
  dibujar(MARGEN, MARGEN)
  pincel.globalCompositeOperation = 'source-in'
  pincel.fillStyle = color
  pincel.fillRect(0, 0, textura.width, textura.height)
  pincel.globalCompositeOperation = 'source-over'
  textura.refresh()
  return clave
}

export function crearBordeDorado(escena, figuras, asoma = false) {
  const bordes = figuras.map((figura) => escena.add.image(figura.x, figura.y, texturaDelBorde(escena.textures, figura))
    .setRotation(figura.rotation).setFlipX(figura.flipX))
  const halo = escena.add.container(0, 0, bordes).setAlpha(0.8)
  const destellos = [5, 6, 7].map((radio) => escena.add.star(0, 0, 4, 2, radio, 0xffed9a).setVisible(false))
  const borde = escena.add.container(0, 0, [halo, ...destellos])
  return Object.assign(borde, {
    halo, destellos, asoma, turno: -1, proximoDestello: escena.time.now + intervaloDestello(),
    radioX: Math.max(...figuras.map((figura) => Math.abs(figura.x) + figura.displayWidth / 2)) + 8,
    radioY: Math.max(...figuras.map((figura) => Math.abs(figura.y) + figura.displayHeight / 2)) + 8,
  })
}

function actualizarDestello(borde, tiempo) {
  // Las tres estrellas se turnan. En los escondites salen por el lado donde asoma la tela.
  if (tiempo >= borde.proximoDestello) {
    borde.destellos[borde.turno]?.setVisible(false)
    borde.turno = (borde.turno + 1) % borde.destellos.length
    borde.inicioDestello = tiempo
    borde.proximoDestello = tiempo + intervaloDestello()
    const sector = borde.asoma ? (borde.turno - 1) * 0.9 : borde.turno * 2 * Math.PI / 3
    const angulo = sector + (Math.random() - 0.5) * 0.45
    borde.destellos[borde.turno].setPosition(Math.cos(angulo) * borde.radioX, Math.sin(angulo) * borde.radioY)
  }
  const destello = borde.destellos[borde.turno]
  if (!destello) return
  const avance = Math.min(1, (tiempo - borde.inicioDestello) / DURACION_DESTELLO)
  destello.setVisible(avance < 1).setAlpha(Math.sin(avance * Math.PI)).setScale(0.45 + avance * 0.7)
}

export function actualizarBordesDorados(objetos, tiempo, conVida) {
  if (!conVida) return
  const latido = (1 - Math.cos(tiempo * 2 * Math.PI / 1200)) / 2
  for (const { borde } of objetos) {
    if (!borde.visible) continue
    borde.halo.setAlpha(0.5 + 0.5 * latido).setScale(1 + 0.06 * latido)
    actualizarDestello(borde, tiempo)
  }
}
