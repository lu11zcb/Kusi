import { agradecerInti, cerrarGloboProbador } from './globoInti.js'
import { entregarRegalo } from './regaloInti.js'
import { crearDibujoInti, cambiarDibujoInti, caraDeInti, mostrarFrioInti } from './vidaInti.js'
import { estiloTexto } from '#kit/reproductor/medidas.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { terminarGestoInti } from './gestosInti.js'
import { ZONAS_INTI } from '../datos/zonasInti.js'
import { ORDEN_ROPA, PONERSE, parteDeZona, partesDelNivel } from '../datos/partes.js'
import { ponerPrenda, FRASES } from '../logica/fases.js'
import { estadoInti } from '../logica/estadoInti.js'
import { accesoProbador, areaDeToque } from '../logica/probador.js'
import { INTI } from '../datos/plaza.js'
import { PRENDA_TUTORIAL } from './tutorialTraje.js'

const ALTO = 560 / 0.92
const BASE = 0.96
const X = 640
const Y = 700
// Las capas comparten el marco de Inti para calzar en su cuerpo sin ajustes.
export function dibujarRopa(escena, figura, alto, base, capas, ropaAnterior = []) {
  const claves = ORDEN_ROPA
    .filter((prenda) => prenda === 'sombrero' ? escena.estado.puestas.includes(prenda) : capas.includes(prenda))
    .map((prenda) => 'puesta-' + prenda)
  const conservadas = ropaAnterior.filter((imagen) => claves.includes(imagen.texture.key))
  for (const imagen of ropaAnterior) {
    if (!conservadas.includes(imagen)) imagen.destroy()
  }
  // La ropa ocupa los últimos lugares del contenedor, después del cuerpo y la cara.
  const inicioRopa = figura.length - conservadas.length
  const prendas = []
  for (const clave of claves) {
    let imagen = conservadas.find((capa) => capa.texture.key === clave)
    if (!imagen) {
      imagen = escena.add.image(0, 0, clave).setOrigin(0.5, base).setDisplaySize(alto, alto)
      figura.addAt(imagen, inicioRopa + prendas.length)
    }
    prendas.push(imagen)
  }
  return prendas
}

export function actualizarFrioProbador(escena) {
  const p = escena.probador
  if (!vidaActiva() || p.ocupado || escena.time.now < p.proximoFrio) return
  const faltan = partesDelNivel(escena.estado.nivel).some(({ prenda }) => !escena.estado.puestas.includes(prenda))
  if (!faltan) return
  mostrarFrioInti(escena)
}

export function cerrarProbador(escena) {
  const p = escena.probador
  if (!p) return
  escena.probador = null
  if (!p.capa.scene) return
  cerrarGloboProbador(escena, p)
  escena.actualizarPuestas()
  p.cierre?.remove()
  p.vueloRegalo?.remove()
  p.inactividad?.remove()
  escena.input.off('pointerdown', p.tocado)
  for (const objeto of p.volver) objeto.destroy()
  escena.tweens.killTweensOf([p.figura, p.carga, ...p.ropa, ...Object.values(p.bordes).flat(), ...p.chispas])
  p.capa.destroy(true)
  for (const control of p.controles) control.objeto.setVisible(control.visible)
  if (escena.cargada) escena.cargada.objeto.setVisible(true)
  if (p.regaloEntregado?.id === 'flauta') {
    const { id, origen } = p.regaloEntregado
    escena.crearSuelto(id, origen.x, origen.y, origen)
  }
  if (globalThis.window.__traje_inti) globalThis.window.__traje_inti.probador = false
}

export function actualizarAccesoProbador(escena) {
  const acceso = accesoProbador(Math.hypot(escena.posicion.x - INTI.x, escena.posicion.y - INTI.y), escena.cargada, escena.bloqueoProbador)
  escena.bloqueoProbador = acceso.bloqueado
  if (acceso.abrir && !escena.enTransicion && !escena.fiestaFinal) abrirProbador(escena)
}

