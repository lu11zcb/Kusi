// Cada compás tiene dos tiempos: corchea con puntillo y semicorchea por tiempo.
export const ESCALA = [440, 523.25, 587.33, 659.25, 783.99]
export const MELODIA = [[0, 1, 2, 4], [3, 2, 1, 0], [2, 3, 4, 3], [2, 1, 0, 0]].map(
  (notas) => notas.map((nota, i) => ({ frecuencia: ESCALA[nota], tiempos: i % 2 ? 0.25 : 0.75 })),
)
