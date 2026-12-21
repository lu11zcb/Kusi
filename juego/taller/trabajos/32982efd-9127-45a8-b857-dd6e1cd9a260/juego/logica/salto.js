export const DURACION_SALTO = 680

function postura(progreso, desdeX, desdeY, hastaX, hastaY, altura = 0) {
  const t = progreso * progreso * (3 - 2 * progreso)
  return { x: desdeX + (hastaX - desdeX) * t, y: desdeY + (hastaY - desdeY) * t, altura }
}

export function posturaDelSalto(ms, alto) {
  if (ms < 120) return postura(Math.max(0, ms) / 120, 1, 1, 1.06, 0.9)
  if (ms < 480) {
    const t = (ms - 120) / 360
    return postura(Math.min(1, t * 6), 1.06, 0.9, 0.95, 1.08, alto * 4 * t * (1 - t))
  }
  if (ms < 550) return postura((ms - 480) / 70, 0.95, 1.08, 1.04, 0.94)
  return postura(Math.min(1, (ms - 550) / (DURACION_SALTO - 550)), 1.04, 0.94, 1, 1)
}
