import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { dibujarFuente } from './fuenteViva.js'

const TINTA = 0x4b210e
const COLORES = [0xe84e43, 0xffd34e, 0x438dc9, 0xf4933c, 0xec82ac]

// Las cuerdas quedan al norte de Inti y por debajo de la interfaz del kit.
export function crearPlazaViva(escena) {
  const cuerdas = [[-30, 100, 1950, 240], [-30, 235, 1950, 90], [-30, 330, 1950, 435]].map((puntos, fila) => {
    const [x1, y1, x2, y2] = puntos
    const hilo = escena.add.graphics().setDepth(100)
    const cantidad = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 34)
    const banderas = []
    for (let i = 1; i < cantidad; i++) {
      const bandera = escena.add.graphics().setDepth(100)
      bandera.fillStyle(COLORES[(i + fila) % COLORES.length], 1)
      bandera.fillTriangle(-12, 0, 12, 0, 0, 25)
      bandera.lineStyle(2, TINTA, 1)
      bandera.strokeTriangle(-12, 0, 12, 0, 0, 25)
      // Una costura y una sombra dan volumen a la tela sin cambiar las piezas.
      bandera.fillStyle(TINTA, 0.15)
      bandera.fillTriangle(8, 2, 11, 2, 0, 23)
      banderas.push({ imagen: bandera, t: i / cantidad, fase: i * 0.83 + fila })
    }
    return { x1, y1, x2, y2, hilo, banderas }
  })
  const pileta = escena.escondites.find((p) => p.id === 'pileta').imagen
  const agua = escena.add.graphics().setDepth(pileta.depth + 0.0001)
  const mariposas = Array.from({ length: 6 }, (_, i) => {
    const alas = [-1, 1].map((lado) => escena.add.ellipse(lado * 5, 0, 10, 15, COLORES[i % COLORES.length]).setStrokeStyle(1.5, TINTA))
    const cuerpo = escena.add.ellipse(0, 1, 3, 12, TINTA)
    const imagen = escena.add.container(0, 0, [...alas, cuerpo]).setDepth(22)
    return { imagen, alas, flor: { x: 180 + i * 280, y: 200 + i % 3 * 230 } }
  })
  const nubes = Array.from({ length: 3 }, (_, i) => ({
    imagen: escena.add.ellipse(100 + i * 650, 180 + i * 300, 390, 160, 0x283e42, 0.10).setDepth(-8), fase: i,
  }))
  const pajaros = Array.from({ length: 3 }, (_, i) => ({
    imagen: escena.add.graphics().setDepth(45),
    sombra: escena.add.ellipse(0, 0, 24, 8, 0x302925, 0.17).setDepth(-7), fase: i * 2.1,
  }))
  const hojas = Array.from({ length: 12 }, (_, i) => ({
    imagen: escena.add.ellipse(0, 0, 12, 6, i % 2 ? 0xb8a445 : 0x719c46).setStrokeStyle(1, TINTA).setDepth(24), fase: i / 12,
  }))
  escena.plazaViva = { cuerdas, pileta, agua, mariposas, nubes, pajaros, hojas }
  actualizarPlazaViva(escena)
}

export function actualizarPlazaViva(escena, segundos = 0) {
  const plaza = escena.plazaViva
  if (!plaza) return
  const viva = vidaActiva()
  const tiempo = viva ? escena.time.now / 1000 : 0
  const intensidad = viva ? escena.viento?.intensidad || 0 : 0
  const direccion = escena.viento?.direccion || 1
  for (const cuerda of plaza.cuerdas) {
    const caida = 48 - 38 * intensidad
    const punto = (t) => ({ x: cuerda.x1 + (cuerda.x2 - cuerda.x1) * t, y: cuerda.y1 + (cuerda.y2 - cuerda.y1) * t + Math.sin(t * Math.PI) * caida })
    cuerda.hilo.clear().lineStyle(3, TINTA, 1).beginPath().moveTo(cuerda.x1, cuerda.y1)
    for (let i = 1; i <= 60; i++) {
      const p = punto(i / 60)
      cuerda.hilo.lineTo(p.x, p.y)
    }
    cuerda.hilo.strokePath()
    for (const bandera of cuerda.banderas) {
      if (viva) {
        bandera.fase += segundos * (2.8 + 12.2 * intensidad)
        bandera.faseAncho = (bandera.faseAncho ?? bandera.t * 10) + segundos * (3 + 9 * intensidad)
      }
      const p = punto(bandera.t)
      bandera.imagen.setPosition(p.x, p.y)
      bandera.imagen.rotation = viva ? -direccion * 0.35 * intensidad + Math.sin(bandera.fase) * (0.12 + 0.12 * intensidad) : 0
      bandera.imagen.scaleX = viva ? 0.9 + Math.sin(bandera.faseAncho ?? bandera.t * 10) * 0.1 : 1
    }
  }
  if (viva || !plaza.aguaDibujada) {
    dibujarFuente(plaza.agua, plaza.pileta, tiempo)
    plaza.aguaDibujada = true
  }
  actualizarAmbiente(escena, tiempo, viva)
}

function actualizarAmbiente(escena, tiempo, viva) {
  const plaza = escena.plazaViva
  const viento = viva && escena.viento?.fase !== 'espera'
  const direccion = escena.viento?.direccion || 1
  for (const [i, m] of plaza.mariposas.entries()) {
    m.imagen.setPosition(m.flor.x + Math.sin(tiempo * 1.4 + i) * 32, m.flor.y - 22 + Math.cos(tiempo * 1.8 + i) * 16)
    for (const ala of m.alas) ala.scaleX = 0.3 + Math.abs(Math.cos(tiempo * 12 + i)) * 0.7
  }
  for (const nube of plaza.nubes) nube.imagen.x = ((tiempo * 10 + nube.fase * 650 + 250) % 2420) - 250
  for (const p of plaza.pajaros) {
    const ciclo = (tiempo + p.fase) % 25
    const x = -80 + ciclo * 290, y = 100 + p.fase * 60 + Math.sin(ciclo) * 20
    p.imagen.setPosition(x, y).setVisible(ciclo < 7.3)
    p.imagen.clear().lineStyle(3, TINTA, 1).beginPath().moveTo(-13, Math.sin(tiempo * 12) * 7).lineTo(0, 0).lineTo(13, Math.sin(tiempo * 12) * 7).strokePath()
    p.sombra.setPosition(x + 35, y + 140).setVisible(ciclo < 7.3)
  }
  if (escena.fiestaFinal) for (const p of escena.ambiente.particulas) p.objeto.setVisible(false)
  const arboles = escena.objetosViento.filter((o) => o.id === 'arbol-plaza')
  for (const [i, hoja] of plaza.hojas.entries()) {
    const ciclo = (tiempo * (viento ? 0.65 : 0.16) + hoja.fase) % 1
    const arbol = arboles[i % arboles.length].imagen
    hoja.imagen.setVisible(!escena.fiestaFinal && (viento || i < 4))
    hoja.imagen.setPosition(arbol.x + direccion * ciclo * (viento ? 400 : 65) + Math.sin(ciclo * 12 + i) * 20, arbol.y - arbol.displayHeight * 0.75 + ciclo * arbol.displayHeight)
    hoja.imagen.rotation = ciclo * 8 + i
  }
}
