// La mano que señala algo del mundo cuando Kusi lo nombra («Ahí está el muelle red»), además de que brille. Es la
// misma mano del tutorial («mano-guia»). Si la cosa está fuera de la pantalla, la mano espera en el borde apuntando
// hacia allá y vuelve a ponerse debajo de la cosa cuando aparece. Sube y baja suave para que se note.
//
//   import { señalar } from '#kit/reproductor/interfaz/senalar.js'
//   this.hud.decir('Este es el muelle red.')
//   const señal = señalar(this, this.muelleRojo)           // 4 s; o { segundos: null } y luego señal.quitar()
//
// Se usa cada vez que Kusi nombra algo que hay que buscar o tocar, y la primera vez que aparece algo nuevo para
// presionar (reglas.md 14.5).

import { ANGULO_DEL_DEDO, posicionDeSenal } from '../logica/senalar.js'

const PROFUNDIDAD = 9990
const LADO = 96
const PERIODO = 1.2

export function señalar(escena, objetivo, { segundos = 4, alTerminar = null } = {}) {
  if (!escena.textures.exists('mano-guia') || !objetivo?.active) return { quitar() {} }
  const mano = escena.add.image(0, 0, 'mano-guia').setOrigin(0.22, 0.16).setScrollFactor(0).setDepth(PROFUNDIDAD)
  const escala = LADO / Math.max(mano.width, mano.height)
  let tiempo = 0
  let quitada = false

  function actualizar(_t, delta) {
    if (!objetivo.active) return quitar()
    tiempo += delta / 1000
    const camara = escena.cameras.main
    const centro = objetivo.getCenter ? objetivo.getCenter() : { x: objetivo.x, y: objetivo.y }
    const punto = { x: (centro.x - camara.worldView.x) * camara.zoom, y: (centro.y - camara.worldView.y) * camara.zoom }
    const alto = (objetivo.displayHeight ?? 0) * camara.zoom
    const lugar = posicionDeSenal({ punto, vista: { ancho: camara.width, alto: camara.height }, alto })
    // El vaivén va en la dirección del dedo: la mano «toca» la cosa sin taparla.
    const vaiven = Math.sin(tiempo * 2 * Math.PI / PERIODO) * 8
    const dedo = (lugar.giro + ANGULO_DEL_DEDO) * Math.PI / 180
    mano.setPosition(lugar.x + Math.cos(dedo) * vaiven, lugar.y + Math.sin(dedo) * vaiven).setAngle(lugar.giro).setScale(escala)
    if (segundos !== null && tiempo >= segundos) quitar()
  }

  function quitar() {
    if (quitada) return
    quitada = true
    escena.events.off('update', actualizar)
    escena.events.off('shutdown', quitar)
    mano.destroy()
    alTerminar?.()
  }

  escena.events.on('update', actualizar)
  escena.events.once('shutdown', quitar)
  actualizar(0, 0)
  return { quitar }
}
