import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { leerSilencio } from '#kit/reproductor/efectos/silencio.js'
import { MELODIA } from '../logica/melodia.js'

// El reloj de audio agenda por adelantado: los cuadros de dibujo no cortan los compases.
export function crearMusicaFiesta(escena) {
  const contexto = escena.sound.context
  if (!contexto?.createOscillator) return { actualizar() {}, iniciar() {}, efecto() {}, final() {} }
  const salida = contexto.createGain()
  salida.gain.value = 0
  salida.connect(contexto.destination)
  const salidaFlauta = contexto.createGain()
  salidaFlauta.gain.value = 0
  salidaFlauta.connect(contexto.destination)
  const voces = new Set()
  let iniciada = false, cerrada = false, fiesta = false, paso = 0, siguiente = 0, hablaHasta = 0
  const notas = MELODIA.flat()
  const callada = () => escena.silenciado || leerSilencio() || !vidaActiva()
  const tono = (frecuencia, cuando, duracion, fuerza, tipo = 'sine', vibrato = false, destino = salida) => {
    const oscilador = contexto.createOscillator(), volumen = contexto.createGain()
    oscilador.type = tipo
    oscilador.frequency.setValueAtTime(frecuencia, cuando)
    volumen.gain.setValueAtTime(0, cuando)
    volumen.gain.linearRampToValueAtTime(fuerza, cuando + 0.012)
    volumen.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion)
    oscilador.connect(volumen); volumen.connect(destino)
    let ondulador, amplitud
    if (vibrato) {
      ondulador = contexto.createOscillator(); amplitud = contexto.createGain()
      ondulador.frequency.value = 5.2; amplitud.gain.value = 3
      ondulador.connect(amplitud); amplitud.connect(oscilador.frequency)
      ondulador.start(cuando); ondulador.stop(cuando + duracion + 0.02)
    } else if (tipo === 'triangle') oscilador.frequency.exponentialRampToValueAtTime(40, cuando + duracion)
    voces.add(oscilador)
    oscilador.onended = () => {
      voces.delete(oscilador); oscilador.disconnect(); volumen.disconnect()
      ondulador?.disconnect(); amplitud?.disconnect()
    }
    oscilador.start(cuando); oscilador.stop(cuando + duracion + 0.025)
  }
  const iniciar = () => {
    if (cerrada) return
    iniciada = true
    if (contexto.state === 'suspended') contexto.resume().catch(() => {})
  }
  // Incluye repetir tocando a Kusi, Escuchar y cualquier otra frase del HUD.
  const decirOriginal = escena.hud.decir
  escena.hud.decir = (frase, opciones, reproducir) => {
    hablaHasta = escena.time.now + Math.max(2000, (frase?.length || 0) * 85)
    return decirOriginal(frase, opciones, reproducir)
  }
  const actualizar = () => {
    const ahora = contexto.currentTime
    const hablando = escena.time.now < hablaHasta || globalThis.speechSynthesis?.speaking
    salida.gain.setTargetAtTime(callada() || !iniciada ? 0 : (fiesta ? 0.15 : 0.075) * (hablando ? 0.18 : 1), ahora, 0.035)
    salidaFlauta.gain.setTargetAtTime(callada() || !iniciada ? 0 : 0.14, ahora, 0.035)
    if (!iniciada || callada() || contexto.state !== 'running') { siguiente = ahora; return }
    if (siguiente < ahora) siguiente = ahora + 0.025
    const tiempo = fiesta ? 0.34 : 0.46
    while (!escena.musicaFondo && siguiente < ahora + 0.15) {
      const nota = notas[paso % notas.length]
      tono(nota.frecuencia, siguiente, nota.tiempos * tiempo * 0.94, 0.32, 'sine', true)
      if (paso % 2 === 0) tono(110, siguiente, 0.18, 0.38, 'triangle')
      siguiente += nota.tiempos * tiempo
      paso++
    }
  }
  const efecto = (nombre) => {
    if (!iniciada || callada() || contexto.state !== 'running') return
    const ahora = contexto.currentTime
    if (nombre === 'tin') {
      tono(1318.5, ahora, 0.24, 0.65)
      tono(1568, ahora + 0.06, 0.2, 0.3)
    } else if (nombre === 'flauta') {
      MELODIA[0].forEach(({ frecuencia }, i) => tono(frecuencia, ahora + 0.015 + i * 0.4, 0.34, 0.6, 'sine', true, salidaFlauta))
    } else tono(155, ahora, 0.12, 0.7, 'triangle')
  }
  escena.input.on('pointerdown', iniciar)
  escena.input.keyboard?.on('keydown', iniciar)
  escena.events.once('shutdown', () => {
    cerrada = true
    escena.input.off('pointerdown', iniciar)
    escena.input.keyboard?.off('keydown', iniciar)
    for (const voz of voces) { try { voz.stop() } catch {} }
    salida.disconnect()
    salidaFlauta.disconnect()
    escena.hud.decir = decirOriginal
  })
  return { actualizar, iniciar, efecto, final: () => { fiesta = true; escena.musicaFondo?.fiesta() } }
}
