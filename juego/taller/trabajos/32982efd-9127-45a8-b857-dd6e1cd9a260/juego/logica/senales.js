// La caída se separa de las dos esquinas ocupadas por la interfaz.
export function ajustarCaida(x, y, vista) {
  const sx = x - vista.x, sy = y - vista.y
  if (sy < 285) {
    if (sx > vista.ancho - 400) x -= 150
    else if (sx < 160) x += 150
    y += 150
  }
  return { x, y }
}

// Dónde va la flecha de algo que está fuera de la pantalla: en el borde, en la dirección de la cosa vista desde el
// centro (el equipo la vio en el medio de la pantalla y parecía otra cosa del mundo). Se queda a 56 px del borde y
// se aparta de lo que ocupa la interfaz: el retrato y el globo de Kusi (arriba a la izquierda), los botones y los
// indicadores (arriba a la derecha) y el joystick (abajo a la izquierda).
export const MARGEN_FLECHA = 56
export function lugarDeFlecha(dx, dy, ancho, alto) {
  const cx = ancho / 2, cy = alto / 2
  const limiteX = cx - MARGEN_FLECHA, limiteY = cy - MARGEN_FLECHA
  const factor = Math.min(limiteX / (Math.abs(dx) || 1e-6), limiteY / (Math.abs(dy) || 1e-6))
  let x = cx + dx * factor, y = cy + dy * factor
  // Arriba: debajo del globo de Kusi (hasta x 720) y de los botones (desde x ancho - 290), a y 175; entre los dos, el
  // borde de arriba está libre. A la derecha, debajo de los indicadores (desde x ancho - 400), a y 290.
  if (y < 175 && (x < 720 || x > ancho - 290)) y = 175
  if (x > ancho - 400 && y < 290) y = 290
  // Abajo a la izquierda: a la derecha del joystick.
  if (x < 250 && y > alto - 250) x = 250
  return { x, y }
}
