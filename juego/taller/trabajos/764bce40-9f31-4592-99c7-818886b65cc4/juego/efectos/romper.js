import { COLOR, estiloTexto } from '#kit/reproductor/medidas.js'
import { ESCENARIO, PANTALLA } from '../datos/escenario.js'
import { vocal } from '../datos/vocales.js'
import { salpicar } from './escarcha.js'

const BLANCO = 0xffffff
const TROZOS = ['trozo-hielo-1', 'trozo-hielo-2', 'trozo-hielo-3']

function dibujarGrietas(escena, bloque, direccion, radio) {
  const grietas = escena.add.graphics().setPosition(bloque.x, bloque.y)
    .setScale(bloque.scaleX).setDepth(bloque.depth + 1)
  const x = Math.cos(direccion) * radio
  const y = Math.sin(direccion) * radio
  for (const [i, desvio] of [-1.35, -0.48, 0.38, 1.25].entries()) {
    const fin = direccion + Math.PI + desvio
    const dx = Math.cos(fin) * 51 - x
    const dy = Math.sin(fin) * 51 - y
    const lado = i % 2 ? 1 : -1
    grietas.beginPath().moveTo(x, y)
      .lineTo(x + dx * 0.25 - dy * 0.1 * lado, y + dy * 0.25 + dx * 0.1 * lado)
      .lineTo(x + dx * 0.49 + dy * 0.07 * lado, y + dy * 0.49 - dx * 0.07 * lado)
      .lineTo(x + dx * 0.75 - dy * 0.05 * lado, y + dy * 0.75 + dx * 0.05 * lado)
      .lineTo(x + dx, y + dy)
    grietas.lineStyle(4.5, 0x4384a7, 0.65).strokePath()
    grietas.lineStyle(2.4, BLANCO, 0.98).strokePath()
  }
  return grietas
}

function lanzarTrozos(escena, x, y) {
  const cantidad = 6 + Math.floor(Math.random() * 3)
  const mar = ESCENARIO.mar.caida
  const desdeY = Math.min(y, mar - 18)
  const distancia = mar - desdeY
  const gravedad = 1000 + 4.1 * distancia
  const giroInicial = Math.random() * Math.PI * 2
  for (let i = 0; i < cantidad; i++) {
    const clave = TROZOS[i % TROZOS.length]
    const tamano = 26 + Math.random() * 22
    const imagen = escena.textures.exists(clave) && escena.textures.get(clave).getSourceImage()?.tagName === 'IMG'
    const trozo = imagen
      ? escena.add.image(x, desdeY, clave).setDisplaySize(tamano, tamano)
      : escena.add.circle(x, desdeY, tamano / 2, 0xb1eeff).setStrokeStyle(2, 0x2f729f)
    const angulo = giroInicial + i * Math.PI * 2 / cantidad
    const vx = Math.cos(angulo) * (165 + Math.random() * 140)
    const vy = -105 + Math.sin(angulo) * 180
    const giro = angulo + (Math.random() - 0.5) * 2
    const rotacion = (i % 2 ? 1 : -1) * (3.5 + Math.random() * 5)
    const vuelo = (Math.sqrt(vy ** 2 + 2 * gravedad * distancia) - vy) / gravedad
    const reloj = { t: 0 }
    const limitarX = (t) => Math.max(12, Math.min(PANTALLA.ancho - 12, x + vx * t))
    trozo.setDepth(17).setRotation(giro)
    escena.tweens.add({ targets: reloj, t: vuelo, duration: vuelo * 1000,
      onUpdate: () => {
        const { t } = reloj
        trozo.setPosition(limitarX(t), desdeY + vy * t + gravedad * t ** 2 / 2)
          .setRotation(giro + rotacion * t)
      },
      onComplete: () => {
        trozo.destroy()
        salpicar(escena, limitarX(vuelo), mar, 3, 0.35)
      },
    })
  }
}

