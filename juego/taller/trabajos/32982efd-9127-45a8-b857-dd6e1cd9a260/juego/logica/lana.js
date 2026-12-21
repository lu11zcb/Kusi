import { parteDePrenda } from '../datos/partes.js'
import { crearAdversario, avanzarAdversario, ADVERSARIO, moverConColisiones } from '#kit/reproductor/logica/exploracion.js'
export const RADIO_RECOGIDA = 70

export function crearLana(nivel, inicio, patrulla = []) {
  return { ...crearAdversario({ ...inicio, patrulla }), nivel, capturas: 0, dormida: false }
}
export function avanzarLana(lana, protagonista, carga, segundos, contexto = {}) {
  const copia = { ...lana, esperaTrasCaptura: Math.max(0, (lana.esperaTrasCaptura ?? 0) - Math.max(0, segundos)) }
  // Tras tres capturas descansa hasta el siguiente nivel, incluso sin carga.
  if ((copia.capturas ?? 0) >= 3) {
    return { ...copia, estado: 'descansa', reloj: 0, capturo: false, alerto: false, canso: false, dormida: true, durmio: !lana.dormida }
  }
  copia.durmio = false
  const llevaRopa = carga === true || !!parteDePrenda(carga)
  if (lana.nivel === 1 || !llevaRopa || copia.esperaTrasCaptura > 0) {
    copia.estado = 'patrulla'; copia.reloj = 0; copia.capturo = false; copia.alerto = false; copia.canso = false
    if (lana.nivel === 1) return avanzarAdversario(copia, { x:1e8,y:1e8 }, segundos, contexto)
    const dx = protagonista.x - copia.x, dy = protagonista.y - copia.y, distancia = Math.hypot(dx,dy)
    // Sin ropa deja ventaja; si el niño se acerca, retrocede con calma.
    const separacion = lana.nivel === 2 ? 320 : 260
    const diferencia = distancia - separacion
    if (Math.abs(diferencia) > 1) {
      const velocidad = (contexto.velocidadProtagonista ?? 380) * (diferencia > 0 ? 0.35 : 0.2)
      const dt = Math.min(Math.max(segundos, 0), 0.05, Math.abs(diferencia) / velocidad)
      const sentido = diferencia > 0 ? 1 : -1
      const direccion = distancia > 0 ? { x: dx / distancia * sentido, y: dy / distancia * sentido } : { x: -1, y: 0 }
      Object.assign(copia, moverConColisiones(copia, direccion, velocidad, dt, contexto))
    }
    return copia
  }
  const reglas = { ...ADVERSARIO, proporcionVelocidad: lana.nivel === 3 ? 0.55 : 0.5, persigueSegundos: 4, radioVision:lana.nivel === 3 ? 500 : 360, avisoSegundos:lana.nivel === 3 ? 0.45 : 0.6 }
  const resultado = avanzarAdversario(copia, protagonista, segundos, { ...contexto, reglas })
  if (resultado.capturo) {
    resultado.esperaTrasCaptura = 6
    resultado.capturas = (resultado.capturas ?? 0) + 1
  }
  return resultado
}
// Momento de entrada en el círculo de recogida, como fracción del cuadro.
function llegada(inicio, fin, prenda, radio) {
  const x = inicio.x - prenda.x, y = inicio.y - prenda.y
  const c = x * x + y * y - radio * radio
  if (c <= 0) return 0
  const dx = fin.x - inicio.x, dy = fin.y - inicio.y
  const a = dx * dx + dy * dy, b = x * dx + y * dy
  const discriminante = b * b - a * c
  if (b >= 0 || discriminante < 0) return Infinity
  const entrada = (-b - Math.sqrt(discriminante)) / a
  return entrada <= 1 ? entrada : Infinity
}

export function avanzarCarrera(lana, prenda, antes, protagonista, segundos, contexto = {}) {
  const dx = prenda.x - lana.x, dy = prenda.y - lana.y
  const distancia = Math.hypot(dx, dy) || 1
  const velocidad = (contexto.velocidadProtagonista ?? 380) * ADVERSARIO.proporcionVelocidad
  const siguiente = moverConColisiones(lana, { x: dx / distancia, y: dy / distancia }, velocidad, segundos, contexto)
  const llegaProtagonista = llegada(antes, protagonista, prenda, RADIO_RECOGIDA)
  const llegaLana = llegada(lana, siguiente, prenda, ADVERSARIO.radioCaptura)
  const avance = Math.min(llegaProtagonista, llegaLana)
  // En un empate la prenda queda en manos del niño.
  const ganador = avance === Infinity ? null : llegaProtagonista <= llegaLana ? 'protagonista' : 'lana'
  const paso = Math.min(1, avance)
  return { ganador, lana: {
    ...lana,
    x: lana.x + (siguiente.x - lana.x) * paso,
    y: lana.y + (siguiente.y - lana.y) * paso,
    mira: dx === 0 ? lana.mira : Math.sign(dx),
    estado: ganador ? 'patrulla' : 'carrera',
    reloj: 0, capturo: false, alerto: false, canso: false,
  } }
}

export function prendaEnEscondite(escondite, nivel) {
  if (escondite.prendaRobada) return escondite.prendaRobada
  return escondite.nivel === nivel && !escondite.descubierto ? escondite.prenda : null
}

export function pistaDeLana({ cerca }) {
  return 'Lana la escondió ' + (cerca ?? 'cerca de un escondite') + '.'
}

export function esconderPrenda(escondites, origen, azar = Math.random) {
  if (!escondites.length) return { escondite:null, pista:null }
  const distancia = (e) => Math.hypot(e.x - origen.x, e.y - origen.y)
  const ordenados = [...escondites].sort((a, b) => distancia(b) - distancia(a))
  const lejanos = ordenados.filter((e) => distancia(e) >= distancia(ordenados[0]) / 2)
  const escondite = lejanos[Math.min(lejanos.length - 1, Math.floor(azar() * lejanos.length))]
  return { escondite, pista: pistaDeLana(escondite) }
}

export function quitarPrenda(estado, prenda, escondites, protagonista, azar = Math.random) {
  const resultado = esconderPrenda(prenda ? escondites : [], protagonista, azar)
  return { ...resultado, estado: resultado.escondite ? { ...estado, quitadas:(estado.quitadas ?? 0) + 1 } : estado }
}
