// Dónde va la mano que señala algo del mundo, sin Phaser (se prueba con node --test).
//
// «punto» es la cosa en coordenadas de pantalla; «vista» es el tamaño de la pantalla. Si la cosa se ve, la punta del
// dedo queda justo debajo de ella (la mano no la tapa) y apunta hacia arriba. Si no se ve, la mano espera en el borde,
// dentro de la pantalla, y apunta hacia donde está.

// En el dibujo «mano-guia», el índice apunta arriba a la izquierda: de la palma a la punta hay -135°.
export const ANGULO_DEL_DEDO = -135
export const MARGEN = 70

export function posicionDeSenal({ punto, vista, alto = 0, margen = MARGEN }) {
  const dentro = punto.x >= 0 && punto.x <= vista.ancho && punto.y >= 0 && punto.y <= vista.alto
  if (dentro) {
    // La punta del dedo, bajo la cosa, apunta hacia ella (hacia arriba).
    return { x: punto.x, y: Math.min(vista.alto - margen / 2, punto.y + alto / 2 + 8), giro: -90 - ANGULO_DEL_DEDO, dentro }
  }
  const x = Math.min(vista.ancho - margen, Math.max(margen, punto.x))
  const y = Math.min(vista.alto - margen, Math.max(margen, punto.y))
  const hacia = Math.atan2(punto.y - y, punto.x - x) * 180 / Math.PI
  return { x, y, giro: hacia - ANGULO_DEL_DEDO, dentro }
}
