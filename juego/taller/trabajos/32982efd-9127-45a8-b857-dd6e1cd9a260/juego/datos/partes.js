const fuente = 'CT1, pág. 163–168; la función es interpretación del cuaderno'
// Tabla curricular compartida por las consignas y la evaluación.
export const PARTES = [
  {
    id: 'cabeza',
    nombre: 'la cabeza',
    prenda: 'sombrero',
    nombrePrenda: 'el sombrero',
    par: false,
    funcion: 'protege el cerebro',
    grupo: 'cabeza',
    nivel: 1,
    fuente,
  },
  {
    id: 'tronco',
    nombre: 'el tronco',
    prenda: 'poncho',
    nombrePrenda: 'el poncho',
    par: false,
    funcion: 'une las demás partes del cuerpo',
    grupo: 'tronco',
    nivel: 1,
    fuente,
  },
  {
    id: 'brazos',
    nombre: 'los brazos',
    prenda: 'manga',
    nombrePrenda: 'las mangas',
    par: true,
    funcion: 'sirven para coger y sostener',
    grupo: 'coger',
    nivel: 2,
    fuente,
  },
  {
    id: 'manos',
    nombre: 'las manos',
    prenda: 'guante',
    nombrePrenda: 'los guantes',
    par: true,
    funcion: 'sirven para coger y tocar',
    grupo: 'coger',
    nivel: 2,
    fuente,
  },
  {
    id: 'piernas',
    nombre: 'las piernas',
    prenda: 'pantalon',
    nombrePrenda: 'el pantalón',
    par: false,
    funcion: 'sirven para caminar y correr',
    grupo: 'caminar',
    nivel: 3,
    fuente,
  },
  {
    id: 'pies',
    nombre: 'los pies',
    prenda: 'bota',
    nombrePrenda: 'las botas',
    par: true,
    funcion: 'sirven para saltar y caminar',
    grupo: 'caminar',
    nivel: 3,
    fuente,
  }
]
export const ZONAS = { cabeza:'cabeza', tronco:'tronco', brazo_izquierdo:'brazos', brazo_derecho:'brazos', mano_izquierda:'manos', mano_derecha:'manos', pierna_izquierda:'piernas', pierna_derecha:'piernas', pie_izquierdo:'pies', pie_derecho:'pies' }
// Lo de abajo se dibuja primero, aunque las prendas se hayan puesto en otro orden.
export const ORDEN_ROPA = ['pantalon', 'bota', 'manga', 'guante', 'poncho', 'sombrero']
export const PONERSE = {
  sombrero: { desplazamiento: -70, curva: 'Back.Out' },
  poncho: { desplazamiento: -45, curva: 'Sine.Out' },
  manga: { desplazamiento: 40, curva: 'Sine.Out' },
  guante: { desplazamiento: 30, curva: 'Back.Out' },
  pantalon: { desplazamiento: 80, curva: 'Sine.Out' },
  bota: { desplazamiento: 40, curva: 'Back.Out' },
}
export const COSAS = ['manzana','flauta']
export const parteDeZona = (zona) => PARTES.find((parte) => parte.id === ZONAS[zona]) ?? null
export const parteDePrenda = (prenda) => PARTES.find((parte) => parte.prenda === prenda) ?? null
export const partesDelNivel = (nivel) => PARTES.filter((parte) => parte.nivel === nivel)
export const partesDelGrupo = (grupo) => PARTES.filter((parte) => parte.grupo === grupo)
