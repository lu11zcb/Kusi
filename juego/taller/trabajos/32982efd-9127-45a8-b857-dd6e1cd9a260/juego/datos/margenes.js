// Márgenes transparentes medidos sobre las piezas aprobadas.
export const MARGENES = {
  'arbol-plaza': { arriba: 0.176, abajo: 0.043, izquierda: 0.133, derecha: 0.133 },
  'arbol-molle': { arriba: 0.176, abajo: 0.043, izquierda: 0.227, derecha: 0.227 },
  'arbusto-plaza': { arriba: 0.309, abajo: 0.043, izquierda: 0.109, derecha: 0.109 },
  'pileta': { arriba: 0.355, abajo: 0.043, izquierda: 0.109, derecha: 0.109 },
  'puesto-toldo': { arriba: 0.176, abajo: 0.043, izquierda: 0.137, derecha: 0.137 },
  'puesto-frutas': { arriba: 0.191, abajo: 0.043, izquierda: 0.109, derecha: 0.109 },
  'puesto-tejidos': { arriba: 0.176, abajo: 0.043, izquierda: 0.164, derecha: 0.164 },
  'canasta': { arriba: 0.211, abajo: 0.043, izquierda: 0.109, derecha: 0.109 },
  'barril': { arriba: 0.176, abajo: 0.043, izquierda: 0.188, derecha: 0.188 },
  'baul': { arriba: 0.176, abajo: 0.043, izquierda: 0.109, derecha: 0.109 },
  'vasijas-barro': { arriba: 0.406, abajo: 0.043, izquierda: 0.109, derecha: 0.109 },
  'costal-papas': { arriba: 0.176, abajo: 0.043, izquierda: 0.176, derecha: 0.176 },
  'figura-inti': { arriba: 0.042, abajo: 0.042, izquierda: 0.227, derecha: 0.227 },
}

export function medidasVisibles(id, alto, proporcion = 1) {
  const margen = MARGENES[id]
  const altoImagen = alto / (1 - margen.arriba - margen.abajo)
  return { altoImagen, anchoVisible: altoImagen * proporcion * (1 - margen.izquierda - margen.derecha), origen: 1 - margen.abajo }
}
