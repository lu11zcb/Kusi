import { PANTALLA } from '../datos/escenario.js'
import { FRASES } from '../frases.js'
import { avanzarVentisca, avisarVentisca, crearVentisca, desvio, empuje, intensidadVentisca } from '../logica/ventisca.js'

function prepararNieve(ambiente) {
  return (ambiente?.particulas ?? []).map((copo) => ({ copo, vx: copo.vx, vy: copo.vy }))
}

function dibujarRayas(dibujo, tiempo, direccion, intensidad) {
  dibujo.clear()
  if (intensidad === 0) return
  const recorrido = PANTALLA.ancho + 200
  for (let i = 0; i < 8; i++) {
    const avance = (tiempo * (155 + i * 9) + i * 191) % recorrido
    const x = direccion > 0 ? avance - 100 : PANTALLA.ancho + 100 - avance
    const y = 175 + i * 57
    const largo = 45 + i * 6 + 45 * intensidad
    dibujo.lineStyle(2.5, 0xffffff, (0.3 + i % 3 * 0.08) * intensidad)
    dibujo.lineBetween(x - direccion * largo, y - 9, x, y)
  }
}

export function crearVentiscaEnMundo(escena) {
  const { nivel, semilla } = escena.estado
  let estado = crearVentisca(nivel, semilla)
  let presentada = false
  let tiempoRayas = 0
  const rayas = nivel === 3 && escena.vida ? escena.add.graphics().setDepth(3) : null
  const nieve = [...prepararNieve(escena.nieve), ...prepararNieve(escena.marVivo?.nieve)]

  function cambiarEstado(nuevo) {
    if (estado.fase === 'calma' && nuevo.fase === 'aviso') {
      escena.sonidos.viento()
      if (!presentada) escena.decir(FRASES.ventisca)
      presentada = true
    }
    estado = nuevo
  }

  return {
    actualizar(segundos) {
      if (estado.fase === 'calma' && escena.estado.fase === 'terminado') return
      cambiarEstado(avanzarVentisca(estado, segundos))
      if (!rayas) return
      const intensidad = intensidadVentisca(estado)
      const direccion = estado.direccion
      tiempoRayas += segundos * (0.6 + intensidad)
      for (const { copo, vx, vy } of nieve) {
        copo.vx = vx * (1 - intensidad) + direccion * vy * 5 * intensidad
        copo.vy = vy * (1 + intensidad)
      }
      dibujarRayas(rayas, tiempoRayas, direccion, intensidad)
      for (const cantor of escena.coro) cantor.ventisca(direccion * Math.min(1, intensidad / 0.45))
    },
    estado: () => ({ fase: estado.fase, direccion: estado.direccion }),
    empuje: () => empuje(estado),
    desvio: () => desvio(estado),
    intensidad: () => intensidadVentisca(estado),
    sopla: () => estado.fase === 'sopla',
    detener() {
      estado = crearVentisca(1, semilla)
      escena.sonidos.callarViento()
      rayas?.clear()
      for (const { copo, vx, vy } of nieve) {
        copo.vx = vx
        copo.vy = vy
      }
      for (const cantor of escena.coro) cantor.ventisca(0)
    },
    avisar() {
      if (escena.estado.fase !== 'descubrir' && escena.estado.fase !== 'practicar') return false
      const aviso = avisarVentisca(estado)
      if (aviso === estado) return false
      cambiarEstado(aviso)
      return true
    },
  }
}
