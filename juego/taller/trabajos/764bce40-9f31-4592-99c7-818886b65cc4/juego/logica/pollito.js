// El camino termina en el agua delante de los escalones del fondo.
export const SITIO_POLLITO = { entrada: 1326, vuelta: 1160, borde: 600, pie: 549, aguaX: 535, aguaY: 626, ancho: 70 }
const VELOCIDAD = 171
const PREPARACION = 0.22
const ZAMBULLIDA = 0.76
const DESCENSO = 0.39
const SUBIDA = 0.36
const SALIDA = 0.91
const BALANCEO = [0, 1, 2, 1]
const mezclar = (a, b, t) => a + (b - a) * t

export function esperaDelPollito(azar) {
  return 3 + 2 * azar()
}

export function duracionPollito(desde, hasta, espera) {
  return (desde + hasta - 2 * SITIO_POLLITO.borde) / VELOCIDAD + PREPARACION + ZAMBULLIDA + espera + SALIDA
}

export function posePollito(edad, espera, desde, hasta, indice = 0) {
  const { borde, pie, aguaX, aguaY } = SITIO_POLLITO
  const xMar = aguaX - indice * 22
  const mar = aguaY + indice * 12
  const deslizamiento = (desde - borde) / VELOCIDAD
  if (edad < 0) return null
  if (edad < deslizamiento) {
    return { fase: 'deslizando', x: desde - edad * VELOCIDAD, y: pie, cuadro: BALANCEO[Math.floor(edad * 8) % 4], izquierda: true }
  }

  let tiempo = edad - deslizamiento
  if (tiempo < PREPARACION) {
    return { fase: 'preparando', x: borde, y: pie, cuadro: 0, izquierda: true }
  }
  tiempo -= PREPARACION
  if (tiempo < ZAMBULLIDA) {
    const t = tiempo / ZAMBULLIDA
    return { fase: 'zambullendo', x: mezclar(borde, xMar, t), y: mezclar(pie, mar, t) - 78 * 4 * t * (1 - t),
      cuadro: t < 0.14 ? 0 : t < 0.54 ? 1 : 2, izquierda: true, mar }
  }

  tiempo -= ZAMBULLIDA
  if (tiempo < DESCENSO) {
    return { fase: 'hundiendo', x: xMar, y: mar + 71 * tiempo / DESCENSO, cuadro: 2, izquierda: true, mar }
  }
  if (tiempo < espera) {
    const t = Math.min(1, (tiempo - DESCENSO) / SUBIDA)
    const altura = (36 + 2 * Math.sin((tiempo - espera) * 7)) * t
    return { fase: 'asomando', x: xMar, y: mar + 71 - altura, cuadro: 0, izquierda: false, mar }
  }

  tiempo -= espera
  if (tiempo < SALIDA) {
    const t = tiempo / SALIDA
    return { fase: 'saltando', x: mezclar(xMar, borde, t), y: mezclar(mar + 35, pie, t) - 76 * 4 * t * (1 - t),
      cuadro: t < 0.15 || t >= 0.84 ? 0 : 1, izquierda: false, mar }
  }

  tiempo -= SALIDA
  return { fase: 'volviendo', x: Math.min(hasta, borde + tiempo * VELOCIDAD), y: pie,
    cuadro: BALANCEO[Math.floor(tiempo * 8) % 4], izquierda: false }
}
