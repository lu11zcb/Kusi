// Ajustado por el supervisor al jugarlo: la manzana fuera de las rutas Inti → escondite (a más de 250 px), y el
// arbusto y el barril más abajo, para que el retrato de Kusi y los botones de la esquina no los tapen.
export const MUNDO = { ancho: 1920, alto: 1080 }
export const INTI = { x: 960, y: 930, alto: 200 }
export const INICIO = { x: 800, y: 960 }
export const BAUL = { id: 'baul', x: 1080, y: 930, alto: 75 }
export const ESCONDITES = [
  { id: 'arbol-plaza', x: 450, y: 350, alto: 180, prenda: 'sombrero', nivel: 1, cerca: 'cerca del árbol grande' },
  { id: 'puesto-toldo', x: 1460, y: 380, alto: 160, prenda: 'poncho', nivel: 1, cerca: 'cerca del puesto' },
  { id: 'canasta', x: 300, y: 800, alto: 95, prenda: 'manga', nivel: 2, cerca: 'cerca de la canasta' },
  { id: 'pileta', x: 960, y: 560, alto: 150, prenda: 'guante', nivel: 2, cerca: 'cerca de la pileta' },
  { id: 'arbusto-plaza', x: 220, y: 300, alto: 100, prenda: 'pantalon', nivel: 3, cerca: 'cerca del arbusto' },
  { id: 'barril', x: 1740, y: 480, alto: 100, prenda: 'bota', nivel: 3, cerca: 'cerca del barril' },
]
export const ADORNOS = [
  { id: 'arbol-molle', x: 1700, y: 720, alto: 200 },
  { id: 'arbol-plaza', x: 130, y: 560, alto: 150, voltear: true },
  { id: 'puesto-frutas', x: 700, y: 170, alto: 150 },
  { id: 'puesto-tejidos', x: 1230, y: 150, alto: 150 },
]
export const COSAS_PLAZA = [{ id: 'manzana', x: 1560, y: 880, nivel: 1 }, { id: 'flauta', x: 1130, y: 380, nivel: 2 }]
