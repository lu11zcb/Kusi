const ESTADOS_POR_GESTO = {
  frio: ['0', 'p', 'pm', 'pg', 'pmg', 'pmgt', 'pmgb'],
  comer: ['0', 'p'],
  flauta: ['p', 'pm', 'pg'],
}

export const TIRAS_INTI = Object.entries(ESTADOS_POR_GESTO)
  .flatMap(([gesto, estados]) => estados.map((estado) => gesto + '-' + estado))

export function tiraParaGesto(gesto, { textura, capas }) {
  // Si hay capas de respaldo, ninguna tira trae exactamente esa ropa.
  if (capas.length) return null
  const sufijo = textura === 'figura-inti' ? '0' : textura.match(/^inti-([a-z]+)$/)?.[1]
  const tira = gesto + '-' + sufijo
  return TIRAS_INTI.includes(tira) ? tira : null
}
