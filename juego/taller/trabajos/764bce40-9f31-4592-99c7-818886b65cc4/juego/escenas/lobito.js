import { crearCriatura } from '#kit/reproductor/dibujos/criaturaAnimada.js'
import { escarcha, hundirRapido, salpicar } from '../efectos/escarcha.js'
import { FRASES } from '../frases.js'
import { AGUA_LOBITO, avanzarLobito, crearLobito, prepararSaltoLobito } from '../logica/lobito.js'
import { avanzarLetra, relanzar } from '../logica/vuelo.js'

const ANCHO = 105
const ORIGEN_Y = 180 / 256
const CUERPO = 8
const ESTORNUDO = 'figura-lobito-estornuda'

function crearEstornudo(escena) {
  if (!escena.textures.exists(ESTORNUDO)) return null
  const textura = escena.textures.get(ESTORNUDO)
  const { width: ancho, height: lado } = textura.getSourceImage()
  if (ancho !== lado * 3) return null
  for (let i = 0; i < 3; i++) {
    if (!textura.has(String(i))) textura.add(String(i), 0, i * lado, 0, lado, lado)
  }
  return escena.add.image(0, 0, ESTORNUDO, '0').setOrigin(0.5, ORIGEN_Y)
    .setScale(ANCHO / (lado * 0.92)).setDepth(CUERPO).setVisible(false)
}

function nariz(estado) {
  return { x: estado.x + 45 * estado.direccion, y: estado.y - 27 }
}

function dibujarCriatura(criatura, estornudo, estado, tiempo, vida) {
  const { fase, x, y, direccion, duracion } = estado
  const asoma = fase === 'avisando' ? 8 * Math.min(1, estado.tiempo / 0.18) : 0
  const usaTira = Boolean(estornudo && fase === 'estornudando')
  const bajoAgua = fase !== 'saltando' && fase !== 'mordiendo'
  criatura.setVisible(!usaTira && y - asoma < AGUA_LOBITO + 46)
  if (criatura.visible) {
    criatura.animar(vida && (fase === 'nadando' || fase === 'saltando'), direccion, tiempo * 1000)
    const angulo = fase === 'saltando' ? direccion * (32 * estado.tiempo / duracion - 18) : -direccion * asoma * 1.5
    criatura.setPosition(x, y - asoma + (criatura.setCrop ? 0 : 12)).setAngle(angulo)
    if (criatura.setCrop) {
      if (bajoAgua) {
        const corte = criatura.displayOriginY + (AGUA_LOBITO - criatura.y) / criatura.scaleY
        criatura.setCrop(0, 0, 256, Math.max(0, Math.min(256, corte)))
      } else criatura.setCrop()
    }
  }
  estornudo?.setVisible(usaTira)
  if (usaTira) {
    estornudo.setPosition(x, y - 6).setFlipX(direccion < 0)
      .setFrame(String(Math.min(2, Math.floor(estado.tiempo * 3))))
    const lado = estornudo.frame.height
    estornudo.setCrop(0, 0, lado, estornudo.displayOriginY + 6 / estornudo.scaleY)
  }
}

function dibujarAgua(agua, estado, tiempo) {
  const { fase, x, direccion } = estado
  agua.clear()
  if (fase === 'nadando') {
    for (let i = 0; i < 4; i++) {
      const t = (tiempo * 1.7 + i / 4) % 1
      agua.fillStyle(0xe7faff, 0.66 * (1 - t))
      agua.fillEllipse(x - direccion * (17 + 70 * t), AGUA_LOBITO + 1 + (i % 2) * 5, 10 + 34 * t, 2 + t)
    }
  } else if (fase === 'avisando' || (fase === 'zambullendose' && !estado.objetivo)) {
    for (let i = 0; i < 5; i++) {
      const t = (estado.tiempo * 2.2 + i / 5) % 1
      agua.lineStyle(1.5, 0xe7faff, 0.9 * (1 - t))
      agua.strokeCircle(x + direccion * 25 + (i - 2) * 12, AGUA_LOBITO - t * (21 + i * 4), 3 + 4 * t)
    }
  }
}

