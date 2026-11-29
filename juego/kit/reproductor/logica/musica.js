// La música de los juegos, sin Phaser (se prueba con node --test).
//
// Cada ánimo es una lista de pistas de kit/recursos/musica/ (ORIGEN.md dice de dónde sale cada una y su
// licencia). El juego elige el ánimo del fondo en su ficha (juego.js, campo «musica»); la fiesta suena un
// momento al ganar un nivel y se queda en el cierre. Si la ficha no dice nada, suena «tranquila».
//
//   tranquila  suave y alegre, para pensar sin apuro (es la de siempre)
//   alegre     con ritmo, para una plaza, una feria o un pueblo de fiesta
//   agua       un puerto, una isla, el mar o un río
//   aventura   explorar, una selva, un bosque misterioso, una carrera
//   fiesta     solo para celebrar: es rápida y se oye un momento

export const MUSICA = Object.freeze({
  tranquila: Object.freeze(['tranquila-forest-frolic', 'tranquila-coy-koi', 'tranquila-painting-room', 'tranquila-natural-vibes']),
  alegre: Object.freeze(['alegre-cumbish', 'alegre-spring-chicken', 'alegre-village-tarantella']),
  agua: Object.freeze(['agua-modern-island-jam', 'agua-windy-old-weather']),
  aventura: Object.freeze(['aventura-comic-game-mischief', 'aventura-jungle-mission']),
  fiesta: Object.freeze(['fiesta-happy-clappy', 'fiesta-llama-in-pajama', 'fiesta-happy-whistling-ukulele']),
})

// Los ánimos que un juego puede elegir de fondo (la fiesta no: es para celebrar).
export const ANIMOS_DE_FONDO = Object.freeze(['tranquila', 'alegre', 'agua', 'aventura'])
export const ANIMO_POR_DEFECTO = 'tranquila'

// El ánimo de fondo que pide la ficha de un juego, o el de siempre si no pide uno que exista.
export function animoDeLaFicha(ficha) {
  const pedido = typeof ficha?.musica === 'string' ? ficha.musica.trim() : ''
  return ANIMOS_DE_FONDO.includes(pedido) ? pedido : ANIMO_POR_DEFECTO
}

// Volúmenes de Phaser (0 a 1) sobre pistas igualadas a -18 LUFS: todos los ánimos suenan igual de fuerte. La música
// acompaña: Kusi siempre se oye por encima (reglas 14.1, «un sonido a la vez»), así que mientras habla baja a menos
// de la mitad.
export const VOLUMEN = Object.freeze({ fondo: 0.28, fiesta: 0.4, bajoLaVoz: 0.1 })

export function rutaPista(nombre) {
  return 'musica/' + nombre + '.m4a'
}

// La pista que sigue: al azar, pero nunca la misma que acaba de sonar (si hay más de una).
export function siguientePista(lista, anterior = null, azar = Math.random) {
  if (!Array.isArray(lista) || lista.length === 0) throw new Error('La lista de música está vacía.')
  const opciones = lista.length > 1 ? lista.filter((pista) => pista !== anterior) : lista
  return opciones[Math.min(opciones.length - 1, Math.floor(azar() * opciones.length))]
}

// El volumen al que debe ir una pista ahora mismo.
export function volumenDeMusica({ base, hablando = false, silenciado = false }) {
  if (silenciado) return 0
  return hablando ? Math.min(base, VOLUMEN.bajoLaVoz) : base
}

// Un paso del fundido: acerca el volumen al objetivo sin pasarse. «duracionMs» es lo que tarda en ir de 0 a 1.
export function acercarVolumen(actual, objetivo, deltaMs, duracionMs) {
  const paso = Math.max(0, deltaMs) / duracionMs
  if (Math.abs(objetivo - actual) <= paso) return objetivo
  return actual + Math.sign(objetivo - actual) * paso
}
