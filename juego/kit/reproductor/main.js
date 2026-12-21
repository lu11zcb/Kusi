// Arranque del laberinto de Kusi: prepara el puente y carga su guion.

import * as Phaser from 'phaser'
import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import '@fontsource/fredoka/700.css'
import { ANCHO, ALTO, LETRA } from './medidas.js'
import { EscenaCarga } from './escenas/EscenaCarga.js'
import { EscenaHistoria } from './escenas/EscenaHistoria.js'
import { EscenaPuntos } from './escenas/EscenaPuntos.js'
import { EscenaLaberinto } from '../../juegos/laberinto/escenas/EscenaLaberinto.js'
import { elegirRenderizador } from '../../juegos/laberinto/logica/parametrosLaberinto.js'
import { CLAVE_RENDERIZADOR_PEDIDO } from './renderizador.js'
import { crearPuente, CLAVE_PUENTE } from './mensajes/puenteGuion.js'
import { instalarPausaJuego } from './mensajes/pausaJuego.js'
import { crearPantallaPausa } from './interfaz/pantallaPausa.js'
import { instalarActivacionVoz } from './logica/voz.js'
import { guardarSilencioGeneral, leerSilencio, observarSilencio, observarSilencioGeneral } from './efectos/silencio.js'
import { CLAVE_VOLUMEN_MUSICA } from './efectos/musica.js'
import { recolectarPantalla } from './revisar/recolectar.js'

// Sin parámetros, o con ?paquete=laberinto, se usa el guion de ejemplo.
// ?paquete=mensaje espera el guion de la página que contiene el juego.

// El puente escucha desde el primer momento, antes de cargar la letra y de arrancar
// Phaser: un guion que llegue mientras el juego carga espera su turno y no se pierde.
const puente = crearPuente(window)
const silencioDeLaCuenta = new URLSearchParams(window.location.search).get('silencio')
if (window.KusiPuente && (silencioDeLaCuenta === '1' || silencioDeLaCuenta === '0')) {
  guardarSilencioGeneral(silencioDeLaCuenta === '1', { informar: false })
}
instalarActivacionVoz()

async function empezar() {
  // Primero se carga la letra; si no, los textos del lienzo saldrían con otra letra.
  await Promise.all(['500', '600', '700'].map((peso) => document.fonts.load(`${peso} 32px ${LETRA}`, 'áéíóúñ¡¿')))

  // Este tablero es 2D y se organiza en filas estáticas. Canvas evita el
  // coste de los cambios de textura de WebGL en equipos sin GPU dedicada.
  // ?renderizador=auto devuelve la elección a Phaser para comparar los dos.
  const pedido = elegirRenderizador()
  const juego = new Phaser.Game({
    type: pedido === 'canvas' ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'juego',
    width: ANCHO,
    height: ALTO,
    backgroundColor: '#8fd0ef',
    // La escena ya limita las pausas largas. Sin el calentamiento de deltas de
    // Phaser, un móvil con menos FPS conserva los segundos reales del juego.
    fps: { smoothStep: false },
    // El laberinto amplía el lienzo en pantallas alargadas.
    scale: {
      mode: Phaser.Scale.EXPAND,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    // Cada dedo conserva su propio toque aunque otro toque la pantalla.
    input: {
      activePointers: 3,
    },
    scene: [EscenaCarga, EscenaLaberinto, EscenaHistoria, EscenaPuntos],
  })
  // Las pruebas leen desde las escenas qué lienzo se pidió y cuál quedó activo.
  juego.registry.set(CLAVE_RENDERIZADOR_PEDIDO, pedido)
  // Las escenas del laberinto encuentran el puente aquí, antes de su primer cuadro.
  juego.registry.set(CLAVE_PUENTE, puente)
  const volumen = new URLSearchParams(window.location.search).get('volumen_musica')
  if (window.KusiPuente && /^(?:100|[0-9]{1,2})$/.test(volumen ?? '')) {
    juego.registry.set(CLAVE_VOLUMEN_MUSICA, Number(volumen) / 100)
  }
  const aplicarSilencio = (silenciado) => { if (juego.sound) juego.sound.mute = silenciado }
  aplicarSilencio(leerSilencio())
  juego.events.once('ready', () => aplicarSilencio(leerSilencio()))
  juego.events.once('destroy', observarSilencio(aplicarSilencio))
  juego.events.once('destroy', observarSilencioGeneral((silenciado, informar) => {
    if (informar && window.KusiPuente) puente.avisar({ tipo: 'sonido', silenciado })
  }))
  const pantallaPausa = crearPantallaPausa(document)
  instalarPausaJuego(juego, puente, {
    pantalla: pantallaPausa,
    // Solo el APK que entiende este aviso lo solicita. Los APK anteriores
    // siguen recibiendo una secuencia de órdenes sin saltos.
    presencia: !!window.KusiPuente && new URLSearchParams(window.location.search).get('presencia') === '1',
    volverPortada() {
      // El ejemplo normalmente entra directo al nivel. Al salir, la recarga
      // abre la portada del mismo juego y espera otro toque para empezar.
      const direccion = new URL(window.location.href)
      if (direccion.searchParams.get('paquete') === 'mensaje') direccion.searchParams.delete('paquete')
      direccion.searchParams.set('portada', '1')
      window.history.replaceState(window.history.state, '', direccion)
      window.location.reload()
    },
  })
  juego.events.once('destroy', pantallaPausa.ocultar)
  window.__kusiPantalla = () => recolectarPantalla(juego, { ancho: window.innerWidth, alto: window.innerHeight })
}

empezar()
