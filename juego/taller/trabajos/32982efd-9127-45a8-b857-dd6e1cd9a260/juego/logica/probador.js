// La separación mayor evita reabrir el probador al pulsar Volver.
export function accesoProbador(distancia, carga, bloqueado) {
  const bloqueo = bloqueado && distancia <= 180
  return { bloqueado: bloqueo, abrir: !!carga && !bloqueo && distancia < 130 }
}

export function areaDeToque(zona, alto, x, y) {
  return {
    x: x + (zona.x + zona.ancho / 2 - 0.5) * alto,
    y: y + (zona.y + zona.alto / 2 - 0.96) * alto,
    ancho: Math.max(64, zona.ancho * alto),
    alto: Math.max(64, zona.alto * alto),
  }
}
