// El niño (o la maestra) apaga los sonidos del laberinto una vez y se queda
// apagado en los niveles siguientes y al volver a abrir el juego. La marca se
// guarda en localStorage; si el WebView no permite almacenamiento, se recuerda
// durante la sesión, igual que la mano que enseña a deslizar.
const CLAVE_SILENCIO = 'kusi-laberinto-silencio-v1'
const CLAVE_SILENCIO_GENERAL = 'kusi-silencio-general-v1'
const SILENCIADO = 'si'
const ACTIVADO = 'no'
let silenciadoEnEstaSesion = false
let silencioGeneralEnEstaSesion = false
const oyentes = new Set()
const oyentesGenerales = new Set()

function leer(clave, respaldo) {
  try {
    const guardado = globalThis.localStorage.getItem(clave)
    return guardado === null ? respaldo : guardado === SILENCIADO
  } catch {
    return respaldo
  }
}

function guardar(clave, valor) {
  try {
    globalThis.localStorage.setItem(clave, valor ? SILENCIADO : ACTIVADO)
  } catch {
    // Sin almacenamiento basta la memoria del módulo para esta sesión.
  }
}

export function leerSilencioGeneral() {
  return leer(CLAVE_SILENCIO_GENERAL, silencioGeneralEnEstaSesion)
}

export function leerSilencio() {
  return leerSilencioGeneral() || leer(CLAVE_SILENCIO, silenciadoEnEstaSesion)
}

export function guardarSilencio(silenciado) {
  silenciadoEnEstaSesion = Boolean(silenciado)
  guardar(CLAVE_SILENCIO, silenciadoEnEstaSesion)
  for (const cambiar of oyentes) cambiar(leerSilencio())
}

export function guardarSilencioGeneral(silenciado, { informar = true } = {}) {
  silencioGeneralEnEstaSesion = Boolean(silenciado)
  guardar(CLAVE_SILENCIO_GENERAL, silencioGeneralEnEstaSesion)
  for (const cambiar of oyentes) cambiar(leerSilencio())
  for (const cambiar of oyentesGenerales) cambiar(silencioGeneralEnEstaSesion, informar)
}

export function observarSilencio(cambiar) {
  oyentes.add(cambiar)
  return () => oyentes.delete(cambiar)
}

export function observarSilencioGeneral(cambiar) {
  oyentesGenerales.add(cambiar)
  return () => oyentesGenerales.delete(cambiar)
}
