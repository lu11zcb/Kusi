// El reloj de la escena y las demoras de Phaser están en milisegundos.
export function duracionFrase(texto) {
  return 350 + 70 * Array.from(texto).length
}

// El kit puede intentar una grabación y dos voces, con hasta 2 s de espera
// para cada inicio. Si no suena ninguna, el globo permite seguir jugando.
const LIMITE_INICIO = 6250

export function crearRelojDeVoz(ahora, reproducir) {
  let vozHasta = -Infinity
  let cantoHasta = -Infinity
  let activa = null
  const pendientes = []

  function actualizar() {
    const tiempo = ahora()
    if (activa && !activa.sonando && tiempo >= activa.limite) activa = null
    if (activa || tiempo < cantoHasta) return

    // Una acción musical y sus frases ocupan turnos consecutivos.
    while (typeof pendientes[0] === 'function') {
      if (tiempo < vozHasta) return
      const cantar = pendientes.shift()
      cantoHasta = tiempo + cantar()
      if (tiempo < cantoHasta) return
    }
    if (!pendientes.length) return
    const frase = pendientes.shift()
    const duracion = duracionFrase(frase.texto)
    vozHasta = Math.max(tiempo, vozHasta) + duracion
    const turno = { sonando: false, limite: tiempo + LIMITE_INICIO }
    activa = turno
    reproducir(frase, {
      alEmpezar() {
        if (activa !== turno) return
        turno.sonando = true
        vozHasta = Math.max(vozHasta, ahora() + duracion)
      },
      alTerminar() {
        if (activa !== turno) return
        activa = null
        vozHasta = Math.max(vozHasta, ahora())
      },
    })
  }

  const libre = (pausa = 0) => !activa && !pendientes.length && ahora() >= Math.max(vozHasta + pausa, cantoHasta)
  return {
    decir(frase) {
      if (frase.tipo === 'comentario' && !libre()) return
      pendientes.push(frase)
      actualizar()
    },
    encadenar(cantar, ...frases) {
      pendientes.push(cantar, ...frases)
      actualizar()
    },
    reservarCanto(duracion) {
      cantoHasta = Math.max(cantoHasta, ahora() + duracion)
    },
    liberarCanto() {
      cantoHasta = -Infinity
    },
    actualizar,
    sonando: () => Boolean(activa?.sonando),
    libre,
  }
}
