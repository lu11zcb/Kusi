import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { estiloTexto } from '#kit/reproductor/medidas.js'
import { FRASES } from '../logica/fases.js'
import { hablarInti } from './globoInti.js'
import { caraDeInti } from './vidaInti.js'
import { animarGestoInti, terminarGestoInti } from './gestosInti.js'

const ANCHO_FLAUTA = 0.22
const ANCHO_VISIBLE_FLAUTA = 0.78
const BOCA = 0.375
const CENTRO_FLAUTA = 0.455
const COLORES_NOTAS = ['#f45b55', '#ffd84e', '#58caff']

export function entregarRegalo(escena, p, alto, cerrar) {
  const regalo = escena.cargada
  const { id, origen } = regalo
  const programar = (ms, accion) => { p.cierre = escena.time.delayedCall(ms, accion) }
  p.ocupado = true
  p.regaloEntregado = { id, origen }
  escena.cargada = null
  regalo.objeto.destroy()
  const terminar = () => {
    p.carga.setVisible(false)
    hablarInti(escena, FRASES.inti[id])
    programar(1350, cerrar)
  }
  const dibujo = p.dibujoInti
  escena.felizHasta = escena.time.now + 4000
  dibujo.cara.setTexture(caraDeInti(escena))
  if (!vidaActiva()) { terminar(); return }

  const esManzana = id === 'manzana'
  const escala = esManzana ? 42 : alto * ANCHO_FLAUTA / ANCHO_VISIBLE_FLAUTA
  escena.tweens.killTweensOf([p.figura, p.carga])
  p.figura.setX(dibujo.x).setScale(1)
  terminarGestoInti(dibujo)
  // La boca y la zampoña conservan su altura dentro del marco de Inti.
  const altura = esManzana ? BOCA : CENTRO_FLAUTA
  const { x, y } = p.figura.getWorldTransformMatrix().transformPoint(0, (altura - dibujo.cuerpo.originY) * alto)
  const origenRegalo = { x: p.carga.x, y: p.carga.y }
  const vuelo = { avance: 0 }
  const llevar = () => {
    p.carga.setPosition(
      origenRegalo.x + (x - origenRegalo.x) * vuelo.avance,
      origenRegalo.y + (y - origenRegalo.y) * vuelo.avance,
    )
    const lado = 140 + (escala - 140) * vuelo.avance
    p.carga.setDisplaySize(lado, lado)
  }
  p.vueloRegalo = escena.tweens.add({
    targets: vuelo, avance: 1, duration: 330, ease: 'Sine.InOut', onUpdate: llevar,
    onComplete: () => {
      p.vueloRegalo = null
      p.carga.setVisible(false)
      const alCuadro = (paso) => {
        if (esManzana) {
          if (paso % 2) soltarMigas(escena, p, x, y)
        } else {
          if (paso === 0) escena.musica.efecto('flauta')
          const lado = paso % 2 ? -1 : 1
          subirSimbolo(escena, p, x + lado * 40, y - 43, '♪', COLORES_NOTAS[paso % COLORES_NOTAS.length], lado * 50, 34, 4)
        }
      }
      const alTerminar = () => {
        if (esManzana) subirSimbolo(escena, p, x + 22, y - 24, '♥', '#ff707f', 0)
        terminar()
      }
      if (!animarGestoInti(escena, dibujo, esManzana ? 'comer' : 'flauta', alCuadro, alTerminar)) {
        escena.tweens.add({ targets: p.figura, y: p.figura.y - 15, duration: 150, yoyo: true, onComplete: terminar })
      }
    },
  })
}

function soltarMigas(escena, p, x, y) {
  for (let i = 0; i < 3; i++) {
    const miga = escena.add.circle(x + (i - 1) * 8, y + 5, 2 + i % 2, i === 1 ? 0xd45a3d : 0xffd68b)
    p.capa.add(miga)
    p.chispas.push(miga)
    escena.tweens.add({
      targets: miga, x: miga.x + (i - 1) * 24, y: y + 46 + i * 8, alpha: 0, duration: 420, onComplete: () => miga.destroy(),
    })
  }
}

function subirSimbolo(escena, p, x, y, simbolo, color, lado, tamano = 46, grosor = 3) {
  const signo = escena.add.text(x, y, simbolo, estiloTexto(tamano, color, { stroke: '#4b210e', strokeThickness: grosor })).setOrigin(0.5)
  p.capa.add(signo)
  p.chispas.push(signo)
  escena.tweens.add({
    targets: signo, x: x + lado, y: y - 90, alpha: 0, duration: 950, ease: 'Sine.Out', onComplete: () => signo.destroy(),
  })
}
