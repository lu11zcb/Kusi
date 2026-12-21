import { partesDelNivel, parteDePrenda, parteDeZona } from '../datos/partes.js'
import { evaluarPuesta } from './vestir.js'

// La escena y el panel comparten el objetivo de esta única vuelta.
export function retoActual(estado) {
  return 'Nivel ' + estado.nivel + ' · Vestir a Inti'
}
export const FRASES = {
  tutorial: {
    caminar: 'Mueve el joystick para caminar por la plaza.',
    buscar: 'Camina hasta lo que brilla para buscar la ropa.',
    llevar: 'Lleva la prenda hasta Inti.',
    vestir: 'Toca la parte del cuerpo donde va la prenda.',
    cierre: '¡Así se juega! Ahora busca la otra prenda.',
  },
  inti: { manzana: '¡Ñam! ¡Qué rica manzana!', flauta: '¡Qué bonita suena!', calientito: '¡Qué calientito!', gracias: '¡Gracias!', abrigado: '¡Ya no tengo frío ahí!', frio: '¡Brrr, qué frío!', estornudo: '¡Achís!', rafaga: '¡Brrr!' },
  darRegalo: { manzana: 'Dale la manzana a Inti.', flauta: 'Dale la flauta a Inti.' },
  presentaLana: 'Esa es Lana. ¡Le gusta esconder la ropa!',
  encontrar: {
    sombrero: '¡El sombrero! Llévaselo a Inti.',
    poncho: '¡El poncho! Llévaselo a Inti.',
    manga: '¡Las mangas! Llévaselas a Inti.',
    guante: '¡Los guantes! Llévaselos a Inti.',
    pantalon: '¡El pantalón! Llévaselo a Inti.',
    bota: '¡Las botas! Llévaselas a Inti.',
  },
  dondeVa: {
    sombrero: '¿Dónde va? Toca la parte que protege el cerebro.',
    poncho: '¿Dónde va? Toca la parte que une las partes del cuerpo.',
    manga: '¿Dónde van? Toca la parte que sirve para coger.',
    guante: '¿Dónde van? Toca la parte que sirve para tocar.',
    pantalon: '¿Dónde va? Toca la parte que sirve para correr.',
    bota: '¿Dónde van? Toca la parte que sirve para saltar.',
  },
  descubrir: {
    sombrero: '¡Sí! La cabeza protege el cerebro.',
    poncho: '¡Sí! El tronco une las partes del cuerpo.',
    manga: '¡Sí! Los brazos sirven para coger.',
    guante: '¡Sí! Las manos sirven para tocar.',
    pantalon: '¡Sí! Las piernas sirven para correr.',
    bota: '¡Sí! Los pies sirven para saltar.',
  },
  otraParte: (prenda) => {
    const parte = parteDePrenda(prenda)
    if (!parte) return 'Busca la parte que corresponde a la prenda.'
    const verbo = parte.par ? 'van' : 'va'
    const nombre = parte.nombrePrenda[0].toUpperCase() + parte.nombrePrenda.slice(1)
    return 'Ahí no. ' + nombre + ' ' + verbo + ' en ' + parte.nombre + '.'
  },
  viento: '¡Viene el viento!',
  prendaAlViento: (prenda) => '¡Recoge ' + parteDePrenda(prenda).nombrePrenda + ' antes que Lana!',
  inicio: ['Busca el sombrero y el poncho.', 'Busca las mangas y los guantes.', 'Busca el pantalón y las botas.'],
  finalNivel: '¡Inti está más abrigado!',
  cierre: '¡Inti ya puede bailar en la fiesta!',
  final: 'Las piernas sirven para correr y los pies para saltar.',
}
export const estrellas = (quitadas) => quitadas <= 1 ? 3 : quitadas <= 3 ? 2 : 1
export function marcador(estado) {
  const partes = partesDelNivel(estado.nivel)
  return partes.filter(({ prenda }) => estado.puestas.includes(prenda)).length + '/' + partes.length
}
export function crearNivel(nivel, puestasAnteriores = []) {
  return { nivel, porEncontrar:partesDelNivel(nivel).map((p) => p.prenda), encontradas:[], puestas:[...puestasAnteriores], fase:'descubrir', quitadas:0, vientoQuitoPrenda:false }
}
export function encontrarPrenda(estado, prenda) {
  if (!estado.porEncontrar.includes(prenda)) return { estado, frase:null, aviso:null }
  return { estado:{ ...estado, porEncontrar:estado.porEncontrar.filter((p) => p !== prenda), encontradas:[...estado.encontradas,prenda] }, frase:FRASES.encontrar[prenda], aviso:null }
}
export function ponerPrenda(estado, prenda, zona) {
  const evaluacion = evaluarPuesta(prenda,zona)
  if (evaluacion.resultado === 'no_es_ropa') return { estado, evaluacion, frase: null, aviso: null }
  const correcto = evaluacion.correcto && estado.fase === 'descubrir' && estado.encontradas.includes(prenda)
  const aviso = { tipo:'accion', nivel:estado.nivel, reto:retoActual(estado), respuesta:prenda + ' → ' + (parteDeZona(zona)?.id ?? zona ?? 'sin zona'), correcto }
  if (!correcto) return { estado, evaluacion, frase:FRASES.otraParte(prenda), aviso }
  const puestas = [...new Set([...estado.puestas,prenda])]
  const fase = partesDelNivel(estado.nivel).every((p) => puestas.includes(p.prenda)) ? 'terminado' : 'descubrir'
  return { estado:{ ...estado, puestas, fase }, evaluacion, frase:FRASES.descubrir[prenda], aviso }
}
