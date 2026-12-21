import * as Phaser from 'phaser'
import { CLAVE_PROTAGONISTA, crearProtagonista } from '#kit/reproductor/dibujos/protagonista.js'
import { claveAnimacionPersonaje } from '#kit/reproductor/dibujos/personajeAnimado.js'
import { crearHud } from '#kit/reproductor/interfaz/hud.js'
import { crearTutorial } from '#kit/reproductor/interfaz/tutorial.js'
import { ambiente, darVida, sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import { crearCanto } from '#kit/reproductor/efectos/canto.js'
import { leerSilencio, guardarSilencio } from '#kit/reproductor/efectos/silencio.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { avisarPartida } from '#kit/reproductor/logica/partida.js'
import { callarVoz, decir as decirVoz } from '#kit/reproductor/logica/voz.js'
import { puntoDelSalto } from '#kit/reproductor/logica/salto.js'
import { ESCENARIO, PANTALLA } from '../datos/escenario.js'
import { VOCES_DEL_CORO, VOZ_DEL_DIRECTOR } from '../datos/notas.js'
import { vocal } from '../datos/vocales.js'
import { crearCoro, crearDirector } from '../dibujos/coro.js'
import { LADO_BLOQUE, prepararLetras, texturaHieloDePractica, texturaLetra } from '../dibujos/letras.js'
import { caerBola, dibujarBola, moverDibujoBola, rebotarBola } from '../efectos/bolaNieve.js'
import { actualizarHalo } from '../efectos/brilloAyuda.js'
import { romperHielo } from '../efectos/romper.js'
import { crearSonidos } from '../efectos/sonidos.js'
import { destello, escarcha, hundir, hundirRapido } from '../efectos/escarcha.js'
import { frasesAyuda, frasePedido, FRASES, FRASES_TUTORIAL } from '../frases.js'
import { crearBrilloDeAyuda } from '../logica/brilloAyuda.js'
import { apuntar, avanzarBola, crearBola, puedeLanzar } from '../logica/lanzar.js'
import { crearNivel, marcador, registrarCorte, terminarSecreto } from '../logica/niveles.js'
import { crearRelojDeVoz } from '../logica/ritmo.js'
import { entradasDeTanda, PAUSA_TANDA } from '../logica/tandas.js'
import { avanzarLetra, crearLetra, relanzar } from '../logica/vuelo.js'
import { crearConcierto } from './concierto.js'
import { presentarSecreto, presentarVocal } from './lecciones.js'
import { crearLejos } from './lejos.js'
import { crearLobitoEnMar } from './lobito.js'
import { crearMarVivo } from './marVivo.js'
import { crearPedido } from './pedido.js'
import { crearPublico } from './publico.js'
import { crearRepasoEnEscena } from './repaso.js'
import { crearVentiscaEnMundo } from './ventisca.js'

const CENTRO_PERSONAJE = 51
const PAUSA_VOZ = 300
const CANTO_AL_SALIR = 260
const CANTO_AL_VOLVER = 460
const CANTO_DEL_DIRECTOR = 1000
const CANTO_DE_LA_BALLENA = 1660

export class EscenaVocalesHielo extends Phaser.Scene {
  constructor() {
    super('vocales_hielo')
  }

  init(datos) {
    this.datos = datos
    this.indiceNivel = datos.indiceNivel ?? 0
    this.estado = crearNivel(this.indiceNivel + 1)
    this.vida = vidaActiva()
    this.tiempoMundo = 0
    this.letras = new Map()
    this.idLetra = 0
    this.entradasTanda = []
    this.proximaSalida = null
    this.salidasSuspendidas = false
    this.proximaTanda = null
    this.reinicio = null
    this.repaso = null
    this.concierto = null
    this.pedidoEnAire = null
    this.pedidoPresentado = null
    this.tutorial = null
    this.leccion = null
    this.guiaBocas = null
    this.cantoresDescubriendo = []
    this.numAyuda = 0
    this.notasVisibles = 0
    this.notasVolviendo = 0
    this.brilloAyuda = crearBrilloDeAyuda()
    this.puntero = null
    this.lanzamientoPendiente = null
    this.bolas = new Set()
    this.ultimoLanzamiento = -Infinity
    this.saltoDesde = -Infinity
    this.vista = 'derecha'
  }

  create() {
    this.crearMundo()
    prepararLetras(this)
    this.crearInterfaz()
    this.ventisca = crearVentiscaEnMundo(this)
    this.escucharGestos()
    if (this.estado.fase === 'secreto') {
      this.guiaBocas = presentarSecreto(this, () => {
        this.leccion = null
        this.estado = terminarSecreto(this.estado)
        this.abrirTanda()
      })
      this.leccion = this.guiaBocas
    } else if (this.indiceNivel !== 0 || !this.prepararTutorial()) this.abrirTanda()
    this.publicarRevision()
    this.events.once('shutdown', this.cerrar, this)
    this.events.once('shutdown', () => this.events.off('destroy', this.cerrar, this))
    this.events.once('destroy', this.cerrar, this)
    this.avisar('listo', { familia: 'vocales_hielo' })
  }

  prepararTutorial() {
    const hielo = { id: 0, vocal: null, x: 560, y: 330, estado: 'volando' }
    const { inicio, recordatorio, cierre } = FRASES_TUTORIAL
    let explicada = false
    // El kit usa la consigna también para los recordatorios y trae su propia felicitación.
    const hudTutorial = {
      decir: (texto, opciones) => {
        if (texto !== inicio.texto) {
          this.decir(cierre)
          return
        }
        this.hud.decir(explicada ? recordatorio.texto : texto, opciones)
        explicada = true
      },
    }
    const tutorial = crearTutorial(this, hudTutorial, {
      partida: this.datos.partida,
      pasos: [{
        frase: inicio.texto,
        gesto: 'tocar',
        objetivo: () => hielo,
        hecho: () => !this.letras.has(hielo.id),
      }],
    })
    if (tutorial.terminado) return false
    this.tutorial = tutorial
    const dibujo = this.add.image(hielo.x, hielo.y, texturaHieloDePractica(this)).setDepth(15)
    this.letras.set(hielo.id, { letra: hielo, dibujo })
    return true
  }

  crearMundo() {
    const { ancho, alto } = PANTALLA
    const { tempano } = ESCENARIO
    this.cameras.main.setBackgroundColor('#2c7cae')
    this.add.image(0, 0, 'fondo-antartida').setOrigin(0).setDisplaySize(ancho, alto)
    this.lejos = crearLejos(this)
    this.coro = crearCoro(this)
    this.director = crearDirector(this)
    this.publico = crearPublico(this)
    this.marVivo = crearMarVivo(this)
    this.lobito = crearLobitoEnMar(this)

    // La transparencia deja un margen a los lados de la superficie pintada.
    const dibujo = this.add.image(tempano.x, tempano.y, 'tempano').setDepth(7)
    dibujo.setScale(tempano.ancho / (dibujo.width === 256 ? 200 : dibujo.width))
    this.tempano = dibujo
    this.vuelo = { x: tempano.x, y: tempano.pies - CENTRO_PERSONAJE, fase: 'parado' }
    this.apoyo = this.add.zone(tempano.x, tempano.pies, 1, 1).setDepth(9)
    this.personaje = crearProtagonista(this, { alto: 110 }).setPosition(0, CENTRO_PERSONAJE)
    this.actor = this.add.container(this.vuelo.x, this.vuelo.y, [this.personaje]).setDepth(20)
    this.personaje.animarMovimiento(this.vista, 0, 0, this.time.now)
    this.personaje.on('animationupdate', this.soltarEnSegundoCuadro, this)
    darVida(this, this.personaje, 'respirar')
    this.nieve = null
    if (this.vida) {
      sombraBajo(this, dibujo, { ancho: 183, alto: 24, alfa: 0.17 }).setOrigin(0.5, -0.4)
      this.sombra = sombraBajo(this, this.apoyo, { ancho: 72, alto: 16, alfa: 0.23 })
      // Flotar del kit recorre diez píxeles. El centro de ese recorrido es y = 640.
      dibujo.y += 5
      darVida(this, dibujo, 'flotar', { fuerza: 1 })
      this.nieve = ambiente(this, { area: { x: 0, y: 0, ancho, alto }, cantidad: 33, velocidad: 33,
        direccion: { x: 0.24, y: 1 }, escala: [0.28, 0.72], alfa: 0.66 })
    }
  }

  crearInterfaz() {
    const silenciado = leerSilencio()
    this.sonidos = crearSonidos(this, silenciado)
    this.canto = crearCanto(this)
    this.hud = crearHud(this, {
      silenciado,
      alAyuda: () => this.pedirAyuda(),
      alSilenciar: () => {
        const apagado = this.sonidos.cambiarSilencio()
        guardarSilencio(apagado)
        if (apagado) this.canto.callar()
        this.hud.sonido(apagado)
      },
    })
    let ultimaFrase
    this.ritmo = crearRelojDeVoz(() => this.time.now, (frase, turno) => {
      const reproducir = (texto, opciones) => decirVoz(texto, {
        ...opciones,
        alEmpezar() {
          ultimaFrase = frase
          opciones.alEmpezar()
          turno.alEmpezar()
        },
        alSinVoz() {
          ultimaFrase = frase
          opciones.alSinVoz()
        },
        alTerminar(fin) {
          opciones.alTerminar(fin)
          turno.alTerminar()
        },
      })
      this.hud.decir(frase.texto, { tipo: frase.tipo }, reproducir)
    })
    // El HUD repite la última frase directamente. Pasamos sus toques por el
    // reloj para que también puedan repetir un pedido con canto.
    const repetir = (pieza, evento) => {
      const control = this.children.list.find(({ texture }) => texture?.key === pieza)
      const anterior = control.listeners(evento)[0]
      control.off(evento, anterior)
      control.on(evento, (...args) => {
        if (this.tutorial || !ultimaFrase && !this.pedidoEnAire) {
          anterior.apply(control, args)
          return
        }
        args[3]?.stopPropagation()
        const repaso = this.repaso?.pedidoSonoro()
        if (this.pedidoEnAire?.tipo === 'sonido') this.decirPedido()
        else if (repaso) this.cantarPedido(repaso.pedido, repaso.pregunta)
        else this.decir(ultimaFrase)
      })
    }
    repetir('boton-escuchar', 'pointerdown')
    repetir('kusi-animado', 'pointerup')
    this.hud.indicador({ texto: 'Nivel ' + this.estado.nivel })
    this.marcador = this.hud.indicador({ icono: 'nota-hielo', texto: 'Notas del coro · ' + marcador(this.estado) })

    this.pedidoVisual = crearPedido(this)
  }

  avisar(tipo, datos = {}) {
    avisarPartida(this.datos.partida, tipo, tipo === 'fin' ? datos : { nivel: this.estado.nivel, ...datos })
  }

  decir(frase) {
    if (frase && (!this.leccion || frase.tipo !== 'comentario')) this.ritmo.decir(frase)
  }

  decirPedido() {
    const pedido = this.pedidoEnAire
    if (pedido) this.cantarPedido(pedido, frasePedido(pedido))
  }

  cantarPedido(pedido, ...frases) {
    if (pedido.tipo === 'sonido') {
      this.ritmo.encadenar(() => {
        this.director.pedir(CANTO_DEL_DIRECTOR)
        return this.canto.cantar(pedido.vocal, { ...VOZ_DEL_DIRECTOR, duracion: CANTO_DEL_DIRECTOR / 1000 })
          ? CANTO_DEL_DIRECTOR : 0
      }, ...frases)
    } else if (pedido.cosa === 'ballena') {
      this.ritmo.encadenar(() => {
        this.pedidoVisual.cantar(pedido)
        return this.vida && !leerSilencio() ? CANTO_DE_LA_BALLENA : 0
      }, ...frases)
    } else {
      for (const frase of frases) this.decir(frase)
    }
  }

  ponerPedido(pedido) {
    if (this.pedidoEnAire === pedido) return
    this.pedidoEnAire = pedido
    this.pedidoVisual.mostrar(pedido)
  }

  abrirTanda() {
    this.proximaTanda = null
    this.proximaSalida = null
    this.entradasTanda = entradasDeTanda(this.estado)
    this.ponerPedido(this.estado.pedido)
    const pedido = this.pedidoEnAire
    if (pedido?.tipo === 'descubrir') {
      const entrada = this.entradasTanda.shift()
      const cantor = this.coro[entrada.cantor]
      this.cantoresDescubriendo = [cantor]
      cantor.cuadro(vocal(entrada.vocal).tipo === 'fuerte' ? 1 : 2)
      const presentando = pedido !== this.pedidoPresentado
      this.lanzar(entrada, presentando)
      if (presentando) {
        this.cancelarGesto()
        this.cancelarLanzamiento()
        const demostracion = this.letras.get(this.idLetra)
        this.leccion = presentarVocal(this, entrada.vocal, () => demostracion.dibujo, () => {
          this.pedidoPresentado = pedido
          this.leccion = null
        })
      }
      return
    }
    if (pedido?.tipo !== 'sonido') this.director.pedir()
    this.decirPedido()
  }

  lanzarSiguiente(ahora) {
    const entrada = this.entradasTanda.shift()
    this.lanzar(entrada)
    const siguiente = this.entradasTanda[0]
    this.proximaSalida = siguiente ? ahora + siguiente.demora - entrada.demora : null
  }

  actualizarTanda(ahora) {
    if (this.leccion) return
    if (this.estado.fase === 'repaso') {
      this.repaso.actualizar(ahora, this.tiempoMundo * 1000)
      return
    }
    if (this.estado.fase === 'terminado' || this.estado.fase === 'concierto') return
    if (this.entradasTanda.length) {
      if (this.lobito?.tieneLetra()) this.salidasSuspendidas = true
      if (this.salidasSuspendidas && (this.letras.size || this.lobito?.tieneLetra())) return
      this.salidasSuspendidas = false
      // Cada letra sale con su vocal durante un turno libre de voz.
      const tiempoSalida = this.tiempoMundo * 1000
      const puedeSalir = this.ritmo.libre() && (this.proximaSalida === null || tiempoSalida >= this.proximaSalida)
      if (puedeSalir) this.lanzarSiguiente(tiempoSalida)
      return
    }
    if (this.letras.size || this.lobito?.tieneLetra()) return
    this.proximaTanda ??= ahora + PAUSA_TANDA
    if (ahora >= this.proximaTanda && this.ritmo.libre(PAUSA_VOZ)) this.abrirTanda()
  }

  lanzar(entrada, enPico) {
    const cantor = this.coro[entrada.cantor]
    const cuadro = vocal(entrada.vocal).tipo === 'fuerte' ? 1 : 2
    const descubriendo = this.estado.fase === 'descubrir'
    if (!descubriendo) cantor.cuadro(cuadro)
    if (this.canto.cantar(entrada.vocal, { ...VOCES_DEL_CORO[entrada.cantor], duracion: CANTO_AL_SALIR / 1000 })) {
      this.ritmo.reservarCanto(CANTO_AL_SALIR)
    }
    this.publico.cantar(this.tiempoMundo)
    const desde = cantor.pico(cuadro)
    const letra = crearLetra({ ...entrada, id: ++this.idLetra, desde })
    const dibujo = this.add.image(desde.x, desde.y, texturaLetra(letra.vocal))
      .setDepth(15).setScale(entrada.escala * (this.vida ? 0.3 : 1))
    const pico = enPico ? desde : null
    this.letras.set(letra.id, { letra, dibujo, edad: 0, escala: entrada.escala, halo: null, pico, cantor: entrada.cantor })
    escarcha(this, desde.x, desde.y, 5)
    if (!descubriendo) this.time.delayedCall(CANTO_AL_SALIR, () => {
      if (this.estado.fase !== 'terminado' && this.estado.fase !== 'concierto') cantor.cuadro(0)
    })
  }

  actualizarLetras(segundos, ahora) {
    for (const [id, entrada] of this.letras) {
      if (entrada.hundiendose) continue
      const { dibujo } = entrada
      entrada.edad += segundos
      const letra = this.avanzarEntrada(entrada, segundos)
      entrada.letra = letra
      const nace = this.vida ? Math.min(1, entrada.edad / 0.25) : 1
      dibujo.setPosition(letra.x, letra.y).setRotation(this.vida ? letra.giro * 0.32 : 0)
        .setScale(entrada.escala * (0.3 + 0.7 * nace))
      if (letra.estado === 'al_mar') {
        this.retirarLetra(id)
        hundir(this, dibujo)
      } else {
        const brilla = this.brilloAyuda.ilumina(this.pedidoEnAire, letra.vocal, ahora)
        actualizarHalo(this, entrada, brilla, ahora)
      }
    }
  }

  avanzarEntrada(entrada, segundos) {
    const { letra, pico, edad } = entrada
    if (!pico) return avanzarLetra(letra, segundos, this.ventisca.empuje())
    if (!this.leccion && this.ritmo.libre()) {
      entrada.pico = null
      return relanzar(letra, { x: letra.x, y: letra.y })
    }
    // El bloque tiene ancho y alto propios: el centro sube lo suficiente para dejar la cara libre.
    const sube = 105 * (this.vida ? Math.min(1, edad / 0.3) : 1)
    const mece = this.vida ? 5 * Math.sin(edad * 5) : 0
    return { ...letra, x: pico.x + mece, y: pico.y - sube }
  }

  retirarLetra(id) {
    this.letras.get(id)?.halo?.destroy()
    this.letras.delete(id)
  }

  vaciarTanda(hundirSobrantes = false) {
    this.entradasTanda = []
    this.proximaSalida = null
    this.salidasSuspendidas = false
    for (const [id, entrada] of this.letras) {
      if (hundirSobrantes) {
        entrada.hundiendose = true
        actualizarHalo(this, entrada, false)
        hundirRapido(this, entrada.dibujo, () => this.retirarLetra(id))
      } else {
        this.retirarLetra(id)
        entrada.dibujo.destroy()
      }
    }
    if (hundirSobrantes) this.lobito?.descartarCaptura()
  }

  pedirAyuda() {
    if (this.tutorial || this.leccion) return
    if (this.estado.fase === 'repaso') {
      this.decir(FRASES.inicioRepaso)
      return
    }
    const pedido = this.estado.pedido
    if (!pedido || this.numAyuda >= 2) return
    const numero = ++this.numAyuda
    this.avisar('ayuda', { ayuda: numero })
    const frases = frasesAyuda(pedido, numero)
    if (numero === 1) {
      if (pedido.tipo !== 'sonido') this.director.pedir()
      this.cantarPedido(pedido, ...frases)
    } else {
      for (const frase of frases) this.decir(frase)
      this.brilloAyuda.activar(pedido)
    }
  }

  escucharGestos() {
    this.input.on('pointerdown', this.iniciarGesto, this)
    this.input.on('pointerup', this.soltarGesto, this)
    this.input.on('pointerupoutside', this.soltarGesto, this)
  }

  iniciarGesto(puntero, encima = []) {
    if (this.puntero !== null || encima.length || this.leccion || this.concierto ||
        this.estado.fase === 'terminado' || !puntero.primaryDown) return
    this.puntero = puntero.id
  }

  soltarGesto(puntero) {
    if (puntero.id !== this.puntero) return
    this.cancelarGesto()
    // Solo el punto de salida cuenta, también al levantar el dedo tras arrastrar.
    this.prepararLanzamiento({ x: puntero.x, y: puntero.y })
  }

  cancelarGesto() {
    this.puntero = null
  }

  posicionApoyo() {
    const { tempano } = ESCENARIO
    const pies = tempano.pies + this.tempano.y - tempano.y
    this.apoyo.y = pies
    return { x: this.tempano.x, y: pies - CENTRO_PERSONAJE }
  }

  moverPersonaje(segundos, ahora) {
    const apoyo = this.posicionApoyo()
    const salto = (ahora - this.saltoDesde) / 240
    const { x, y } = salto < 1 ? puntoDelSalto(apoyo, apoyo, salto, 13) : apoyo
    this.vuelo = { x, y, fase: 'parado' }
    this.actor.setPosition(x, y)
    if (this.lanzamientoPendiente?.animacion) {
      // Avanza el estado de lanzamiento aunque el manifiesto lo declare en bucle.
      this.personaje.anims.update(ahora, segundos * 1000)
    } else {
      this.personaje.animarMovimiento(this.vista, 0, segundos, ahora)
      if (this.lanzamientoPendiente?.soltarEn <= ahora) this.soltarBola()
    }
  }

  letrasEnAire() {
    const letras = []
    // Los bloques comparten profundidad y Phaser los dibuja en orden de alta.
    for (const { letra, dibujo, hundiendose } of this.letras.values()) {
      if (hundiendose) continue
      letras.push({ ...letra, x: dibujo.x, y: dibujo.y, lado: LADO_BLOQUE * dibujo.scaleX, rotacion: dibujo.rotation })
    }
    return letras
  }

  prepararLanzamiento(toque) {
    if (this.tutorial?.terminado || this.concierto || this.estado.fase === 'terminado' ||
        !puedeLanzar(this.lanzamientoPendiente, this.tiempoMundo, this.ultimoLanzamiento)) return false
    const objetivo = apuntar(toque, this.letrasEnAire())
    this.vista = objetivo.x < this.actor.x ? 'izquierda' : 'derecha'
    this.ultimoLanzamiento = this.tiempoMundo

    const clave = (vista) => claveAnimacionPersonaje(CLAVE_PROTAGONISTA, vista, 'lanzar')
    const vistaAnimada = this.anims.exists(clave(this.vista)) ? this.vista : 'derecha'
    const animacion = clave(vistaAnimada)
    if (this.anims.get(animacion)?.frames.length >= 2) {
      this.lanzamientoPendiente = { objetivo, animacion }
      this.personaje.mostrarEstado('lanzar', vistaAnimada)
      if (vistaAnimada !== this.vista) this.personaje.setFlipX(true)
    } else {
      const ahora = this.time.now
      this.lanzamientoPendiente = { objetivo, soltarEn: ahora + 120 }
      this.personaje.mostrarEstado('feliz', this.vista) || this.personaje.mostrarEstado('feliz', 'frente')
      if (this.vista === 'izquierda') this.personaje.setFlipX(true)
      if (this.vida) this.saltoDesde = ahora
    }
    this.avisar('inicio')
    return true
  }

  soltarEnSegundoCuadro(animacion, cuadro) {
    if (cuadro.index === 2 && animacion.key === this.lanzamientoPendiente?.animacion) this.soltarBola()
  }

  soltarBola() {
    const { objetivo } = this.lanzamientoPendiente
    const direccion = this.vista === 'derecha' ? 1 : -1
    const desde = { x: this.actor.x + 34 * direccion, y: this.actor.y + 12 }
    const destino = this.letras.get(objetivo.idLetra)?.dibujo ?? objetivo
    this.lanzamientoPendiente = null
    const bola = crearBola(desde, { x: destino.x, y: destino.y, idLetra: objetivo.idLetra })
    const dibujo = dibujarBola(this, desde)
    const sombra = this.vida ? this.add.ellipse(desde.x, ESCENARIO.mar.caida, 23, 7, 0x194760, 0.18).setDepth(12) : null
    this.bolas.add({ bola, dibujo, sombra })
  }

  actualizarBolas(segundos) {
    const tramos = []
    if (segundos <= 0) return tramos
    const { ancho, alto } = PANTALLA
    for (const tiro of this.bolas) {
      const { dibujo, sombra } = tiro
      const bola = avanzarBola(tiro.bola, segundos, {
        letras: this.letrasEnAire(),
        empuje: this.ventisca.empuje(),
        ancho: Math.max(ancho, this.scale.width),
        alto: Math.max(alto, this.scale.height),
      })
      tiro.bola = bola
      tramos.push(bola)
      moverDibujoBola(this, dibujo, sombra, bola)
      if (bola.estado === 'volando') continue
      this.bolas.delete(tiro)
      sombra?.destroy()
      if (bola.estado === 'cae') {
        caerBola(this, dibujo)
      } else if (bola.estado === 'golpe' && !this.resolverGolpe(bola)) {
        destello(this, bola.x, bola.y)
        rebotarBola(this, dibujo, bola)
      } else dibujo.destroy()
    }
    return tramos
  }

  cancelarLanzamiento() {
    this.lanzamientoPendiente = null
    for (const { dibujo, sombra } of this.bolas) {
      dibujo.destroy()
      sombra?.destroy()
    }
    this.bolas.clear()
  }

  resolverGolpe(bola) {
    const id = bola.golpe
    const { letra, hundiendose } = this.letras.get(id)
    if (hundiendose || this.leccion) return false
    if (this.tutorial) {
      this.romperLetra(id, bola)
      return true
    }
    if (this.estado.fase === 'repaso') return this.repaso.cortar(id, bola)
    if (!this.pedidoEnAire) return false

    const resultado = registrarCorte(this.estado, letra.vocal)
    this.estado = resultado.estado
    if (resultado.aviso) {
      const { tipo, ...datos } = resultado.aviso
      this.avisar(tipo, datos)
    }

    if (!resultado.correcto) {
      this.decir(resultado.frase)
      return false
    }

    const notas = resultado.notaGanada ? this.estado.notas : null
    this.romperLetra(id, bola, notas)
    this.vaciarTanda(true)
    if (resultado.nivelTerminado) {
      this.terminarNivel()
    } else {
      this.decir(resultado.frase)
      this.ponerPedido(null)
    }
    return true
  }

  romperLetra(id, golpe, notas = null) {
    const { letra, dibujo, cantor: indice } = this.letras.get(id)
    this.retirarLetra(id)
    const cantor = this.coro[indice]
    const cuadro = cantor && (vocal(letra.vocal).tipo === 'fuerte' ? 1 : 2)
    if (cantor) this.notasVolviendo++
    const regreso = cantor && {
      destino: cantor.pico(cuadro),
      alCoro: (continuar) => this.ritmo.encadenar(() => {
        this.notasVolviendo--
        cantor.cuadro(cuadro)
        continuar()
        this.time.delayedCall(CANTO_AL_VOLVER, () => {
          cantor.cuadro(0)
          cantor.celebrar(this.tiempoMundo)
        })
        this.canto.cantar(letra.vocal, { ...VOCES_DEL_CORO[indice], duracion: CANTO_AL_VOLVER / 1000 })
        return CANTO_AL_VOLVER
      }),
      alMarcador: notas === null ? null : () => this.actualizarMarcador(notas),
    }
    romperHielo(this, dibujo, letra.vocal, golpe, regreso)
    this.sonidos.crac()
    this.personaje.mostrarEstado('feliz', this.vista) || this.personaje.mostrarEstado('feliz', 'frente')
    if (letra.vocal === null) return
    this.publico.acertar(this.tiempoMundo)
    for (const cantor of this.coro) cantor.celebrar(this.tiempoMundo)
  }

  actualizarMarcador(notas) {
    this.notasVisibles = Math.max(this.notasVisibles, notas)
    this.marcador.poner('Notas del coro · ' + this.notasVisibles + ' / ' + this.estado.meta)
    this.marcador.resaltar()
  }

  terminarNivel() {
    this.ponerPedido(null)
    this.cancelarGesto()
    this.cancelarLanzamiento()
    if (this.estado.nivel === 3) {
      this.guiaBocas?.ocultarGuia()
      this.guiaBocas = null
      this.decir(FRASES.finNivel)
      this.lobito?.retirar()
      this.lobito = null
      this.ventisca.detener()
      this.estado = { ...this.estado, fase: 'repaso' }
      this.repaso = crearRepasoEnEscena(this)
      return
    }
    for (const cantor of this.coro) {
      cantor.cuadro(0)
      cantor.celebrar(this.tiempoMundo)
    }
    this.publico.cantar(this.tiempoMundo)
    this.director.celebrar()
    this.decir(FRASES.finNivel)
    this.avisar('reto_completado')
    const siguiente = this.indiceNivel + 1
    if (siguiente < this.datos.paquete.retos.length) {
      this.reinicio = { siguiente, desde: this.time.now + 2000 }
    }
  }

  iniciarConcierto() {
    this.cancelarGesto()
    this.cancelarLanzamiento()
    this.estado = { ...this.estado, fase: 'concierto' }
    this.concierto = crearConcierto(this, () => {
      this.estado = { ...this.estado, fase: 'terminado' }
      this.avisar('reto_completado')
      this.avisar('fin', { niveles: this.datos.paquete.retos.length })
    })
  }

  ganarNivel() {
    if (this.tutorial || this.leccion ||
        (this.estado.fase !== 'descubrir' && this.estado.fase !== 'practicar')) return false
    this.avisar('inicio')
    this.estado = { ...this.estado, notas: this.estado.meta, fase: 'terminado', pedido: null }
    this.cantoresDescubriendo = []
    this.vaciarTanda()
    for (const cantor of this.coro) cantor.cuadro(0)
    this.actualizarMarcador(this.estado.notas)
    this.terminarNivel()
    this.publicarRevision()
    return true
  }

  lanzarVocal(vocalPedida) {
    if (this.puntero !== null || this.tutorial || this.leccion) return false
    const idVocal = vocal(vocalPedida)?.id
    const letra = this.letrasEnAire().find((letra) => letra.vocal === idVocal)
    return Boolean(letra && this.prepararLanzamiento(letra))
  }

  publicarRevision() {
    const lanzar = (vocal) => this.lanzarVocal(vocal)
    const bola = Array.from(this.bolas).at(-1)?.bola
    window.__vocales_hielo = {
      nivel: this.estado.nivel, fase: this.tutorial ? 'tutorial' : this.estado.fase,
      pedido: this.pedidoEnAire, notas: this.estado.notas,
      repaso: this.estado.fase === 'repaso' ? this.repaso.estado() : null,
      concierto: this.concierto?.estado() ?? null,
      letras: this.letrasEnAire().map(({ id, vocal, x, y }) => ({ id, vocal, x, y })),
      vuelo: { ...this.vuelo },
      bola: bola ? { ...bola } : null,
      mundo: { ballena: this.lejos.estado(), ...this.publico.estado() },
      lobito: this.lobito?.estado() ?? null,
      lobitoSalta: () => this.lobito?.saltar() ?? false,
      ventisca: this.ventisca.estado(),
      ventiscaYa: () => {
        if (!this.ventisca.avisar()) return false
        this.publicarRevision()
        return true
      },
      lanzar,
      cortar: lanzar,
      ganarNivel: () => this.ganarNivel(),
    }
  }

  update(_tiempo, delta) {
    const segundos = Math.min(delta / 1000, 0.05)
    const ahora = this.time.now
    this.tiempoMundo += segundos
    this.ritmo.actualizar()
    if (!this.leccion && this.cantoresDescubriendo.length && this.ritmo.libre()) {
      for (const cantor of this.cantoresDescubriendo) cantor.cuadro(0)
      this.cantoresDescubriendo = []
    }
    if (!this.tutorial) {
      if (this.estado.fase !== 'secreto') this.ventisca.actualizar(segundos)
      this.actualizarLetras(segundos, ahora)
    }
    this.leccion?.actualizar(ahora)
    if (!this.concierto?.vuela()) this.moverPersonaje(segundos, ahora)
    const tramosBolas = this.actualizarBolas(segundos)
    this.lobito?.actualizar(segundos, tramosBolas)
    if (this.tutorial) {
      this.tutorial.actualizar(segundos)
      if (this.tutorial.terminado && this.ritmo.libre()) {
        this.tutorial = null
        this.abrirTanda()
      }
    } else this.actualizarTanda(ahora)
    this.concierto?.actualizar(ahora, segundos)
    for (const cantor of this.coro) cantor.actualizar(this.tiempoMundo)
    const intensidad = this.ventisca.intensidad()
    this.lejos.actualizar(this.tiempoMundo, intensidad)
    this.publico.actualizar(this.tiempoMundo, intensidad, this.ventisca.sopla(), segundos)
    this.marVivo?.actualizar(this.tiempoMundo, intensidad)
    if (this.reinicio && ahora >= this.reinicio.desde && this.ritmo.libre()) {
      const { siguiente } = this.reinicio
      this.reinicio = null
      this.scene.restart({ ...this.datos, indiceNivel: siguiente })
    }
    this.publicarRevision()
  }

  cerrar() {
    this.input.off('pointerdown', this.iniciarGesto, this)
    this.input.off('pointerup', this.soltarGesto, this)
    this.input.off('pointerupoutside', this.soltarGesto, this)
    this.personaje.off('animationupdate', this.soltarEnSegundoCuadro, this)
    this.sonidos.destruir()
    callarVoz()
    delete window.__vocales_hielo
  }
}
