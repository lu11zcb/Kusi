// Alejarse libera el bloqueo espacial; el plazo temporal se comprueba al recoger.
export function actualizarEspera(suelto, posicion) {
  if (suelto.esperaAlejarse && Math.hypot(posicion.x - suelto.x, posicion.y - suelto.y) > 100) {
    return { ...suelto, esperaAlejarse: false }
  }
  return suelto
}

// Esperar quieto nunca basta para volver a recoger lo que se acaba de dejar.
export function cambiarCarga(cargada, suelto, ahora) {
  if (!suelto || suelto === cargada || suelto.esperaAlejarse || ahora < (suelto.recogerDesde || 0)) return null
  return { deja: cargada || null, toma: suelto, recogerDesde: ahora + 1500 }
}

export function prepararSuelta(posicion, recogerDesde, { limites, obstaculos, semiancho, semialto }) {
  const { izquierda, derecha, arriba, abajo } = limites
  const minX = izquierda + semiancho, maxX = derecha - semiancho
  const minY = arriba + semialto, maxY = abajo - semialto
  if (minX > maxX || minY > maxY) return null

  // Ensancha los obstáculos por la mitad de la carga para buscar solo su centro.
  const bloqueos = obstaculos.map(({ x, y, ancho, alto }) => ({
    x1: x - semiancho, x2: x + ancho + semiancho,
    y1: y - semialto, y2: y + alto + semialto,
  }))
  const libre = (x, y) => !bloqueos.some((o) => x > o.x1 && x < o.x2 && y > o.y1 && y < o.y2)
  const xAlPie = Math.max(minX, Math.min(maxX, posicion.x))
  const yAlPie = Math.max(minY, Math.min(maxY, posicion.y))
  const dejar = (x, y) => ({ x, y, recogerDesde, esperaAlejarse: true })
  if (libre(xAlPie, yAlPie)) return dejar(xAlPie, yAlPie)

  // Entre bordes, la coordenada más cercana es la del pie. Solo hace falta probar esas proyecciones y las esquinas.
  const xs = [xAlPie, minX, maxX, ...bloqueos.flatMap((o) => [o.x1, o.x2])]
  const ys = [yAlPie, minY, maxY, ...bloqueos.flatMap((o) => [o.y1, o.y2])]
  let mejor = null, distanciaMinima = Infinity
  for (const x of xs) {
    if (x < minX || x > maxX) continue
    for (const y of ys) {
      if (y < minY || y > maxY) continue
      const distancia = (x - posicion.x) ** 2 + (y - posicion.y) ** 2
      if (distancia >= distanciaMinima || !libre(x, y)) continue
      mejor = dejar(x, y)
      distanciaMinima = distancia
    }
  }
  return mejor
}
