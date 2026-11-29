// El «toc» suave al tocar un botón de la interfaz (Pausa, Ayuda, Escuchar, Sonido y Soltar): el mismo sonido de los
// botones de la app (movil, SonidosApp.kt), para que todo se sienta igual de vivo. Se calla con el botón Sonido.
//
// recursos/sonidos/toque.wav se hizo con código (ver su ORIGEN.md): no es de ningún paquete ni tiene licencia ajena.

import { leerSilencio } from './silencio.js'

const CLAVE = 'kusi-toque'
const VOLUMEN = 0.3

export function pedirSonidoToque(escena) {
  if (!escena.cache.audio.exists(CLAVE)) escena.load.audio(CLAVE, 'sonidos/toque.wav')
}

export function sonarToque(escena) {
  if (leerSilencio() || !escena.cache.audio.exists(CLAVE)) return
  escena.sound.play(CLAVE, { volume: VOLUMEN })
}
