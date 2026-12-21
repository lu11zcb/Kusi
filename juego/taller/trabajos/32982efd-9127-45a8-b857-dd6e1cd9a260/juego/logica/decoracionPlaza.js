import { INTI, BAUL, ESCONDITES, ADORNOS } from '../datos/plaza.js'

function distanciaAlCamino(p, destino) {
  const dx = destino.x - INTI.x, dy = destino.y + 70 - INTI.y
  const t = Math.max(0, Math.min(1, ((p.x - INTI.x) * dx + (p.y - INTI.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p.x - INTI.x - t * dx, p.y - INTI.y - t * dy)
}
export function zonaLibre(p) {
  if (p.x > 740 && p.x < 1240 && p.y > 540) return false
  if (p.x > 550 && p.x < 1350 && p.y > 250 && p.y < 520) return false
  if ([...ESCONDITES, ...ADORNOS, BAUL].some((objeto) => Math.abs(p.x - objeto.x) < 145 && p.y > objeto.y - objeto.alto - 40 && p.y < objeto.y + 100)) return false
  return ESCONDITES.every((destino) => distanciaAlCamino(p, destino) > 75)
}
// Rectángulos pequeños cubren los caminos diagonales sin cerrar toda la plaza.
export function zonasAProteger() {
  const zonas = [...ESCONDITES, ...ADORNOS, BAUL, INTI].map((p) => ({ x: p.x - 130, y: p.y - p.alto - 30, ancho: 260, alto: p.alto + 120 }))
  for (const destino of ESCONDITES) {
    for (let t = 0; t <= 1; t += 0.05) zonas.push({ x: INTI.x + (destino.x - INTI.x) * t - 65, y: INTI.y + (destino.y + 70 - INTI.y) * t - 65, ancho: 130, alto: 130 })
  }
  zonas.push({ x: 550, y: 250, ancho: 800, alto: 270 }, { x: 740, y: 540, ancho: 500, alto: 540 })
  return zonas
}
