import { SonidosLaberinto } from '#kit/reproductor/efectos/SonidosLaberinto.js'

export function crearSonidos(escena, silenciado) {
  const efectos = new SonidosLaberinto(escena, { activo: escena.vida, silenciado })
  const notas = new Set()
  let rafaga
  function detenerNotas() {
    for (const nota of notas) nota.stop()
    notas.clear()
  }

  function reproducir(duracion, pico, preparar, ataque = 0.025) {
    const contexto = escena.sound?.context
    if (!escena.vida || efectos.silenciado || contexto?.state !== 'running') return
    const ahora = contexto.currentTime
    const volumen = contexto.createGain()
    const { fuente, salida = fuente } = preparar(contexto, ahora)
    volumen.gain.setValueAtTime(0, ahora)
    volumen.gain.linearRampToValueAtTime(pico, ahora + ataque)
    volumen.gain.exponentialRampToValueAtTime(0.001, ahora + duracion - 0.01)
    salida.connect(volumen)
    volumen.connect(contexto.destination)
    notas.add(fuente)
    fuente.onended = () => {
      notas.delete(fuente)
      fuente.disconnect()
      if (salida !== fuente) salida.disconnect()
      volumen.disconnect()
    }
    fuente.start(ahora)
    fuente.stop(ahora + duracion)
    return fuente
  }

  return {
    crac() {
      const duracion = 0.09
      reproducir(duracion, 0.2, (contexto, ahora) => {
        const fuente = contexto.createBufferSource()
        fuente.buffer = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * duracion), contexto.sampleRate)
        const muestras = fuente.buffer.getChannelData(0)
        for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1
        const salida = contexto.createBiquadFilter()
        salida.type = 'bandpass'
        salida.Q.value = 0.85
        salida.frequency.setValueAtTime(2800, ahora)
        salida.frequency.exponentialRampToValueAtTime(1050, ahora + duracion)
        fuente.connect(salida)
        return { fuente, salida }
      }, 0.003)
    },
    ballena() {
      reproducir(1.2, 0.15, (contexto, ahora) => {
        const fuente = contexto.createOscillator()
        fuente.frequency.setValueAtTime(110, ahora)
        fuente.frequency.exponentialRampToValueAtTime(144, ahora + 0.36)
        fuente.frequency.exponentialRampToValueAtTime(96, ahora + 1.14)
        return { fuente }
      }, 0.2)
    },
    blub() {
      reproducir(0.21, 0.09, (contexto, ahora) => {
        const fuente = contexto.createOscillator()
        fuente.frequency.setValueAtTime(125, ahora)
        fuente.frequency.exponentialRampToValueAtTime(290, ahora + 0.14)
        return { fuente }
      })
    },
    achis() {
      reproducir(0.27, 0.23, (contexto, ahora) => {
        const fuente = contexto.createBufferSource()
        fuente.buffer = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * 0.27), contexto.sampleRate)
        const muestras = fuente.buffer.getChannelData(0)
        for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1
        const salida = contexto.createBiquadFilter()
        salida.type = 'bandpass'
        salida.frequency.setValueAtTime(900, ahora)
        salida.frequency.exponentialRampToValueAtTime(2900, ahora + 0.08)
        fuente.connect(salida)
        return { fuente, salida }
      }, 0.08)
    },
    viento() {
      rafaga = reproducir(4.5, 0.16, (contexto, ahora) => {
        const fuente = contexto.createBufferSource()
        fuente.buffer = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * 4.5), contexto.sampleRate)
        const muestras = fuente.buffer.getChannelData(0)
        for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1
        const salida = contexto.createBiquadFilter()
        salida.type = 'bandpass'
        salida.Q.value = 1.4
        salida.frequency.setValueAtTime(220, ahora)
        salida.frequency.exponentialRampToValueAtTime(510, ahora + 1.5)
        salida.frequency.exponentialRampToValueAtTime(230, ahora + 4.5)
        fuente.connect(salida)
        return { fuente, salida }
      }, 1.5)
    },
    callarViento() {
      if (notas.delete(rafaga)) rafaga.stop()
      rafaga = null
    },
    cambiarSilencio() {
      const apagado = efectos.cambiarSilencio()
      if (apagado) detenerNotas()
      return apagado
    },
    destruir() {
      detenerNotas()
      efectos.destruir()
    },
  }
}
