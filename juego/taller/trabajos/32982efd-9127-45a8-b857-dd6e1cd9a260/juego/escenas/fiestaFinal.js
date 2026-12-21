import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { estiloTexto } from '#kit/reproductor/medidas.js'
import { MARGENES } from '../datos/margenes.js'
import { INTI } from '../datos/plaza.js'
import { FRASES } from '../logica/fases.js'
import { DURACION_SALTO, posturaDelSalto } from '../logica/salto.js'

const COLORES = [0xe84e43, 0xffd34e, 0x438dc9, 0xf4933c, 0xec82ac]
const CLAVE_BAILE = 'inti-baila'
const LADO_CUADRO = 768
const PASO_BAILE = DURACION_SALTO / 2
const CUADROS_BAILE = [0, 1, 2, 1]

// Las celebraciones pertenecen a la pantalla, aunque la cámara siga al niño.
export function celebrarNivel(escena, cantidad, continuar) {
  escena.pausaCelebracion = true
  escena.musicaFondo?.celebrar()
  escena.viento.fase = 'espera'
  if (escena.volumenViento) escena.volumenViento.gain.value = 0
  if (vidaActiva() && escena.estado.nivel < 3) {
    escena.respiracionInti?.pause()
    escena.saltoNivel = { inicio: null, sueloLana: escena.estadoLana.y, escalaLana: escalaDe(escena.lana) }
  }
  for (let i = 0; i < cantidad; i++) {
    escena.time.delayedCall(i * 300, () => {
      const estrella = escena.add.star(escena.scale.width / 2 + (i - (cantidad - 1) / 2) * 100, 310, 5, 20, 40, 0xffd64a).setStrokeStyle(3, 0x4b210e).setScrollFactor(0).setDepth(3900)
      escena.sonidos.reproducir('nivel')
      if (vidaActiva()) {
        estrella.setScale(0.2)
        escena.tweens.add({ targets: estrella, scale: 1, duration: 450, ease: 'Back.Out' })
      }
      escena.time.delayedCall(2500, () => estrella.destroy())
    })
  }
  escena.time.delayedCall(2500 + (cantidad - 1) * 300, continuar)
}

function escalaDe(objeto) { return { x: objeto.scaleX, y: objeto.scaleY } }

function saltar(objeto, ms, suelo, alto, escala = { x: 1, y: 1 }) {
  const pose = posturaDelSalto(ms, alto)
  objeto.y = suelo - pose.altura
  objeto.setScale(escala.x * pose.x, escala.y * pose.y)
}

export function actualizarSaltoDeNivel(escena) {
  const salto = escena.saltoNivel
  if (!salto) return
  // El salto empieza cuando se vuelve a ver la plaza.
  if (salto.inicio === null) salto.inicio = escena.time.now
  const ms = escena.time.now - salto.inicio
  saltar(escena.figuraInti, ms, INTI.y, 30)
  saltar(escena.lana, ms, salto.sueloLana, 18, salto.escalaLana)
  if (ms >= DURACION_SALTO) {
    escena.saltoNivel = null
    escena.respiracionInti?.resume()
  }
}

export function anunciarNivel(escena, nivel, continuar) {
  const cartel = escena.add.text(escena.scale.width / 2, escena.scale.height / 2, '¡Nivel ' + nivel + '!', estiloTexto(64, '#ffffff', { stroke: '#4b210e', strokeThickness: 8 })).setOrigin(0.5).setScrollFactor(0).setDepth(3900)
  if (vidaActiva()) {
    cartel.setScale(0.2)
    escena.tweens.add({ targets: cartel, scale: 1, duration: 450, ease: 'Back.Out' })
  }
  escena.time.delayedCall(1200, () => {
    const terminar = () => { cartel.destroy(); escena.pausaCelebracion = false; continuar() }
    if (vidaActiva()) escena.tweens.add({ targets: cartel, alpha: 0, duration: 300, onComplete: terminar })
    else escena.time.delayedCall(300, terminar)
  })
}

function crearBaileInti(escena, viva) {
  const textura = escena.textures.get(CLAVE_BAILE)
  const fuente = textura.getSourceImage()
  // La textura se comparte al reiniciar. La figura simple de respaldo se usa entera.
  if (fuente.width === LADO_CUADRO * 3 && fuente.height === LADO_CUADRO && !textura.has(0)) {
    for (let i = 0; i < 3; i++) textura.add(i, 0, i * LADO_CUADRO, 0, LADO_CUADRO, LADO_CUADRO)
  }
  const cuadro = textura.has(0) ? String(viva ? 0 : 1) : undefined
  const alto = escena.altoImagenInti
  return escena.add.image(INTI.x, INTI.y, CLAVE_BAILE, cuadro)
    .setOrigin(0.5, 1 - MARGENES['figura-inti'].abajo).setDisplaySize(alto, alto).setDepth(escena.figuraInti.depth)
}

function actualizarBaileInti(imagen, alto, ms, viva) {
  const cuadro = viva ? CUADROS_BAILE[Math.floor(ms / PASO_BAILE) % CUADROS_BAILE.length] : 1
  if (imagen.frame.name !== cuadro && imagen.texture.has(cuadro)) imagen.setFrame(String(cuadro))
  const aplastado = viva && cuadro === 1
  // Los saltos arrancan y acaban en la sombra de contacto, que permanece en el suelo.
  imagen.y = INTI.y - (viva && cuadro !== 1 ? 18 * Math.sin(Math.PI * (ms % PASO_BAILE) / PASO_BAILE) : 0)
  imagen.setDisplaySize(alto * (aplastado ? 1.03 : 1), alto * (aplastado ? 0.96 : 1))
}

