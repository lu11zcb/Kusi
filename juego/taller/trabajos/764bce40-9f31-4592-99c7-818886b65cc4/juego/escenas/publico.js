import { NUMERO } from '#kit/reproductor/medidas.js'
import { darVida, sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import { prepararTira } from '../dibujos/tiras.js'
import { CICLOS, MUNDO, avanzarCiclo, crearCiclo, edadDelCiclo } from '../logica/mundoVivo.js'
import { crearPollito } from './pollito.js'

const FOCA = 'figura-foca-aplaude'
const SALUDO = { minimo: 6, maximo: 10, duracion: 0.65 }
const APLAUSOS = [1, 2, 1, 2]

function crearFoca(escena, sitio, azar) {
  const base = escena.add.container(sitio.x, sitio.y).setDepth(6)
  sombraBajo(escena, base, { ancho: sitio.ancho * 0.74, alto: 11, alfa: 0.19 })
  const cuerpo = escena.add.container()
  const lista = prepararTira(escena, FOCA)
  const escala = sitio.ancho / 700
  const dibujo = lista
    ? escena.add.image(0, 0, FOCA, '0').setOrigin(0.5, 735 / 768).setScale(escala).setFlipX(sitio.volteada)
    : escena.add.ellipse(0, -sitio.ancho * 0.35, sitio.ancho, sitio.ancho * 0.7, 0x898899).setStrokeStyle(2, NUMERO.tinta)
  const parpados = lista ? [[182, 375], [336, 387]].map(([x, y]) => {
    const dx = (x - 384) * escala * (sitio.volteada ? -1 : 1)
    return escena.add.ellipse(dx, (y - 735) * escala, 56 * escala, 63 * escala, 0xb6afbc).setVisible(false)
  }) : []
  cuerpo.add([dibujo, ...parpados])
  base.add(cuerpo)
  darVida(escena, cuerpo, 'respirar', { fuerza: 0.54 })
  let ciclo = crearCiclo(CICLOS.parpadeo, azar)
  let parpadea = false
  let cuadro = 0

  return {
    actualizar(tiempo, desdeCoro, desdeAcierto, saluda, viento) {
      const aplauso = APLAUSOS[Math.floor(desdeAcierto / 0.145)]
      const gesto = viento ? 0 : aplauso ?? (saluda ? 1 : 0)
      if (lista && cuadro !== gesto) dibujo.setFrame(String(gesto))
      cuadro = gesto

      ciclo = avanzarCiclo(ciclo, CICLOS.parpadeo, tiempo, azar)
      const edad = edadDelCiclo(ciclo, CICLOS.parpadeo, tiempo)
      parpadea = gesto === 0 && edad !== null
      for (const parpado of parpados) {
        parpado.setVisible(parpadea)
        if (parpadea) parpado.setScale(1, Math.sin(Math.PI * edad / CICLOS.parpadeo.duracion))
      }
      cuerpo.angle = viento ? -8 * viento : desdeCoro < 0.5 ? 4 * Math.sin(4 * Math.PI * desdeCoro) : 0
      cuerpo.y = viento ? 12 * viento : desdeAcierto < 0.36 ? -7 * Math.sin(Math.PI * desdeAcierto / 0.36) : 0
    },
    estado: () => ({ x: sitio.x, y: sitio.y + cuerpo.y, parpadea, angulo: cuerpo.angle, cuadro }),
  }
}

export function crearPublico(escena, azar = Math.random) {
  const focas = MUNDO.focas.map((sitio) => crearFoca(escena, sitio, azar))
  const pollito = crearPollito(escena, azar)
  let invitados = []
  let relojPollito = 0
  const inicial = pollito.actualizar(0)
  let pollitos = [escena.vida ? inicial : { ...inicial, fase: 'quieto' }]
  let saludo = crearCiclo(SALUDO, azar)
  let focaQueSaluda = Math.floor(azar() * focas.length)
  let coro = -Infinity
  let acierto = -Infinity

  return {
    actualizar(tiempo, viento, sopla, segundos) {
      if (!escena.vida) return
      // La ventisca puede frenar la pasada por el hielo, pero no el salto ni la zambullida.
      if (!sopla || pollitos[0]?.mar !== undefined) relojPollito += segundos
      pollitos = [pollito.actualizar(relojPollito)]
      for (const invitado of invitados) {
        const pose = invitado.actualizar(relojPollito)
        if (pose) pollitos.push(pose)
      }
      invitados = invitados.filter((invitado) => !invitado.terminado())

      const siguiente = avanzarCiclo(saludo, SALUDO, tiempo, azar)
      if (siguiente !== saludo) focaQueSaluda = (focaQueSaluda + 1) % focas.length
      saludo = siguiente
      const saludando = edadDelCiclo(saludo, SALUDO, tiempo) !== null
      focas.forEach((foca, indice) => foca.actualizar(tiempo, tiempo - coro, tiempo - acierto,
        saludando && indice === focaQueSaluda, sopla ? viento : 0))
    },
    cantar(tiempo) { coro = tiempo },
    acertar(tiempo) { acierto = tiempo },
    desfilar() {
      if (!escena.vida) return
      invitados = [1, 2].map((indice) => crearPollito(escena, azar, relojPollito + (indice - 1) * 0.43, indice))
    },
    estado: () => ({ focas: focas.map((foca) => foca.estado()), pollitos }),
  }
}