export function crearLobitoEnMar(escena) {
  let estado = crearLobito(escena.estado.semilla, escena.estado.nivel)
  if (!estado) return null
  const criatura = crearCriatura(escena, 'criatura-lobito', { alto: ANCHO }).setDepth(CUERPO)
  criatura.setOrigin?.(0.5, ORIGEN_Y)
  const estornudo = crearEstornudo(escena)
  const agua = escena.vida ? escena.add.graphics().setDepth(CUERPO + 0.1) : null
  let presentado = false
  let captura = null

  function actualizarCaptura() {
    if (!captura) return
    const { dibujo, escala } = captura
    const { x, y } = nariz(estado)
    if (estado.relanzar === captura.letra.id) {
      captura.letra = relanzar(captura.letra, { x, y })
      captura.edad = 0.25
      dibujo.setPosition(x, y).setScale(escala).setAngle(0).setAlpha(1).setVisible(true)
      escena.letras.set(captura.letra.id, captura)
      captura = null
      escarcha(escena, x, y, 10, 45)
      escena.sonidos.achis()
      escena.decir(FRASES.estornudo)
    } else if (estado.fase === 'asomando' && !estado.correcta) {
      dibujo.destroy()
      captura = null
    } else {
      const visible = estado.fase === 'mordiendo' || estado.fase === 'zambullendose'
      dibujo.setVisible(visible).setPosition(x, y).setScale(escala * 0.5).setAngle(estado.direccion * -13)
        .setAlpha(Math.max(0, Math.min(1, (AGUA_LOBITO + 16 - y) / 30)))
    }
  }

  dibujarCriatura(criatura, estornudo, estado, 0, escena.vida)
  return {
    actualizar(segundos, bolas) {
      const anterior = estado
      const pedido = escena.pedidoEnAire
      const letras = pedido ? Array.from(escena.letras.values(), ({ letra }) => letra) : []
      // La letra recuperada sale por el hocico cuando las otras ya han
      // despejado el arco. El estornudo dura un segundo antes de relanzarla.
      const aplazarEstornudo = estado.fase === 'asomando' && estado.correcta &&
        Array.from(escena.letras.values(), ({ letra }) => letra)
          .some((letra) => avanzarLetra(letra, 1).estado === 'volando')
      estado = avanzarLobito(estado, segundos, { letras, bolas, pedido, aplazarEstornudo })

      if (anterior.fase !== estado.fase) {
        if (estado.fase === 'avisando') {
          escena.sonidos.blub()
          if (!presentado) escena.decir(FRASES.lobito)
          presentado = true
        }
        const saltoCompleto = anterior.fase === 'saltando' && estado.fase === 'nadando'
        if (estado.fase === 'saltando' || saltoCompleto) salpicar(escena, estado.x, AGUA_LOBITO)
      }
      if (anterior.fase === 'zambullendose' && anterior.y < AGUA_LOBITO && estado.y >= AGUA_LOBITO) {
        salpicar(escena, estado.x, AGUA_LOBITO)
      }
      if (estado.mordida !== null) {
        captura = escena.letras.get(estado.mordida)
        escena.retirarLetra(estado.mordida)
        captura.halo = null
        captura.pico = null
      }
      actualizarCaptura()
      dibujarCriatura(criatura, estornudo, estado, escena.tiempoMundo, escena.vida)
      if (agua) dibujarAgua(agua, estado, escena.tiempoMundo)
    },
    tieneLetra: () => Boolean(captura),
    descartarCaptura() {
      if (!captura) return
      hundirRapido(escena, captura.dibujo)
      captura = null
      estado = { ...estado, correcta: false }
    },
    estado: () => ({ fase: estado.fase, x: estado.x }),
    retirar() {
      captura?.dibujo.destroy()
      criatura.destroy()
      estornudo?.destroy()
      agua?.destroy()
    },
    saltar() {
      if (estado.fase !== 'nadando' || !escena.estado.pedido) return false
      estado = prepararSaltoLobito(estado)
      return true
    },
  }
}
