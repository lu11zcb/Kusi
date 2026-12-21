import { partesDelNivel } from '../datos/partes.js'

const aleatorio = (semilla) => ((semilla * 1664525 + 1013904223) >>> 0)
export function crearViento(nivel, semilla = 1) {
  const nueva = aleatorio(semilla >>> 0)
  return { nivel, semilla:nueva, fase:'espera', intensidad:0, restante:6 + nueva / 4294967296 * 4, direccion:nueva % 2 ? 1 : -1, fuerza:[0,80,130,180][nivel] ?? 80 }
}
// La misma intensidad guía todos los objetos; la caída conserva la dirección de la ráfaga.
export function suavizarIntensidad(intensidad, fase, segundos) {
  const meta = fase === 'aviso' ? 0.45 : fase === 'rafaga' ? 1 : 0
  const rapidez = fase === 'rafaga' ? 7.5 : fase === 'aviso' ? 3 : 2.5
  return intensidad + (meta - intensidad) * Math.min(1, Math.max(0, segundos) * rapidez)
}

export function avanzarViento(estado, segundos) {
  let actual = { ...estado, intensidad: estado.intensidad ?? 0 }
  let tiempo = Math.max(0, segundos)
  while (tiempo > 0) {
    const paso = Math.min(tiempo, actual.restante, 0.05)
    actual.intensidad = suavizarIntensidad(actual.intensidad, actual.fase, paso)
    actual.restante -= paso
    tiempo -= paso
    if (actual.restante <= 0.00000001) {
      if (actual.fase === 'espera') actual = { ...actual, fase: 'aviso', restante: 1.5, direccion: actual.semilla % 2 ? 1 : -1 }
      else if (actual.fase === 'aviso') actual = { ...actual, fase: 'rafaga', restante: 2 }
      else {
        const semilla = aleatorio(actual.semilla)
        actual = { ...actual, semilla, fase: 'espera', restante: 6 + semilla / 4294967296 * 4 }
      }
    }
  }
  return actual
}
export const avisaViento = (estado) => estado.fase === 'aviso'
export const soplaViento = (estado) => estado.fase === 'rafaga'

export function quitarPrendaPorViento(estado, viento) {
  if (!soplaViento(viento) || estado.vientoQuitoPrenda || estado.fase === 'terminado') return null
  const partes = partesDelNivel(estado.nivel)
  const puestas = partes.filter(({ prenda }) => estado.puestas.includes(prenda))
  if (puestas.length === 0 || puestas.length === partes.length) return null
  const { prenda } = puestas[0]
  // Sigue en encontradas para que se pueda poner de nuevo al recogerla del suelo.
  return { prenda, estado: { ...estado, vientoQuitoPrenda: true, puestas: estado.puestas.filter((id) => id !== prenda) } }
}

export function empujeDelViento(estado, posicion, refugios = []) {
  if (!soplaViento(estado)) return { x:0,y:0 }
  // x e y del refugio son su esquina superior izquierda; la sombra mide 140 px.
  const cubierto = refugios.some((r) => {
    const centroX = r.x + (r.ancho ?? 0) / 2, centroY = r.y + (r.alto ?? 0) / 2
    const distancia = (posicion.x - centroX) * estado.direccion
    return distancia >= 0 && distancia <= 140 + (r.ancho ?? 0) / 2 && Math.abs(posicion.y - centroY) <= (r.alto ?? 80) / 2
  })
  return { x:cubierto ? 0 : estado.direccion * estado.fuerza, y:0 }
}
