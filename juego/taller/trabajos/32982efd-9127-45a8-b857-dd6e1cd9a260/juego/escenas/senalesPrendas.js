import { ajustarCaida, lugarDeFlecha } from '../logica/senales.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { parteDePrenda } from '../datos/partes.js'
import { prendaEnEscondite } from '../logica/lana.js'

function flecha(escena, x, y) {
  return escena.add.triangle(x, y, 0, 0, 34, 0, 17, 30, 0xffce55).setStrokeStyle(3, 0x654226)
}

export function senalarPrenda(escena, x, y, alto, suelo = false) {
  const piezas = []
  if (suelo) {
    const aro = escena.add.ellipse(0, 0, 105, 35, 0xffdf69, 0.25).setStrokeStyle(4, 0xffcf51, 0.8)
    piezas.push(aro)
    if (vidaActiva()) escena.tweens.add({ targets: aro, alpha: 0.4, scale: 1.15, duration: 800, yoyo: true, repeat: -1 })
  }
  const punta = flecha(escena, 0, -alto)
  piezas.push(punta)
  if (vidaActiva()) escena.tweens.add({ targets: punta, y: -alto - 13, duration: 650, yoyo: true, repeat: -1 })
  for (let i = 0; i < 3; i++) {
    const chispa = escena.add.star((i - 1) * 24, -alto + 34 + (i % 2) * 12, 4, 3, 7, 0xffe88c)
    piezas.push(chispa)
    if (vidaActiva()) escena.tweens.add({ targets: chispa, alpha: 0.2, duration: 500 + i * 170, yoyo: true, repeat: -1 })
  }
  const grupo = escena.add.container(x, y, piezas).setDepth(2200)
  grupo.once('destroy', () => escena.tweens.killTweensOf(piezas))
  return grupo
}

export function actualizarSenales(escena) {
  const camara = escena.cameras.main
  const vista = camara.worldView
  const objetivos = []
  for (const e of escena.escondites) {
    const id = prendaEnEscondite(e, escena.estado.nivel)
    if (id) objetivos.push({ id, x: e.x, y: e.y })
  }
  for (const s of escena.sueltos) {
    if (s.senal) s.senal.setPosition(s.objeto.x, s.objeto.y)
    if (parteDePrenda(s.id)) objetivos.push({ id: s.id, x: s.objeto.x, y: s.objeto.y })
  }
  const fuera = objetivos.filter((o) => o.x < vista.x + 35 || o.x > vista.right - 35 || o.y < vista.y + 35 || o.y > vista.bottom - 35)
  escena.flechasBorde ||= []
  fuera.forEach((o, i) => {
    let marca = escena.flechasBorde[i]
    if (!marca) {
      const fondo = escena.add.circle(0, 0, 28, 0xfff1ce).setStrokeStyle(3, 0x654226)
      const icono = escena.add.image(0, 0, o.id).setDisplaySize(38, 38)
      const punta = flecha(escena, 0, 43).setScale(0.55)
      marca = escena.add.container(0, 0, [fondo, icono, punta]).setScrollFactor(0, 0, true).setDepth(3400)
      marca.icono = icono; marca.punta = punta
      escena.flechasBorde.push(marca)
    }
    const dx = o.x - vista.centerX, dy = o.y - vista.centerY
    // En el borde de la pantalla, apartada de la interfaz (logica/senales.js).
    const lugar = lugarDeFlecha(dx, dy, escena.scale.width, escena.scale.height)
    marca.setPosition(lugar.x, lugar.y).setVisible(!escena.probador)
    marca.icono.setTexture(o.id)
    const angulo = Math.atan2(dy, dx) - Math.PI / 2
    marca.punta.setPosition(Math.cos(angulo + Math.PI / 2) * 42, Math.sin(angulo + Math.PI / 2) * 42).setRotation(angulo)
  })
  escena.flechasBorde.slice(fuera.length).forEach((m) => m.setVisible(false))
}

export function alejarDelHud(escena, x, y) {
  const c = escena.cameras.main
  return ajustarCaida(x, y, { x: c.scrollX, y: c.scrollY, ancho: escena.scale.width })
}
