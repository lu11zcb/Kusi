const AGUA = 0x79d9f5
const BRILLO = 0xeafcff
const lados = [-1, 1]

export function dibujarFuente(dibujo, pileta, tiempo) {
  const ancho = pileta.displayWidth, alto = pileta.displayHeight
  // Las fracciones se miden en la imagen entera, incluido su margen transparente.
  const x = (fx) => pileta.x + (fx - pileta.originX) * ancho
  const y = (fy) => pileta.y + (fy - pileta.originY) * alto
  const punto = (fx, fy) => ({ x: x(fx), y: y(fy) })
  dibujo.clear()
  dibujo.fillStyle(0x4ab7df, 1).fillEllipse(x(0.5), y(0.421), ancho * 0.237, alto * 0.051)
  dibujo.fillStyle(AGUA, 1).fillEllipse(x(0.5), y(0.418), ancho * 0.219, alto * 0.037)
  dibujo.fillStyle(BRILLO, 0.88).fillEllipse(x(0.49 + Math.sin(tiempo * 1.3) * 0.037), y(0.411), ancho * 0.072, alto * 0.008)

  for (const lado of lados) {
    for (let i = 0; i < 2; i++) {
      const fase = (tiempo * 0.95 + i / 2) % 1
      dibujo.lineStyle(1.2, BRILLO, (1 - fase) * 0.8)
        .strokeEllipse(x(0.5 + lado * 0.22), y(0.665), ancho * (0.021 + fase * 0.077), alto * (0.008 + fase * 0.028))
    }
    for (let i = 0; i < 2; i++) {
      const caer = (t) => punto(
        0.5 + lado * (0.17 + 0.05 * t + Math.sin(Math.PI * t) * 0.023 + i * 0.012 * (1 - t)),
        0.45 + 0.21 * t * t,
      )
      hiloDeAgua(dibujo, caer, tiempo * 1.18 + i * 0.11, 0.9, 10)
    }
  }
  const chorro = (t) => punto(0.5 + 0.075 * t ** 1.3, 0.40 + 0.021 * t - 0.11 * Math.sin(t * Math.PI))
  hiloDeAgua(dibujo, chorro, tiempo * 1.4, 1.25, 9)
}

function trazar(dibujo, punto, desde, hasta, pasos) {
  const inicio = punto(desde)
  dibujo.beginPath().moveTo(inicio.x, inicio.y)
  for (let i = 1; i <= pasos; i++) {
    const p = punto(desde + (hasta - desde) * i / pasos)
    dibujo.lineTo(p.x, p.y)
  }
  dibujo.strokePath()
}

function hiloDeAgua(dibujo, punto, tiempo, grosor, gotas) {
  dibujo.lineStyle(grosor * 2, AGUA, 0.8)
  trazar(dibujo, punto, 0, 1, 12)
  for (let i = 0; i < gotas; i++) {
    const t = (tiempo + i / gotas) % 1
    const hasta = Math.min(1, t + 0.75 / gotas)
    dibujo.lineStyle(grosor * 2.7, BRILLO, 0.82)
    trazar(dibujo, punto, t, hasta, 3)
    dibujo.lineStyle(grosor * 1.2, AGUA, 1)
    trazar(dibujo, punto, t, hasta, 3)
  }
}
