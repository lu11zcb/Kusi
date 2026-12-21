const DORADO = 0xffdd72

export function actualizarHalo(escena, entrada, visible, ahora) {
  if (!visible) {
    if (entrada.halo) {
      entrada.halo.destroy()
      entrada.halo = null
    }
    return
  }

  const { letra, dibujo } = entrada
  const halo = entrada.halo ??= escena.add.graphics().setDepth(14.5)
  const pulso = escena.vida ? Math.sin(ahora / 115) : 0
  halo.clear().setPosition(letra.x, letra.y).setScale(dibujo.scaleX)
  halo.fillStyle(DORADO, 0.18).fillCircle(0, 0, 66 + 5 * pulso)
  halo.lineStyle(5, DORADO, 0.9).strokeCircle(0, 0, 66 + 5 * pulso)
  if (!escena.vida) return
  for (let i = 0; i < 4; i++) {
    const angulo = Math.PI / 4 + i * Math.PI / 2
    const x = Math.cos(angulo) * 83
    const y = Math.sin(angulo) * 83
    const alfa = 0.58 + 0.38 * Math.sin(ahora / 145 + i * 2)
    halo.fillStyle(DORADO, alfa).fillRect(x - 1.5, y - 6, 3, 12).fillRect(x - 6, y - 1.5, 12, 3)
  }
}
