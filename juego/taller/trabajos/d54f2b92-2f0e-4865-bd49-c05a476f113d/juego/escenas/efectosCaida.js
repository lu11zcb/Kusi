export function salpicarPoza(escena, x, y) {
  for (let i = 0; i < 7; i += 1) {
    const lado = i - 3
    const gota = escena.add.circle(x, y, 4 + i % 3, 0xb4f4f4).setDepth(12).setStrokeStyle(2, 0x3099aa)
    escena.tweens.addCounter({
      from: 0, to: 1, duration: 430,
      onUpdate: (tween) => {
        const t = tween.getValue()
        gota.setPosition(x + lado * 21 * t, y - (48 - 5 * Math.abs(lado)) * 4 * t * (1 - t)).setAlpha(1 - t)
      },
      onComplete: () => gota.destroy(),
    })
  }
  const burbuja = escena.add.circle(x + 21, y - 9, 11, 0xb4f4f4, 0.45).setDepth(12).setStrokeStyle(2, 0xeafcfa)
  escena.tweens.add({
    targets: burbuja, y: y - 65, scale: 1.22, alpha: 0, delay: 180, duration: 430,
    onComplete: () => burbuja.destroy(),
  })
}
