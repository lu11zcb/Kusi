// Las raíces dan el tiempo de subida y bajada con la misma gravedad.
export function lanzamiento({ desde, alturaMaxima, xCaida, yMar, duracion }) {
  const subida = Math.sqrt(desde.y - alturaMaxima)
  const bajada = Math.sqrt(yMar - alturaMaxima)
  const escala = (subida + bajada) / duracion
  return { vx: (xCaida - desde.x) / duracion, vy: -2 * escala * subida, gravedad: 2 * escala ** 2 }
}

export function crearLetra({ id, vocal, desde, ...arco }) {
  const fisica = lanzamiento({ desde, ...arco })
  return {
    id, vocal, x: desde.x, y: desde.y, yMar: arco.yMar, duracion: arco.duracion,
    alturaMaxima: arco.alturaMaxima, xCaida: arco.xCaida, ...fisica,
    arrastre: arco.arrastre ?? 0, vxInicial: fisica.vx,
    giro: 0, estado: 'volando',
  }
}

export function avanzarLetra(letra, segundos, empuje = 0) {
  if (letra.estado !== 'volando' || segundos <= 0) return letra
  const { x, y, vx, vy, gravedad, yMar, arrastre, vxInicial } = letra
  const hastaElMar = (-vy + Math.sqrt(vy ** 2 + 2 * gravedad * (yMar - y))) / gravedad
  const alMar = segundos >= hastaElMar - 1e-9
  const paso = Math.min(segundos, hastaElMar)
  let distanciaX = vx * paso + empuje * paso ** 2 / 2
  let velocidadX = vx + empuje * paso
  if (arrastre) {
    // El empuje pierde fuerza respecto al arco original y no arrastra
    // las letras fuera de la franja de mar cuando dura toda la bajada.
    const velocidadLimite = vxInicial + empuje / arrastre
    const respuesta = -Math.expm1(-arrastre * paso)
    distanciaX = velocidadLimite * paso + (vx - velocidadLimite) * respuesta / arrastre
    velocidadX = vx + (velocidadLimite - vx) * respuesta
  }
  return {
    ...letra,
    x: x + distanciaX,
    y: alMar ? yMar : y + vy * paso + gravedad * paso ** 2 / 2,
    vx: velocidadX,
    vy: vy + gravedad * paso,
    giro: letra.giro + Math.sign(vx) * paso * 0.55,
    estado: alMar ? 'al_mar' : 'volando',
  }
}

export function relanzar(letra, desde, arco = {}) {
  const { id, vocal, alturaMaxima, xCaida, yMar, duracion, arrastre } = letra
  return crearLetra({ id, vocal, desde, alturaMaxima, xCaida, yMar, duracion, arrastre, ...arco })
}
