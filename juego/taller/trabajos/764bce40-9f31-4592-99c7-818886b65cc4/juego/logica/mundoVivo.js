// Los sitios se midieron sobre el fondo ya ajustado a 1280 × 720.
export const MUNDO = {
  barco: { x: 120, y: 474, ancho: 150 },
  estacion: { x: 380, y: 468, ancho: 70 },
  ballena: { x: 335, y: 542, ancho: 140 },
  focas: [
    { x: 529, y: 572, ancho: 110, volteada: false },
    { x: 607, y: 526, ancho: 95, volteada: true },
  ],
  mar: { inicioY: 650 },
  nieve: { inicioY: 570 },
  destellos: [{ x: 720, y: 557 }, { x: 870, y: 566 }, { x: 1019, y: 564 },
    { x: 1195, y: 414 }, { x: 1249, y: 406 }, { x: 1150, y: 562 }],
}

export const CICLOS = {
  ballena: { minimo: 12, maximo: 18, duracion: 3, apertura: 0 },
  humo: { minimo: 3, maximo: 5, duracion: 2.3, apertura: -0.35 },
  parpadeo: { minimo: 3, maximo: 6, duracion: 0.12 },
  destello: { minimo: 2, maximo: 4, duracion: 0.65 },
}

function intervalo({ minimo, maximo }, azar) {
  return minimo + (maximo - minimo) * azar()
}

export function crearCiclo(regla, azar) {
  const { apertura = -Infinity } = regla
  return { inicio: apertura, siguiente: (Number.isFinite(apertura) ? apertura : 0) + intervalo(regla, azar) }
}

export function avanzarCiclo(ciclo, regla, tiempo, azar) {
  while (tiempo >= ciclo.siguiente) {
    const inicio = ciclo.siguiente
    ciclo = { inicio, siguiente: inicio + intervalo(regla, azar) }
  }
  return ciclo
}

export function edadDelCiclo(ciclo, regla, tiempo) {
  const edad = tiempo - ciclo.inicio
  return edad >= 0 && edad < regla.duracion ? edad : null
}

export function alturaBallena(edad) {
  if (edad === null) return 0
  const subida = Math.min(1, edad / 0.65, (CICLOS.ballena.duracion - edad) / 1.15)
  return 62 * Math.sin(subida * Math.PI / 2)
}
