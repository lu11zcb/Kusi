import { generador } from '#kit/reproductor/logica/decorado.js'

function calma(nivel, semilla, vuelta) {
  const azar = generador(semilla + vuelta * 97)
  return {
    nivel, semilla, vuelta, fase: 'calma', tiempo: 0,
    duracion: nivel >= 3 ? 9 + 4 * azar() : Infinity, direccion: azar() < 0.5 ? -1 : 1,
  }
}

export function crearVentisca(nivel, semilla = 1) {
  return calma(nivel, semilla, 0)
}

export function avisarVentisca(estado) {
  if (estado.nivel < 3 || estado.fase !== 'calma') return estado
  return { ...estado, fase: 'aviso', tiempo: 0, duracion: 1.5 }
}

export function avanzarVentisca(estado, segundos) {
  if (estado.nivel < 3 || segundos <= 0) return estado
  let nuevo = estado
  let restante = segundos
  while (restante > 1e-9) {
    const hastaCambio = nuevo.duracion - nuevo.tiempo
    if (restante < hastaCambio - 1e-9) return { ...nuevo, tiempo: nuevo.tiempo + restante }
    restante -= hastaCambio
    if (nuevo.fase === 'calma') nuevo = avisarVentisca(nuevo)
    else if (nuevo.fase === 'aviso') nuevo = { ...nuevo, fase: 'sopla', tiempo: 0, duracion: 3 }
    else nuevo = calma(nuevo.nivel, nuevo.semilla, nuevo.vuelta + 1)
  }
  return nuevo
}

// Entra y sale con pendiente cero, como una ráfaga que gana fuerza y se apaga.
function fuerza(estado) {
  if (estado.fase !== 'sopla' || estado.tiempo === 0) return 0
  return estado.direccion * Math.sin(Math.PI * estado.tiempo / estado.duracion) ** 2
}

export function empuje(estado) {
  return 90 * fuerza(estado)
}

export function desvio(estado) {
  return 120 * fuerza(estado)
}

export function intensidadVentisca(estado) {
  if (estado.fase === 'aviso') {
    const progreso = estado.tiempo / estado.duracion
    return 0.45 * progreso ** 2 * (3 - 2 * progreso)
  }
  if (estado.fase === 'sopla') {
    const progreso = estado.tiempo / estado.duracion
    return Math.abs(fuerza(estado)) * 0.55 + 0.45 * Math.cos(Math.PI * progreso / 2) ** 2
  }
  return 0
}