function polvoYDestellos(escena, x, y) {
  for (let i = 0; i < 20; i++) {
    const angulo = i * Math.PI / 10 + Math.random() * 0.32
    const alcance = 28 + Math.random() * 70
    const punto = escena.add.circle(x, y, 1.5 + Math.random() * 3.5, BLANCO, 0.82).setDepth(18)
    escena.tweens.add({ targets: punto, x: x + Math.cos(angulo) * alcance, y: y + Math.sin(angulo) * alcance,
      scale: 0.3, alpha: 0, duration: 320 + Math.random() * 190, ease: 'Quad.Out',
      onComplete: () => punto.destroy() })
  }
  for (let i = 0; i < 5; i++) {
    const angulo = i * Math.PI * 2 / 5 + 0.3
    const luz = escena.add.graphics().setDepth(19).setPosition(x + Math.cos(angulo) * 37, y + Math.sin(angulo) * 37)
    luz.fillStyle(BLANCO, 1).fillEllipse(0, 0, 3, 17).fillEllipse(0, 0, 14, 3)
    luz.setAlpha(0.2).setScale(0.6)
    escena.tweens.add({ targets: luz, alpha: 0.92, scale: 1.15, duration: 105, delay: i * 32,
      yoyo: true, onComplete: () => luz.destroy() })
  }
}

function liberarLetra(escena, x, y, escala, id, regreso) {
  const vocalLiberada = vocal(id)
  if (!vocalLiberada) return
  const halo = escena.add.graphics().setPosition(x, y).setScale(escala).setDepth(18)
  for (let i = 0; i < 9; i++) halo.fillStyle(0xffdf80, 0.07).fillCircle(0, 0, 24 + i * 4)
  const letra = escena.add.text(x, y, vocalLiberada.letra, estiloTexto(78, COLOR.tinta,
    { fontStyle: '700', stroke: '#fff2b3', strokeThickness: 4 }))
    .setOrigin(0.5).setScale(escala).setDepth(19)
  escena.tweens.add({ targets: [halo, letra], y: y - 40, scale: escala * 1.14, duration: 260, ease: 'Quad.Out',
    onComplete: () => {
      halo.destroy()
      letra.destroy()
      const nota = escena.add.image(x, y - 40, 'nota-hielo').setDisplaySize(39, 39).setDepth(19)
      escena.tweens.add({ targets: nota, ...regreso.destino, duration: 450, ease: 'Cubic.Out',
        onComplete: () => regreso.alCoro(() => {
          if (!regreso.alMarcador) {
            nota.destroy()
            return
          }
          nota.setDepth(3999)
          escena.tweens.add({ targets: nota, x: escena.scale.width - 234, y: 196, duration: 350, ease: 'Cubic.Out',
            onComplete: () => { nota.destroy(); regreso.alMarcador() } })
        }) })
    },
  })
}

export function romperHielo(escena, bloque, id, golpe, regreso) {
  const { x, y, scaleX: escala } = bloque
  if (!escena.vida) {
    bloque.destroy()
    liberarLetra(escena, x, y, escala, id, regreso)
    return
  }
  const dx = golpe.x - x
  const dy = golpe.y - y
  const direccion = Math.atan2(dy, dx)
  // La bola colisiona por su centro. El inicio de la grieta queda dentro de la cara del hielo.
  const radio = Math.min(47, Math.hypot(dx, dy) / escala)
  const impactoX = x + Math.cos(direccion) * radio * escala
  const impactoY = y + Math.sin(direccion) * radio * escala
  const grietas = dibujarGrietas(escena, bloque, direccion, radio)
  escena.tweens.add({ targets: [bloque, grietas], x: x + 2, duration: 20, yoyo: true, repeat: 2,
    onComplete: () => {
      grietas.destroy()
      bloque.destroy()
      lanzarTrozos(escena, impactoX, impactoY)
      polvoYDestellos(escena, impactoX, impactoY)
      escena.time.delayedCall(70, () => liberarLetra(escena, x, y, escala, id, regreso))
    },
  })
}