export function crearAcercamientoInti(escena) {
  const capa = escena.add.container(0, 0).setScrollFactor(0).setDepth(3500)
  const velo = escena.add.rectangle(0, 0, escena.scale.width, escena.scale.height, 0x1d2b1a, 0.45).setOrigin(0).setScrollFactor(0)
  const figura = escena.add.container(X, Y)
  capa.add([velo, figura])
  const { textura, capas } = estadoInti(escena.estado.puestas)
  const dibujoInti = crearDibujoInti(escena, figura, ALTO, BASE, textura)
  const ropa = dibujarRopa(escena, figura, ALTO, BASE, capas)
  // El kit expone la lectura del joystick, pero sus dibujos siguen en la escena.
  const controles = escena.children.list.filter((objeto) => ['joystick-base', 'joystick-perilla'].includes(objeto.texture?.key)).map((objeto) => ({ objeto, visible: objeto.visible }))
  for (const control of controles) control.objeto.setVisible(false)
  return { capa, figura, dibujoInti, ropa, controles, alto: ALTO }
}

function abrirProbador(escena) {
  escena.bloqueoProbador = true
  // La consigna se muestra antes de armar las zonas. Sin «fijo»: un globo fijo se quedaba con «Toca la parte…»
  // después de cerrar el probador; si el niño la necesita otra vez, está el botón Escuchar.
  const regalo = FRASES.darRegalo[escena.cargada.id]
  if (!escena.enTutorial || escena.cargada.id !== PRENDA_TUTORIAL) {
    escena.decir(regalo ?? FRASES.dondeVa[escena.cargada.id] ?? 'Toca la parte de Inti donde va.', { tipo: 'pregunta' })
  }
  const { capa, figura, dibujoInti, ropa, controles } = crearAcercamientoInti(escena)
  const carga = escena.add.image(230, 330, escena.cargada.id).setDisplaySize(140, 140)
  capa.add(carga)
  escena.cargada.objeto.setVisible(false)
  const p = { capa, figura, dibujoInti, carga, ropa, controles, proximoFrio: escena.time.now + 350, bordes: {}, zonas: {}, chispas: [], ocupado: false }
  escena.probador = p
  if (escena.volumenViento) escena.volumenViento.gain.value = 0
  if (regalo) {
    const a = areaDeToque({ x: 0, y: 0, ancho: 1, alto: 1 }, ALTO, X, Y)
    p.zonas.inti = a
    const toque = escena.add.zone(a.x, a.y, a.ancho, a.alto).setScrollFactor(0).setInteractive({ useHandCursor: true })
    toque.on('pointerdown', () => tocarZona(escena, 'inti'))
    capa.add(toque)
  } else for (const [id, z] of Object.entries(ZONAS_INTI)) {
    const parte = parteDeZona(id)
    if (!parte || escena.estado.puestas.includes(parte.prenda) || parte.nivel !== escena.estado.nivel) continue
    const a = areaDeToque(z, ALTO, X, Y)
    p.zonas[id] = a
    const borde = escena.add.rectangle(a.x, a.y, z.ancho * ALTO, z.alto * ALTO, 0xffffff, 0.06).setRounded(16).setStrokeStyle(4, 0xffffff).setAlpha(0.5)
    const toque = escena.add.zone(a.x, a.y, a.ancho, a.alto).setScrollFactor(0).setInteractive()
    toque.on('pointerdown', () => tocarZona(escena, id))
    capa.add([borde, toque])
    p.bordes[parte.prenda] ??= []
    p.bordes[parte.prenda].push(borde)
    if (vidaActiva()) escena.tweens.add({ targets: borde, alpha: 0.9, duration: 900, yoyo: true, repeat: -1 })
  }
  // «Volver» es un círculo suelto, sin contenedor: el botón del kit (un contenedor con un rectángulo redondeado
  // adentro) no recibía el toque con la cámara movida, y el niño quedaba atrapado (correcciones.md, 40).
  const xVolver = escena.scale.width - 65
  const circulo = escena.add.circle(xVolver, 330, 40, 0xf2a33a).setStrokeStyle(4, 0x4b210e)
    .setScrollFactor(0).setDepth(3600).setInteractive({ useHandCursor: true })
  const flecha = escena.add.text(xVolver, 318, '↶', estiloTexto(40, '#4b210e')).setOrigin(0.5).setScrollFactor(0).setDepth(3601)
  const palabra = escena.add.text(xVolver, 348, 'Volver', estiloTexto(18, '#4b210e')).setOrigin(0.5).setScrollFactor(0).setDepth(3601)
  circulo.on('pointerdown', () => { if (!p.ocupado) cerrarProbador(escena) })
  p.volver = [circulo, flecha, palabra]
  const renovar = () => {
    p.inactividad?.remove()
    p.inactividad = escena.time.delayedCall(20000, () => cerrarProbador(escena))
  }
  p.tocado = renovar
  escena.input.on('pointerdown', p.tocado)
  renovar()
  p.empuje = 0
  if (vidaActiva()) {
    figura.setScale(0.94)
    escena.tweens.add({ targets: figura, scale: 1, duration: 200, ease: 'Back.Out' })
    escena.tweens.add({ targets: carga, y: 340, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' })
  }
  if (globalThis.window.__traje_inti) globalThis.window.__traje_inti.probador = true
}

export function tocarZona(escena, id) {
  const p = escena.probador
  if (!p || p.ocupado || !p.zonas[id] || !escena.cargada) return
  if (id === 'inti') {
    entregarRegalo(escena, p, ALTO, () => cerrarProbador(escena))
    return
  }
  const carga = escena.cargada, anterior = escena.estado
  const resultado = ponerPrenda(anterior, carga.id, id)
  escena.estado = resultado.estado
  if (!resultado.evaluacion.correcto || anterior === resultado.estado) {
    escena.sonidos.reproducir('error')
    escena.decir(resultado.frase)
    if (vidaActiva()) escena.tweens.add({ targets: p.carga, angle: 12, duration: 80, yoyo: true, repeat: 3 })
    return
  }
  escena.decir(resultado.frase)
  p.ocupado = true
  terminarGestoInti(p.dibujoInti)
  escena.cargada = null
  carga.objeto.destroy()
  escena.sonidos.reproducir('comer')
  escena.musica.efecto('tin')
  escena.tweens.killTweensOf(p.carga)
  const viva = vidaActiva()
  const destino = p.zonas[id]
  const bordes = p.bordes[carga.id]
  const siguiente = estadoInti(escena.estado.puestas)
  const { capas } = estadoInti(anterior.puestas)
  p.ropa = dibujarRopa(escena, p.figura, ALTO, BASE, [...capas, carga.id], p.ropa)
  const puesta = p.ropa.find((imagen) => imagen.texture.key === 'puesta-' + carga.id)
  const completarPuesta = () => {
    cambiarDibujoInti(p.dibujoInti, siguiente.textura)
    p.ropa = dibujarRopa(escena, p.figura, ALTO, BASE, siguiente.capas, p.ropa)
    escena.actualizarPuestas()
    agradecerInti(escena)
    p.dibujoInti.cara.setTexture(caraDeInti(escena))
    if (!viva) {
      for (const borde of bordes) borde.setAlpha(0)
      return
    }
    escena.tweens.killTweensOf(bordes)
    escena.tweens.add({ targets: bordes, alpha: 0, duration: 200 })
    escena.tweens.add({ targets: p.figura, y: Y - 15, duration: 150, yoyo: true })
    for (let i = 0; i < 8; i++) {
      const angulo = i * Math.PI / 4
      const chispa = escena.add.star(destino.x, destino.y, 4, 2, 6, 0xffdf69)
      p.capa.add(chispa)
      p.chispas.push(chispa)
      escena.tweens.add({
        targets: chispa, x: destino.x + Math.cos(angulo) * 55, y: destino.y + Math.sin(angulo) * 55,
        alpha: 0, duration: 400, ease: 'Sine.Out', onComplete: () => chispa.destroy(),
      })
    }
  }
  if (viva) {
    escena.tweens.add({
      targets: p.carga, x: destino.x, y: destino.y, scaleX: p.carga.scaleX * 0.6, scaleY: p.carga.scaleY * 0.6,
      alpha: 0, duration: 250, onComplete: () => p.carga.destroy(),
    })
    const { desplazamiento, curva } = PONERSE[carga.id]
    puesta.setY(desplazamiento).setAlpha(0)
    escena.tweens.add({
      targets: puesta, y: 0, alpha: { value: 1, duration: 90, ease: 'Linear' },
      delay: 120, duration: 320, ease: curva, onComplete: completarPuesta,
    })
  } else {
    p.carga.destroy()
    completarPuesta()
  }
  // Una vez puesta la última prenda, la transición empieza en ese mismo toque.
  if (escena.estado.fase === 'terminado') escena.terminarNivel()
  else p.cierre = escena.time.delayedCall(900, () => cerrarProbador(escena))
}
