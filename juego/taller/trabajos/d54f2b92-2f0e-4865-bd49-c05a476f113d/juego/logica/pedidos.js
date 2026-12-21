export const COLORES = Object.freeze({
  red: { esp: 'rojo', tinta: 0xe8382f },
  orange: { esp: 'naranja', tinta: 0xf7861c },
  yellow: { esp: 'amarillo', tinta: 0xffd21f },
  green: { esp: 'verde', tinta: 0x36b44a },
  blue: { esp: 'azul', tinta: 0x2f7fe0 },
  purple: { esp: 'morado', tinta: 0x9550d0 },
})

export const INGLES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const ESPANOL = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']

export const TUTORIAL = ['Mueve el joystick para caminar.', 'Toca Saltar para tocar el globo.']
export const AVISO_CANGREJO = '¡Un cangrejo! Salta encima de él.'
export const PISOTON = '¡Bien saltado!'
export const CHOQUE_CANGREJO = '¡Uy! Salta encima del cangrejo.'
export const CAIDA_POZA = '¡Plaf! Salta un poco más lejos.'
export const CELEBRACION = '¡Me encanta cómo va nuestro arco!'
export const SALTA_Y_TOCA = 'Salta y tócalo.'

export const claveGlobo = (g) => INGLES[g.numero] + '-' + g.color
const ingles = (p) => INGLES[p.numero] + ', ' + p.color
const espanol = (p) => ESPANOL[p.numero] + ' ' + COLORES[p.color].esp
const mayuscula = (palabra) => palabra[0].toUpperCase() + palabra.slice(1)
export const frasePedido = (p) => 'Busca el globo ' + ingles(p) + (p.espanol ? ': el ' + espanol(p) : '') + '.'
export const AYUDA_LENTA = (p) => 'Escucha: ' + ingles(p) + '. Es el ' + espanol(p) + '.'

export function palabrasNuevas({ numeros, colores }) {
  return [...numeros.flat().map((numero) => ({ numero })), ...colores.map((color) => ({ color }))]
}

export function frasesDePractica({ numero, color }) {
  const palabra = color ?? INGLES[numero]
  const traduccion = color ? COLORES[color].esp : ESPANOL[numero]
  const inicio = color ? 'Este globo es ' : 'Este es '
  return {
    presentacion: [inicio + palabra + '. ' + mayuscula(palabra) + ' es ' + traduccion + '.', SALTA_Y_TOCA],
    felicitacion: '¡Muy bien! ' + mayuscula(palabra) + '.',
  }
}

export function evaluarToque(pedido, globo, repaso = false) {
  const numero = globo.numero === pedido.numero
  const color = globo.color === pedido.color
  let frase
  if (numero && color) frase = '¡Sí! Es el globo ' + ingles(pedido) + ': el ' + espanol(pedido) + '.'
  else if (repaso) frase = 'Yo pedí ' + ingles(pedido) + ': el ' + espanol(pedido) + '.'
  else if (numero) frase = 'Ese es ' + globo.color + ': ' + COLORES[globo.color].esp +
    '. Yo pedí ' + pedido.color + ': ' + COLORES[pedido.color].esp + '.'
  else if (color) frase = 'Ese es ' + INGLES[globo.numero] + '. Yo pedí ' + INGLES[pedido.numero] + '.'
  else frase = 'Ese globo es distinto. Yo pedí ' + ingles(pedido) + '.'
  return { correcto: numero && color, objeto: claveGlobo(globo), frase }
}

export function aceptaToque({ fase, recuperando, respuesta, turnoKusi }) {
  return fase === 'pedido' && !recuperando && !respuesta && !turnoKusi
}

export const IR_AL_LORO = '¡Muy bien! Ahora corre hasta el loro.'
export const FALTA_GLOBO = 'Todavía falta un globo.'