export function cerrarFiesta(escena) {
  const fiesta = escena.festejo
  if (!fiesta) return
  escena.figuraInti.setVisible(true)
  fiesta.inti.destroy()
  fiesta.liston.destroy()
  for (const papel of fiesta.papelitos) papel.destroy()
  escena.festejo = null
  escena.fiestaFinal = false
}

export function comenzarFiesta(escena) {
  if (escena.fiestaFinal) return
  escena.fiestaFinal = true
  escena.enTransicion = true
  escena.pausaCelebracion = false
  escena.viento.fase = 'espera'
  escena.destinoLana = null
  escena.prendaLana = null
  escena.bocaLana.setVisible(false)
  escena.signoLana.setVisible(false)
  if (escena.volumenViento) escena.volumenViento.gain.value = 0
  escena.tweens.killTweensOf([escena.figuraInti, escena.lana])
  escena.figuraInti.setPosition(INTI.x, INTI.y).setScale(1).setAngle(0).setVisible(false)
  const viva = vidaActiva()
  const inti = crearBaileInti(escena, viva)
  escena.musica.iniciar()
  escena.musica.final()
  // El baúl está a la derecha: Lana celebra por el lado izquierdo libre.
  const destino = { x: INTI.x - 160, y: INTI.y }
  const cintas = escena.add.graphics()
  cintas.fillStyle(COLORES[0]).fillTriangle(-4, 0, -18, 36, -2, 30)
  cintas.fillStyle(COLORES[1]).fillTriangle(4, 0, 19, 34, 3, 30)
  const mono = escena.add.graphics()
  mono.fillStyle(COLORES[0]).fillTriangle(0, 0, -26, -14, -26, 14)
  mono.fillStyle(COLORES[1]).fillTriangle(0, 0, 26, -14, 26, 14)
  mono.fillStyle(COLORES[0]).fillCircle(0, 0, 8)
  const liston = escena.add.container(0, 0, [cintas, mono]).setScale(0.8)
  const papelitos = Array.from({ length: 40 }, (_, i) => escena.add.rectangle(0, 0, 8 + i % 4, 14, COLORES[i % COLORES.length]).setScrollFactor(0).setDepth(3800))
  escena.festejo = { inicio: escena.time.now, inti, destino, liston, cintas, papelitos, llegada: null }
  if (!viva) escena.lana.setPosition(destino.x, destino.y)
  escena.decir(escena.paquete.cierre?.mensaje || FRASES.cierre)
  escena.time.delayedCall(5500, () => escena.decir(FRASES.final))
  // El HUD no expone el final de voz: esperamos también a que la voz web se calle.
  const terminar = () => {
    if (globalThis.speechSynthesis?.speaking) { escena.time.delayedCall(250, terminar); return }
    cerrarFiesta(escena)
    escena.emitir('fin', { nivel: 3 })
  }
  escena.time.delayedCall(11000, terminar)
}

export function actualizarFiesta(escena, segundos) {
  const fiesta = escena.festejo
  if (!fiesta) return
  const viva = vidaActiva()
  const ms = viva ? escena.time.now - fiesta.inicio : 0
  const tiempo = ms / 1000
  actualizarBaileInti(fiesta.inti, escena.altoImagenInti, ms, viva)
  const dx = fiesta.destino.x - escena.lana.x, dy = fiesta.destino.y - escena.lana.y
  const distancia = Math.hypot(dx, dy)
  if (distancia > 1 && fiesta.llegada === null) {
    const paso = viva ? Math.min(1, 230 * segundos / distancia) : 1
    escena.lana.x += dx * paso; escena.lana.y += dy * paso
    escena.lana.animar(viva, dx < 0 ? -1 : 1, escena.time.now)
  } else {
    escena.lana.animar(false, 1, escena.time.now)
    if (fiesta.llegada === null) {
      fiesta.llegada = escena.time.now
      fiesta.escalaLana = escalaDe(escena.lana)
    }
    const transcurrido = escena.time.now - fiesta.llegada
    const salto = viva && transcurrido < 2 * DURACION_SALTO ? transcurrido % DURACION_SALTO : DURACION_SALTO
    saltar(escena.lana, salto, fiesta.destino.y, 18, fiesta.escalaLana)
  }
  Object.assign(escena.estadoLana, { x: escena.lana.x, y: escena.lana.y, estado: 'fiesta' })
  escena.lana.setDepth(escena.lana.y)
  const escalaY = fiesta.escalaLana ? escena.lana.scaleY / fiesta.escalaLana.y : 1
  fiesta.liston.setPosition(escena.lana.x, escena.lana.y - 45 * escalaY).setDepth(escena.lana.depth + 1)
  fiesta.cintas.angle = viva ? Math.sin(tiempo * 5) * 12 : 0
  for (const [i, papel] of fiesta.papelitos.entries()) {
    const ancho = escena.scale.width, alto = escena.scale.height
    papel.setPosition((i * 137 + Math.sin(tiempo * 2 + i) * 28 + ancho) % ancho, (i * 83 + tiempo * (85 + i % 5 * 15)) % (alto + 40) - 20)
    papel.angle = i * 23 + tiempo * (90 + i % 3 * 35)
  }
}
