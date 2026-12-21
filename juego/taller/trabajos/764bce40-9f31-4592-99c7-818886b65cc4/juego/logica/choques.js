// Devuelve el primer punto de entrada como fracción del tramo (0 a 1).
export function entradaCirculo(p1, p2, centro, radio) {
  const dx = p2.x - p1.x
  const dy = p2.y - p1.y
  const x = p1.x - centro.x
  const y = p1.y - centro.y
  const c = x ** 2 + y ** 2 - radio ** 2
  if (c <= 0) return 0
  const a = dx ** 2 + dy ** 2
  if (a === 0) return null
  const b = x * dx + y * dy
  const discriminante = b ** 2 - a * c
  if (discriminante < 0) return null
  const entrada = (-b - Math.sqrt(discriminante)) / a
  return entrada >= 0 && entrada <= 1 ? entrada : null
}

export function segmentoTocaCirculo(p1, p2, centro, radio) {
  return entradaCirculo(p1, p2, centro, radio) !== null
}
