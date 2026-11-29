// Lo que necesita la carga para abrir un juego del taller dentro del navegador: traer
// su ficha, registrar su escena y dibujar una figura simple si falta una pieza. Las
// decisiones (qué juego, qué rutas, si la ficha está completa) están en
// ../datos/registroJuegos.js, que se prueba sin navegador.

import { COLOR } from '../medidas.js'
import { rutaFicha, rutaVoz } from '../datos/registroJuegos.js'
import { avisarPartida } from '../../../juegos/laberinto/logica/partidaLaberinto.js'
import { leerPuente, AVISO_CARGADO } from '../mensajes/puenteGuion.js'
import { apagarMicrofono } from '../interfaz/microfono.js'
import { crearMusica, musicaDeLaEscena } from '../efectos/musica.js'
import { ANIMO_POR_DEFECTO } from '../logica/musica.js'

// Trae juego.js del trabajo cuando se abre el juego, no al arrancar Vite: un trabajo
// que terminó hace un minuto se abre sin reiniciar nada. La ruta sale de rutaFicha,
// que solo acepta un UUID, así que no se puede pedir otra carpeta.
export async function cargarFicha(trabajo) {
  const direccion = new URL(rutaFicha(trabajo), document.baseURI).href
  try {
    const modulo = await import(/* @vite-ignore */ direccion)
    return modulo.default
  } catch (error) {
    throw new Error('No se pudo abrir el juego del trabajo ' + trabajo + ': ' + (error?.message ?? error))
  }
}

export async function cargarGrabaciones(trabajo, signal) {
  const ruta = new URL(rutaVoz(trabajo), document.baseURI).href
  try {
    const respuesta = await fetch(ruta + 'voz.json', { signal })
    if (!respuesta.ok) return null
    const indice = await respuesta.json()
    if (indice?.frases && typeof indice.frases === 'object') return { indice, ruta }
  } catch { /* Un trabajo sin índice válido puede usar la voz de respaldo. */ }
  return null
}

// Phaser usa la clave que la escena pone en su constructor y no acepta dos escenas con
// la misma. Esta subclase le da a cada trabajo su propia clave («taller:<id>») y, al
// terminar su create(), avisa que el juego abrió (por si el juego no lo hizo) y le pone
// la música de fondo del kit con el ánimo de su ficha. Un juego que ya creó su música
// (efectos/musica.js) se queda con la suya: nunca suenan dos a la vez.
export function escenaDelTrabajo(Escena, clave, usaMicrofono = false, animoMusica = ANIMO_POR_DEFECTO) {
  return class EscenaDelTaller extends Escena {
    constructor() {
      super()
      this.sys.settings.key = clave
    }

    init(datos) {
      this.scene.get('puntos')?.abrirJuego(this, datos)
      return super.init?.(datos)
    }

    create(...argumentos) {
      try {
        if (usaMicrofono) {
          const cerrar = () => {
            apagarMicrofono()
            this.events.off('pause', apagarMicrofono)
            this.events.off('sleep', apagarMicrofono)
            this.events.off('shutdown', cerrar)
            this.events.off('destroy', cerrar)
          }
          this.events.on('pause', apagarMicrofono)
          this.events.on('sleep', apagarMicrofono)
          this.events.once('shutdown', cerrar)
          this.events.once('destroy', cerrar)
        }
        const resultado = super.create?.(...argumentos)
        ponerMusica(this, animoMusica)
        avisarQueAbrio(this)
        return resultado
      } catch (error) {
        avisarQueSeCayo(this, error)
        throw error
      }
    }
  }
}

// La música no debe tumbar un juego que ya abrió: si falla, el juego sigue sin ella.
function ponerMusica(escena, animo) {
  try {
    if (!musicaDeLaEscena(escena)) crearMusica(escena, { animo, fiesta: 'fiesta' })
  } catch (error) {
    console.warn('[carga] No se pudo poner la música del juego:', error)
  }
}

// El aviso «listo» es único por partida: si el juego ya lo mandó, este no se repite.
// Así el panel y la app se enteran igual aunque el juego lo haya olvidado.
function avisarQueAbrio(escena) {
  try {
    const datos = escena.sys.settings.data ?? {}
    const { paquete, partida, trabajo } = datos
    if (partida && paquete) {
      avisarPartida(partida, 'listo', { familia: paquete.familia, nivel: (datos.indiceNivel ?? 0) + 1 })
      // Cargado describe esta apertura: se avisa una vez, la primera vez que un nivel está en pantalla. No depende
      // de quién mandó el «listo»: muchos juegos lo mandan ellos mismos en su create, y entonces la app nunca se
      // enteraba de que el juego abrió (su botón Pausa quedaba apagado). Tampoco de si la partida se reanuda.
      if (!partida.cargadoAvisado) {
        partida.cargadoAvisado = true
        leerPuente(escena.game)?.avisar({ tipo: AVISO_CARGADO, niveles: paquete.retos.length })
      }
    }
    // Las pruebas y el revisor leen aquí qué juego quedó abierto.
    window.kusi = Object.assign(window.kusi ?? {}, {
      listo: true,
      juego: { familia: paquete?.familia ?? null, trabajo: trabajo ?? null, clave: escena.sys.settings.key },
    })
  } catch (error) {
    console.error('[carga] No se pudo avisar que abrió el juego del taller:', error)
  }
}

// Un juego que se cae al empezar también se registra: la página recibe un solo «fallo».
function avisarQueSeCayo(escena, error) {
  const motivo = 'El juego del taller se cayó al empezar: ' + String(error?.message ?? error)
  console.error('[carga] ' + motivo, error)
  const partida = escena.sys.settings.data?.partida
  if (partida) avisarPartida(partida, 'fallo', { motivo })
  leerPuente(escena.game)?.avisar({ tipo: 'error', motivo })
}

// Si una pieza no llegó (no existe o no se pudo leer), el juego no se cae: usa una
// figura simple, una forma redonda con el contorno de tinta del kit (reglas.md, regla 10).
export function dibujarFiguraSimple(escena, clave) {
  const lado = 256
  const figura = escena.make.graphics({ x: 0, y: 0 }, false)
  figura.fillStyle(Number.parseInt(COLOR.arena.slice(1), 16), 1)
  figura.fillCircle(lado / 2, lado / 2, 100)
  figura.lineStyle(8, Number.parseInt(COLOR.tinta.slice(1), 16), 1)
  figura.strokeCircle(lado / 2, lado / 2, 100)
  figura.generateTexture(clave, lado, lado)
  figura.destroy()
}
