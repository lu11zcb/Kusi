export const VOCALES = {
  a: { id: 'a', letra: 'A', tipo: 'fuerte', boca: 'bien abierta', dibujoBoca: 'boca-a', sonido: 'aaa', nivel: 1 },
  e: { id: 'e', letra: 'E', tipo: 'fuerte', boca: 'bien abierta', dibujoBoca: 'boca-e', sonido: 'eee', nivel: 1 },
  i: { id: 'i', letra: 'I', tipo: 'debil', boca: 'casi cerrada', dibujoBoca: 'boca-i', sonido: 'iii', nivel: 1 },
  o: { id: 'o', letra: 'O', tipo: 'fuerte', boca: 'bien abierta', dibujoBoca: 'boca-o', sonido: 'ooo', nivel: 2 },
  u: { id: 'u', letra: 'U', tipo: 'debil', boca: 'casi cerrada', dibujoBoca: 'boca-u', sonido: 'uuu', nivel: 2 },
}

export const COSAS = {
  ancla: { id: 'ancla', nombre: 'ancla', vocal: 'a', estirada: 'aaancla' },
  estrella: { id: 'estrella', nombre: 'estrella', vocal: 'e', estirada: 'eeestrella' },
  'isla-hielo': { id: 'isla-hielo', nombre: 'isla', vocal: 'i', estirada: 'iiisla' },
  ola: { id: 'ola', nombre: 'ola', vocal: 'o', estirada: 'ooola' },
  ballena: { id: 'ballena', nombre: 'ballena', vocal: 'u', estirada: 'la ballena canta uuu', tipo: 'sonido' },
}

export const FUENTE = 'Programa curricular de Primaria, pág. 173 (escribir en nivel alfabético). ' +
  'Fuertes y débiles: no aparece en los documentos de 1.º revisados; se presenta por cómo se abre la boca (interpretación).'

export function vocal(id) {
  const clave = typeof id === 'string' ? id.toLowerCase() : id?.id
  return Object.hasOwn(VOCALES, clave) ? VOCALES[clave] : undefined
}

export function vocalesDelTipo(tipo) {
  return Object.values(VOCALES).filter((vocal) => vocal.tipo === tipo)
}

export function vocalesHastaNivel(n) {
  return Object.values(VOCALES).filter((vocal) => vocal.nivel <= n)
}
