import { sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import { salpicar } from '../efectos/escarcha.js'
import { CICLOS, MUNDO, alturaBallena, avanzarCiclo, crearCiclo, edadDelCiclo } from '../logica/mundoVivo.js'
import { piezaMundo } from './piezaMundo.js'

const DEMORA_CANTO = 0.46
const DURACION_SALTO = 1.55

function crearBarco(escena) {
  const sitio = MUNDO.barco
  const base = escena.add.container(sitio.x, sitio.y).setDepth(1)
  sombraBajo(escena, base, { ancho: 136, alto: 6, alfa: 0.12 }).setOrigin(0.5, 0.15)
  const dibujo = piezaMundo(escena, 'barco-expedicion', { ...sitio, x: 0, y: 0 },
    { origenY: 187, color: 0xcf6a63, alto: 84 })
  const humo = escena.add.graphics().setDepth(1.1)
  base.add(dibujo)
  return (tiempo, edad) => {
    base.y = sitio.y + 2 * Math.sin(tiempo * 1.45)
    base.angle = 1.5 * Math.sin(tiempo * 1.15)
    humo.clear()
    if (edad === null) return
    const chimenea = base.getWorldTransformMatrix().transformPoint(3, -113)
    for (let i = 0; i < 4; i++) {
      const progreso = (edad - i * 0.13) / 1.9
      if (progreso < 0 || progreso > 1) continue
      humo.fillStyle(0xe6e1e6, 0.55 * (1 - progreso))
      humo.fillCircle(chimenea.x - progreso * 30 + i * 2, chimenea.y - progreso * 40, 3 + 11 * progreso)
    }
  }
}

function crearEstacion(escena) {
  const sitio = MUNDO.estacion
  const hielo = piezaMundo(escena, 'tempano', { ...sitio, ancho: 105 }, { origenY: 112, color: 0xb3d8eb, alto: 12 })
  hielo.setTint?.(0xb3d8eb)
  hielo.setDepth(0.9)
  const casa = piezaMundo(escena, 'estacion-antartica', sitio, { origenY: 242, color: 0xec995d, alto: 61 }).setDepth(1)
  sombraBajo(escena, casa, { ancho: 43, alto: 5, alfa: 0.16 })
  const luz = escena.add.ellipse(sitio.x + 13, sitio.y - 25, 7, 6, 0xffdf9f, 0.2).setDepth(1.1)
  const ondear = escena.vida && escena.estado.nivel === 3 && casa.width === 256 && casa.height === 256
    ? prepararBandera(escena, casa) : null
  return (tiempo, viento) => {
    luz.setAlpha(0.15 + 0.57 * (1 + Math.sin(tiempo * 1.6)) / 2)
    ondear?.(tiempo, viento)
  }
}

function prepararBandera(escena, casa) {
  const telaX = 177
  const copiar = () => escena.add.image(casa.x, casa.y, 'estacion-antartica')
    .setOrigin(casa.originX, casa.originY).setScale(casa.scaleX, casa.scaleY).setDepth(1).setVisible(false)
  const costado = copiar().setCrop(telaX, 101, 256 - telaX, 155)
  const tela = Array.from({ length: 6 }, (_, i) => copiar().setCrop(telaX + i * 8, 55, 8, 46))
  let animada = false

  return (tiempo, viento) => {
    const visible = viento > 0
    if (animada !== visible) {
      animada = visible
      if (visible) casa.setCrop(0, 0, telaX, 256)
      else casa.setCrop()
      costado.setVisible(visible)
      for (const franja of tela) franja.setVisible(visible)
    }
    // Cada franja se mueve un poco más lejos del asta, que se queda fija.
    if (visible) tela.forEach((franja, i) => {
      franja.y = casa.y + 0.58 * i * viento * Math.sin(tiempo * 18 - i * 0.8)
    })
  }
}

function crearBallena(escena) {
  const { x, y: agua, ancho } = MUNDO.ballena
  const escala = ancho / 190
  const alto = 91 * escala
  const clave = 'ballena'
  const dibujo = piezaMundo(escena, clave, MUNDO.ballena, { origenY: 176, color: 0x6e89a9, alto })
    .setDepth(1.2).setAlpha(0.83)
  const aguaViva = escena.add.graphics().setDepth(1.3)
  const notas = [0, 1, 2].map(() => piezaMundo(escena, 'nota-hielo', { x, y: agua, ancho: 17 },
    { origenY: 128, color: 0xf5faff, alto: 12 }).setDepth(1.4).setVisible(false))

  return (edad, edadCanto, salto = null) => {
    const altura = (salto === null ? alturaBallena(edad) : 215 * 4 * salto * (1 - salto)) * escala
    dibujo.setVisible(altura > 0)
    const fondo = agua + alto - altura
    if (escena.textures.exists(clave)) {
      dibujo.y = fondo
      // El dibujo conserva su posición y se corta justo en la superficie del agua.
      const corte = Math.floor(176 + (agua - fondo) / dibujo.scaleY)
      dibujo.setCrop(0, 0, 256, Math.max(0, Math.min(256, corte)))
    } else {
      dibujo.y = Math.min(agua, fondo)
      dibujo.setScale(1, Math.max(0.01, Math.min(1, altura / alto)))
    }

    aguaViva.clear()
    if (edad !== null && edad < 2.6) {
      const ola = edad / 2.6
      aguaViva.lineStyle(2, 0xd7f4ff, 0.6 * (1 - ola))
      aguaViva.strokeEllipse(x + 5, agua + 2, (25 + ola * 153) * escala, (4 + ola * 11) * escala)
      for (let i = 0; i < 9; i++) {
        const t = edad - 0.65 - (i % 3) * 0.07
        if (t < 0 || t > 1.15) continue
        const sube = 106 * t - 92 * t ** 2
        aguaViva.fillStyle(0xe1f8ff, 0.67 * (1 - t / 1.15))
        aguaViva.fillCircle(x + (24 + (i - 4) * 10 * t) * escala, agua - (55 + sube) * escala, 2.2 * escala)
      }
    }
    notas.forEach((nota, i) => {
      const t = edadCanto - DEMORA_CANTO - i * 0.19
      const visible = t >= 0 && t < 1.25
      nota.setVisible(visible)
      if (visible) nota.setPosition(x + (24 + i * 20 + 13 * t) * escala, agua - (57 + 35 * t) * escala)
        .setAngle(i * 13 - 12).setAlpha(Math.min(1, t * 8, (1.25 - t) * 3))
    })
  }
}

export function crearLejos(escena, azar = Math.random) {
  const barco = crearBarco(escena)
  const estacion = crearEstacion(escena)
  const dibujarBallena = crearBallena(escena)
  let ballena = crearCiclo(CICLOS.ballena, azar)
  let humo = crearCiclo(CICLOS.humo, azar)
  let canto = -Infinity
  let porCantar = false
  let saltoDesde = null
  let edad = escena.vida ? 0.22 : 0.6
  dibujarBallena(edad, Infinity)

  return {
    actualizar(tiempo, viento) {
      if (!escena.vida) return
      ballena = avanzarCiclo(ballena, CICLOS.ballena, tiempo, azar)
      humo = avanzarCiclo(humo, CICLOS.humo, tiempo, azar)
      edad = edadDelCiclo(ballena, CICLOS.ballena, tiempo)
      barco(tiempo, edadDelCiclo(humo, CICLOS.humo, tiempo))
      estacion(tiempo, viento)
      const edadCanto = tiempo - canto
      if (saltoDesde !== null) {
        const salto = (tiempo - saltoDesde) / DURACION_SALTO
        dibujarBallena(null, Infinity, Math.min(1, salto))
        if (salto >= 1) {
          saltoDesde = null
          ballena = { inicio: -Infinity, siguiente: tiempo + crearCiclo(CICLOS.ballena, azar).siguiente }
          edad = null
          salpicar(escena, MUNDO.ballena.x, MUNDO.ballena.y, 18)
        }
      } else {
        dibujarBallena(edad === null ? null : edad + (ballena.inicio === 0 ? 0.22 * Math.max(0, 1 - edad) : 0), edadCanto)
      }
      if (porCantar && edadCanto >= DEMORA_CANTO) {
        porCantar = false
        escena.sonidos.ballena()
      }
    },
    ballenaCanta(tiempo) {
      if (!escena.vida) return
      canto = tiempo
      porCantar = true
      ballena = { inicio: tiempo, siguiente: crearCiclo(CICLOS.ballena, azar).siguiente + tiempo }
    },
    ballenaSalta(tiempo) {
      if (!escena.vida) return
      saltoDesde = tiempo
      porCantar = false
      canto = -Infinity
    },
    estado() {
      return { fase: !escena.vida ? 'quieta' : saltoDesde !== null ? 'saltando' :
        edad === null ? 'sumergida' : edad < 0.65 ? 'saliendo' :
        edad < 1.85 ? 'soplando' : 'hundiendose', x: MUNDO.ballena.x, y: MUNDO.ballena.y, edad }
    },
  }
}
