import { ambiente } from '#kit/reproductor/efectos/mundoVivo.js'
import { PANTALLA } from '../datos/escenario.js'
import { CICLOS, MUNDO, avanzarCiclo, crearCiclo, edadDelCiclo } from '../logica/mundoVivo.js'

const OLAS = [
  { x: 39, y: 678, ancho: 145, fase: 0.3 },
  { x: 353, y: 620, ancho: 118, fase: 1.6 },
  { x: 669, y: 693, ancho: 152, fase: 3 },
  { x: 1075, y: 642, ancho: 132, fase: 4.3 },
]

function dibujarMar(mar, tiempo, viento = 0) {
  mar.clear()
  for (const ola of OLAS) {
    const fase = tiempo * 0.85 + ola.fase
    const x = ola.x + 17 * Math.sin(fase)
    const y = ola.y + 4 * Math.sin(fase + 1)
    mar.lineStyle(2.5 + viento, 0xd3f4ff, 0.42 + 0.12 * Math.sin(fase) + 0.2 * viento)
    mar.beginPath()
    mar.moveTo(x, y)
    for (let paso = 1; paso <= 12; paso++) {
      const avance = paso / 12
      const espuma = (4 + 8 * viento) * Math.sin((2 + viento) * Math.PI * avance + fase) * Math.sin(Math.PI * avance)
      mar.lineTo(x + ola.ancho * avance, y + espuma)
    }
    mar.strokePath()
  }

  // El sol está cerca del centro del fondo. Su reflejo se abre hacia adelante.
  for (let i = 0; i < 6; i++) {
    const fase = tiempo * 1.45 + i * 1.7
    const x = 680 + (i % 2 === 0 ? 1 : -1) * i * 9 + 8 * Math.sin(fase)
    mar.fillStyle(0xffebbc, 0.26 + 0.2 * Math.sin(fase))
    mar.fillEllipse(x, 612 + 10 * i, 12 + i * 5, 2 + i * 0.35)
  }
}

function dibujarDestello(hielo, sitio, edad) {
  hielo.clear()
  if (edad === null) return
  const { x, y } = sitio
  const brillo = Math.sin(Math.PI * edad / CICLOS.destello.duracion)
  const radio = 3 + 8 * brillo
  hielo.fillStyle(0xdaf7ff, 0.22 * brillo)
  hielo.fillCircle(x, y, radio * 1.25)
  hielo.fillStyle(0xffffff, 0.88 * brillo)
  hielo.fillTriangle(x, y - radio, x + 2.5, y, x, y + radio)
  hielo.fillTriangle(x, y - radio, x - 2.5, y, x, y + radio)
  hielo.fillTriangle(x - radio * 0.75, y, x, y - 2, x + radio * 0.75, y)
  hielo.fillTriangle(x - radio * 0.75, y, x, y + 2, x + radio * 0.75, y)
}

export function crearMarVivo(escena, azar = Math.random) {
  if (!escena.vida) return null
  const { ancho, alto } = PANTALLA
  // El témpano pasa delante del agua y los artistas delante del hielo brillante.
  const mar = escena.add.graphics().setDepth(6.5)
  const hielo = escena.add.graphics().setDepth(2)
  ambiente(escena, {
    area: { x: 0, y: 617, ancho, alto: 87 }, color: 0xf1fbff, cantidad: 11,
    velocidad: 9, direccion: { x: 1, y: 0 }, escala: [0.51, 1.03], alfa: 0.73, profundidad: 6.6,
  })
  const nieve = ambiente(escena, {
    area: { x: 0, y: 0, ancho, alto }, cantidad: 8,
    velocidad: 19, direccion: { x: 0.45, y: 1 }, escala: [0.92, 1.38], alfa: 0.35, profundidad: 21,
  })

  let ciclo = crearCiclo(CICLOS.destello, azar)
  let sitio = null
  dibujarMar(mar, 0)
  return {
    nieve,
    actualizar(tiempo, viento) {
      dibujarMar(mar, tiempo, viento)
      const siguiente = avanzarCiclo(ciclo, CICLOS.destello, tiempo, azar)
      if (siguiente !== ciclo) {
        ciclo = siguiente
        sitio = MUNDO.destellos[Math.floor(azar() * MUNDO.destellos.length)]
      }
      dibujarDestello(hielo, sitio, edadDelCiclo(ciclo, CICLOS.destello, tiempo))
    },
  }
}
