import { crearTutorial } from '#kit/reproductor/interfaz/tutorial.js'
import { INTI } from '../datos/plaza.js'
import { partesDelNivel } from '../datos/partes.js'
import { FRASES } from '../logica/fases.js'
import { lugarDeFlecha } from '../logica/senales.js'

const primeraParte = partesDelNivel(1)[0]
export const PRENDA_TUTORIAL = primeraParte.prenda

function enPantalla(escena, objetivo, referencia = objetivo) {
  const { scrollX, scrollY } = escena.cameras.main
  const { width, height } = escena.scale
  const x = objetivo.x - scrollX, y = objetivo.y - scrollY
  if (x >= 35 && x <= width - 35 && y >= 35 && y <= height - 35) return { x, y }
  // Hasta que entre en cámara, la mano apunta a la señal que indica su dirección.
  return lugarDeFlecha(referencia.x - scrollX - width / 2, referencia.y - scrollY - height / 2, width, height)
}

export function crearTutorialTraje(escena) {
  const frases = FRASES.tutorial
  const escondite = escena.escondites.find((e) => e.prenda === PRENDA_TUTORIAL)
  const joystick = () => escena.controles.estado().joystick
  const cargada = () => escena.cargada?.id === PRENDA_TUTORIAL
  const puesta = () => escena.estado.puestas.includes(PRENDA_TUTORIAL)
  const zona = () => escena.probador?.zonas[primeraParte.id]
  const buscar = () => {
    const suelta = escena.sueltos.find((s) => s.id === PRENDA_TUTORIAL)
    const pista = escena.pistas.find((p) => p.prenda === PRENDA_TUTORIAL)
    return escena.probador?.volver[0] ?? enPantalla(escena, suelta?.objeto ?? pista?.objeto ?? escondite, suelta?.objeto ?? escondite)
  }
  const llevar = () => escena.probador?.volver[0] ?? (cargada()
    ? enPantalla(escena, { x: INTI.x, y: INTI.y - INTI.alto / 2 })
    : buscar())
  const pasos = [
    { frase: frases.caminar, gesto: 'joystick', objetivo: joystick,
      hacia: () => { const { x, y } = joystick(); return { x: x + 60, y } },
      hecho: () => escena.distanciaTutorial >= 120 },
    { frase: frases.buscar, gesto: 'tocar', objetivo: buscar, hecho: () => cargada() || puesta() },
    { frase: frases.llevar, gesto: 'tocar', objetivo: llevar, hecho: () => (cargada() && !!zona()) || puesta() },
    { frase: frases.vestir, gesto: 'tocar', objetivo: () => (cargada() && zona()) || llevar(), hecho: puesta },
  ]
  return crearTutorial(escena, {
    decir(frase, opciones) {
      // Al avanzar deprisa, conserva el turno de voz para los pasos pendientes
      // y para la explicación de la prenda que da el probador.
      const paso = pasos.find((p) => p.frase === frase)
      if (paso && !paso.hecho()) escena.decir(frase, opciones)
    },
  }, {
    pasos,
    alTerminar: () => {
      // El kit también llama aquí al omitir el tutorial. Solo celebra una puesta real.
      if (puesta()) escena.decir(frases.cierre, { tipo: 'respuesta' })
    },
  })
}
