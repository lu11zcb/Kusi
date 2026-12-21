import { actualizarHablaInti } from './globoInti.js'
import { actualizarBordesDorados, crearBordeDorado } from './bordeDorado.js'
import { senalarPrenda, actualizarSenales } from './senalesPrendas.js'
import { volarPrendaEnRafaga } from './prendaAlViento.js'
import { actualizarJuegoLana } from './juegoLana.js'
import { colocarEnSuelo, repartirObjetosDeSuelo, sombraDeContacto, ordenarEnSuelo } from './suelo.js'
import { medidasVisibles, MARGENES } from '../datos/margenes.js'
import * as Phaser from 'phaser'
import { crearCriatura } from '#kit/reproductor/dibujos/criaturaAnimada.js'
import { crearViento, avanzarViento, suavizarIntensidad, empujeDelViento } from '../logica/viento.js'
import { cambiarCarga, actualizarEspera, prepararSuelta } from '../logica/carga.js'
import { crearLana, avanzarLana, avanzarCarrera, esconderPrenda, prendaEnEscondite, quitarPrenda, RADIO_RECOGIDA } from '../logica/lana.js'
import { DURACION_SALTO, posturaDelSalto } from '../logica/salto.js'
import { crearProtagonista } from '#kit/reproductor/dibujos/protagonista.js'
import { crearControles } from '#kit/reproductor/interfaz/controles.js'
import { crearHud } from '#kit/reproductor/interfaz/hud.js'
import { moverConColisiones } from '#kit/reproductor/logica/exploracion.js'
import { vistaDelMovimiento } from '#kit/reproductor/logica/controles.js'
import { ambiente, sombraBajo, ordenarPorY } from '#kit/reproductor/efectos/mundoVivo.js'
import { SonidosLaberinto, pedirSonidosLaberinto } from '#kit/reproductor/efectos/SonidosLaberinto.js'
import { leerSilencio, guardarSilencio } from '#kit/reproductor/efectos/silencio.js'
import { avisar } from '#kit/reproductor/logica/avisos.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { MUNDO, INTI, INICIO, BAUL, ESCONDITES, ADORNOS, COSAS_PLAZA } from '../datos/plaza.js'
import { ORDEN_ROPA, parteDePrenda, partesDelNivel } from '../datos/partes.js'
import { crearNivel, encontrarPrenda, retoActual, marcador, estrellas, FRASES } from '../logica/fases.js'
import { estadoInti } from '../logica/estadoInti.js'
import { callarVoz } from '#kit/reproductor/logica/voz.js'
import { abrirRepaso, cerrarRepaso, tocarZonaRepaso } from './repasoFiesta.js'
import { prepararCuadrosInti } from './gestosInti.js'
import { actualizarFrioProbador, actualizarAccesoProbador, cerrarProbador, tocarZona, dibujarRopa } from './probador.js'
import { crearFiguraInti, cambiarDibujoInti, actualizarVidaInti, actualizarCaraInti, mostrarFrioInti, vidaDeLana } from './vidaInti.js'
import { crearMusicaFiesta } from './musicaFiesta.js'
import { crearPlazaViva, actualizarPlazaViva } from './plazaViva.js'
import { crearTutorialTraje, PRENDA_TUTORIAL } from './tutorialTraje.js'
import { celebrarNivel, anunciarNivel, comenzarFiesta, cerrarFiesta, actualizarFiesta, actualizarSaltoDeNivel } from './fiestaFinal.js'
import { crearMusica } from '#kit/reproductor/efectos/musica.js'

const LIMITES = { izquierda: 0, derecha: MUNDO.ancho, arriba: 0, abajo: MUNDO.alto }
const VELOCIDAD = 360
const distancia = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

export class EscenaTrajeInti extends Phaser.Scene {
  constructor() { super('traje_inti') }
  init(datos = {}) {
    this.paquete = datos.paquete || { retos: [] }
    this.partida = datos.partida || { id: 'traje-' + Date.now(), orden: 0, avisados: new Set(), cerrada: false }
    this.nivelInicial = Math.min(3, Math.max(1, (datos.indiceNivel || 0) + 1))
  }
  preload() {
    pedirSonidosLaberinto(this)

  }
  create() {
    prepararCuadrosInti(this)
    this.cameras.main.setBounds(0, 0, MUNDO.ancho, MUNDO.alto)
    this.add.image(960, 540, 'fondo-plaza').setDisplaySize(MUNDO.ancho, MUNDO.alto).setDepth(-10)
    this.refugios = []
    this.objetosViento = []
    this.obstaculos = []
    this.escondites = []
    this.sueltos = []
    this.puestasGraficas = []
    this.pistas = []
    this.brillos = []
    this.cargada = null
    this.probador = null
    this.repasoFiesta = null
    this.bloqueoProbador = false
    this.indiceAyuda = 0
    this.enTransicion = false
    this.saltoNivel = null
    this.silenciado = leerSilencio()
    this.sonidos = new SonidosLaberinto(this, { silenciado: this.silenciado })
    for (const dato of [...ESCONDITES, ...ADORNOS, BAUL]) {
      const imagen = colocarEnSuelo(this, dato)
      if (dato.prenda) this.escondites.push({ ...dato, imagen, descubierto: false })
    }
    repartirObjetosDeSuelo(this)
    this.decorado = []
    this.ambiente = ambiente(this, { area: { x: 0, y: 0, ancho: MUNDO.ancho, alto: MUNDO.alto }, color: 0xffefaa, cantidad: 6, velocidad: 18 })
    // La base de la imagen coincide con el final visible de los pies.
    this.altoImagenInti = medidasVisibles('figura-inti', INTI.alto).altoImagen
    this.izquierdaInti = INTI.x - this.altoImagenInti / 2
    this.arribaInti = INTI.y - this.altoImagenInti * (1 - MARGENES['figura-inti'].abajo)
    this.baseInti = 1 - MARGENES['figura-inti'].abajo
    this.figuraInti = crearFiguraInti(this)
    ordenarPorY(this.figuraInti)
    sombraDeContacto(this, this.figuraInti, medidasVisibles('figura-inti', INTI.alto).anchoVisible)
    this.obstaculos.push({ x: INTI.x - 35, y: INTI.y - 18, ancho: 70, alto: 26 })
    this.protagonista = crearProtagonista(this, { alto: 110 })
    this.posicion = { ...INICIO }
    this.protagonista.setPosition(this.posicion.x, this.posicion.y)
    ordenarPorY(this.protagonista)
    sombraBajo(this, this.protagonista, { ancho: 75, alto: 20 })
    this.rutaLana = [{ x: 400, y: 620 }, { x: 550, y: 470 }, { x: 800, y: 350 }, { x: 1150, y: 350 }, { x: 1450, y: 570 }, { x: 1450, y: 700 }]
    // La criatura del kit ya usa como origen los pies visibles de cada cuadro.
    this.lana = crearCriatura(this, 'criatura-lana', { alto: 120 })
    this.lana.setPosition(400, 620)
    sombraBajo(this, this.lana, { ancho: 80, alto: 18 })
    this.bocaLana = this.add.image(0, 0, 'manga').setDisplaySize(40, 40).setVisible(false)
    this.signoLana = this.add.text(0, 0, '!', { fontSize: '54px', color: '#ffffff', stroke: '#57351e', strokeThickness: 5 }).setOrigin(0.5).setVisible(false)
    this.cameras.main.startFollow(this.protagonista, true, 0.12, 0.12)
    this.controles = crearControles(this)
    this.hud = crearHud(this, { alEscuchar: () => this.hud.decir(this.ultimaFrase), alAyuda: () => this.ayuda(), silenciado: this.silenciado, alSilenciar: () => { this.silenciado = this.sonidos.cambiarSilencio(); if (this.silenciado && this.volumenViento) this.volumenViento.gain.value = 0; guardarSilencio(this.silenciado); this.hud.sonido(this.silenciado); this.musica?.actualizar() } })
    this.indicadorNivel = this.hud.indicador({ texto: '' })
    this.indicadorPrendas = this.hud.indicador({ icono: 'poncho', texto: '0/2' })
    this.botonSoltar = this.hud.botonSoltar({ alTocar: () => this.soltarCarga() })
    this.musica = crearMusicaFiesta(this)
    // La música del kit: «alegre» de fondo (es una plaza de fiesta) y la fiesta al celebrar; la melodía hecha con código queda solo para los efectos.
    this.musicaFondo = crearMusica(this, { animo: 'alegre', fiesta: 'fiesta' })
    this.emitir('listo', { familia: 'traje_inti', nivel: this.nivelInicial })
    this.comenzarNivel(this.nivelInicial, [])
    crearPlazaViva(this)
    const escena = this
    globalThis.window.__traje_inti = {
      saltarA: (nivel) => this.saltarA(nivel), probador: false,
      tocarZona: (id) => this.repasoFiesta ? tocarZonaRepaso(this, id) : tocarZona(this, id),
      irAlRepaso: () => this.irAlRepaso(),
      get repaso() { return escena.repasoFiesta?.actual ?? null },
      cerrarProbador: () => cerrarProbador(this), darAInti: (id) => this.darAInti(id), sentirFrio: () => this.sentirFrio(),
    }
    this.events.once('shutdown', () => { cerrarFiesta(this); cerrarProbador(this); cerrarRepaso(this); this.sonidos.destruir(); delete globalThis.window.__traje_inti })
  }
  emitir(tipo, datos = {}) {
    const p = this.partida
    if (p.cerrada) return
    const unico = ['listo', 'inicio', 'fin'].includes(tipo) ? tipo : tipo === 'reto_completado' ? tipo + ':' + datos.nivel : null
    if (unico && p.avisados.has(unico)) return
    if (unico) p.avisados.add(unico)
    p.orden += 1
    avisar(tipo, { ...datos, partida: p.id, orden: p.orden })
    if (tipo === 'fin') p.cerrada = true
  }
  decir(frase, opciones, reproducir) {
    if (!frase) return
    if (opciones?.tipo !== 'comentario') this.ultimaFrase = frase
    this.hud.decir(frase, opciones, reproducir)
  }
  get enTutorial() { return this.tutorial?.terminado === false }
  ayuda() {
    if (this.repasoFiesta) {
      const actual = this.repasoFiesta.actual
      if (actual) {
        this.decir(actual.pregunta, { tipo: 'pregunta', fijo: true })
        this.emitir('ayuda', { nivel: 3, reto: 'Repaso · ' + actual.pregunta, numero: Math.min(2, ++this.indiceAyuda) })
      }
      return
    }
    const reto = this.paquete.retos?.[this.estado.nivel - 1]
    const numero = Math.min(2, ++this.indiceAyuda)
    this.decir(reto?.ayudas?.[numero - 1] || 'Busca la prenda y llévala a Inti.')
    this.emitir('ayuda', { nivel: this.estado.nivel, reto: retoActual(this.estado), numero })
  }
  comenzarNivel(nivel, anteriores) {
    if (this.enTutorial) this.tutorial.destruir()
    this.estado = crearNivel(nivel, anteriores)
    this.viento = crearViento(nivel)
    this.avisoVientoDicho = false
    this.estadoLana = crearLana(nivel, this.estadoLana || this.rutaLana[0], this.rutaLana)
    this.prendaLana = null
    this.bocaLana.setVisible(false)
    this.signoLana.setVisible(false)
    this.destinoLana = null
    this.prendaEnCarrera = null
    this.saltoLanaDesde = null
    this.juegoLana = null
    this.indiceAyuda = 0
    this.enTransicion = false
    this.indicadorNivel.poner('Nivel ' + nivel)
    this.actualizarPuestas()
    this.actualizarPistas()
    for (const cosa of COSAS_PLAZA) {
      if (cosa.nivel <= nivel && this.cargada?.id !== cosa.id && !this.sueltos.some((suelto) => suelto.id === cosa.id)) {
        this.crearSuelto(cosa.id, cosa.x, cosa.y, cosa)
      }
    }
    this.distanciaTutorial = 0
    this.tutorial = nivel === 1 ? crearTutorialTraje(this) : null
    if (!this.enTutorial) this.decir(this.paquete.retos?.[nivel - 1]?.consigna || FRASES.inicio[nivel - 1])
  }
  saltarA(nivel) {
    cerrarRepaso(this)
    this.pausaCelebracion = false
    cerrarFiesta(this)
    cerrarProbador(this)
    this.bloqueoProbador = false
    nivel = Math.min(3, Math.max(1, Math.floor(Number(nivel) || 1)))
    this.time.removeAllEvents()
    for (const s of this.sueltos) s.objeto.destroy()
    this.sueltos = []
    if (this.cargada) this.cargada.objeto.destroy()
    this.cargada = null
    for (const e of this.escondites) {
      e.descubierto = e.nivel < nivel
      e.prendaRobada = null
    }
    const anteriores = [1, 2, 3].filter((n) => n < nivel).flatMap((n) => partesDelNivel(n).map((p) => p.prenda))
    this.comenzarNivel(nivel, anteriores)
  }
  darAInti(id) {
    const origen = COSAS_PLAZA.find((cosa) => cosa.id === id)
    if ((!origen && !parteDePrenda(id)) || this.enTransicion || this.probador?.ocupado) return
    cerrarProbador(this)
    this.posicion = { x: INTI.x, y: INTI.y + 90 }
    this.protagonista.setPosition(this.posicion.x, this.posicion.y)
    ordenarPorY(this.protagonista)
    this.vista = 'espaldas'
    if (this.cargada?.id !== id) {
      // Recoge la pieza existente si ya salió a la plaza.
      let suelto = this.sueltos.find((pieza) => pieza.id === id)
      if (!suelto) {
        const escondite = this.escondites.find((e) => prendaEnEscondite(e, e.nivel) === id)
        if (escondite) this.descubrir(escondite)
        suelto = this.sueltos.find((pieza) => pieza.id === id) ?? this.crearSuelto(id, this.posicion.x, this.posicion.y, origen)
      }
      suelto.esperaAlejarse = false
      suelto.recogerDesde = 0
      this.cargar(suelto)
    }
    this.estado = encontrarPrenda(this.estado, id).estado
    this.cargada.objeto.setPosition(this.posicion.x, this.posicion.y - 160).setDepth(this.protagonista.depth + 1)
    this.emitir('inicio', { nivel: this.estado.nivel })
    this.bloqueoProbador = false
    actualizarAccesoProbador(this)
    this.actualizarBotonSoltar()
    Object.assign(globalThis.window.__traje_inti, { cargada: id, posicion: { ...this.posicion } })
  }
  sentirFrio() {
    if (this.enTransicion || this.probador?.ocupado) return
    mostrarFrioInti(this)
  }
  actualizarPistas() {
    for (const { objeto, senal } of this.pistas) {
      objeto.destroy()
      senal.destroy()
    }
    this.pistas = []
    for (const e of this.escondites) {
      const prenda = prendaEnEscondite(e, this.estado.nivel)
      if (!prenda) continue
      const pista = this.add.image(0, 0, prenda).setDisplaySize(70, 70)
      const borde = crearBordeDorado(this, [pista], true)
      const objeto = this.add.container(e.x + 62, e.y - 42, [borde, pista]).setDepth(e.imagen.depth - 0.01)
      this.pistas.push({ prenda, objeto, borde, senal: senalarPrenda(this, e.x, e.y, e.alto + 35) })
    }
  }
  crearSuelto(id, x, y, origen = null) {
    const par = parteDePrenda(id)?.par
    const figuras = par ? [this.add.image(-18, 0, id).setDisplaySize(65, 65).setAngle(-12), this.add.image(18, 0, id).setDisplaySize(65, 65).setAngle(12).setFlipX(true)] : [this.add.image(0, 0, id).setDisplaySize(origen ? 80 : 90, origen ? 80 : 90)]
    const borde = crearBordeDorado(this, figuras)
    const objeto = this.add.container(x, y, figuras)
    // Al soltar solo importa el tamaño de la prenda, que el halo y los destellos no agrandan.
    const medidas = objeto.getBounds()
    objeto.addAt(borde, 0)
    ordenarEnSuelo(objeto)
    sombraBajo(this, objeto, { ancho: 60, alto: 16 })
    const suelto = { id, x, y, objeto, origen, borde, medidas }
    if (parteDePrenda(id)) {
      suelto.senal = senalarPrenda(this, x, y, 100, true)
      objeto.once('destroy', () => suelto.senal.destroy(true))
    }
    this.sueltos.push(suelto)
    return suelto
  }
  descubrir(e) {
    this.musica.efecto('puf')
    const prenda = e.prendaRobada || e.prenda
    if (!e.prendaRobada) e.descubierto = true
    e.prendaRobada = null
    this.actualizarPistas()
    const resultado = encontrarPrenda(this.estado, prenda)
    this.estado = resultado.estado
    if (!this.enTutorial || prenda !== PRENDA_TUTORIAL) this.decir(resultado.frase)
    if (vidaActiva()) {
      this.tweens.add({ targets: e.imagen, angle: e.id === 'puesto-toldo' ? 0 : 3, scaleY: e.id === 'puesto-toldo' ? e.imagen.scaleY * 1.08 : e.imagen.scaleY, duration: 110, yoyo: true, repeat: 3 })
      for (let i = 0; e.id !== 'pileta' && i < 6; i++) {
        const hoja = this.add.circle(e.x, e.y - e.alto * 0.6, 5, 0x83a84d).setDepth(e.imagen.depth + 1)
        this.tweens.add({ targets: hoja, x: e.x + (i - 3) * 24, y: e.y + 20, alpha: 0, duration: 650, onComplete: () => hoja.destroy() })
      }
    }
    const x = Math.max(80, Math.min(1840, e.x + (e.x > 1500 ? -110 : 110)))
    const y = Math.min(1030, e.y + 65)
    const s = this.crearSuelto(prenda, x, y)
    s.objeto.setPosition(e.x, e.y - 60)
    s.borde.setVisible(false)
    this.tweens.add({ targets: s.objeto, x, y, duration: 600, ease: 'Sine.Out', onComplete: () => s.borde.setVisible(true) })
  }
  cargar(s) {
    const cambio = cambiarCarga(this.cargada, s, this.time.now)
    if (!cambio) return
    if (cambio.deja && !this.dejarCarga(cambio.deja, cambio.recogerDesde)) return
    this.sueltos = this.sueltos.filter((p) => p !== s)
    this.tweens.killTweensOf(s.objeto)
    s.senal?.setVisible(false)
    s.borde.setVisible(false)
    this.cargada = s
    if (s === this.prendaEnCarrera) {
      this.prendaEnCarrera = null
      this.juegoLana = null
      this.proximoJuegoLana = this.time.now + 6000
      if (vidaActiva()) this.saltoLanaDesde = this.time.now
    }
    this.mostrarZonas()
  }
  dejarCarga(carga, recogerDesde) {
    const { width, height } = carga.medidas
    const destino = prepararSuelta(this.posicion, recogerDesde, {
      limites: LIMITES, obstaculos: this.obstaculos, semiancho: width / 2, semialto: height / 2,
    })
    if (!destino) return false
    this.tweens.killTweensOf(carga.objeto)
    carga.objeto.destroy()
    const dejado = this.crearSuelto(carga.id, destino.x, destino.y, carga.origen)
    Object.assign(dejado, destino)
    // El salto termina en el suelo; la sombra del kit acompaña el objeto.
    if (vidaActiva()) this.tweens.add({ targets: dejado.objeto, y: destino.y - 24, duration: 180, yoyo: true, ease: 'Sine.Out' })
    return true
  }
  actualizarBotonSoltar() {
    const id = this.cargada?.id
    if (id && !this.probador && !this.enTransicion) this.botonSoltar.mostrar(id)
    else this.botonSoltar.ocultar()
  }
  soltarCarga() {
    if (!this.cargada || this.probador || this.enTransicion) return
    if (!this.dejarCarga(this.cargada, this.time.now)) return
    this.cargada = null
    this.mostrarZonas()
    this.botonSoltar.ocultar()
  }
  mostrarZonas() {
    // Las zonas pertenecen exclusivamente al acercamiento del probador.
    for (const brillo of this.brillos) brillo.destroy()
    this.brillos = []
  }
  actualizarPuestas() {
    const { textura, capas } = estadoInti(this.estado.puestas)
    cambiarDibujoInti(this.dibujoInti, textura)
    this.puestasGraficas = dibujarRopa(this, this.figuraInti, this.altoImagenInti, this.baseInti, capas, this.puestasGraficas)
    actualizarCaraInti(this)
    this.indicadorPrendas.poner(marcador(this.estado))
  }
  terminarNivel() {
    this.enTransicion = true
    this.indicadorPrendas.poner(marcador(this.estado))
    const nivel = this.estado.nivel
    const cantidad = estrellas(this.estado.quitadas)
    this.emitir('reto_completado', { nivel, estrellas: cantidad })
    // Deja que se vea el último movimiento de la ropa antes de mostrar las estrellas.
    this.time.delayedCall(900, () => {
      cerrarProbador(this)
      celebrarNivel(this, cantidad, () => {
        // El cierre tiene su propio turno, después del aviso de fin de nivel.
        if (nivel === 3) this.finalizar()
        else anunciarNivel(this, nivel + 1, () => this.comenzarNivel(nivel + 1, this.estado.puestas))
      })
      this.decir(FRASES.finalNivel)
    })
  }
  finalizar() { abrirRepaso(this, () => comenzarFiesta(this)) }
  irAlRepaso() {
    if (this.repasoFiesta) return
    this.saltarA(3)
    callarVoz()
    this.estado = { ...this.estado, fase: 'terminado', porEncontrar: [], puestas: [...ORDEN_ROPA] }
    this.actualizarPuestas()
    this.actualizarPistas()
    this.finalizar()
  }
  soplar() {
    if (this.silenciado) return
    const contexto = this.sound.context
    if (!contexto || !contexto.createBufferSource) return
    const buffer = contexto.createBuffer(1, Math.floor(contexto.sampleRate * 3.5), contexto.sampleRate)
    const muestras = buffer.getChannelData(0)
    for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1
    const fuente = contexto.createBufferSource(), filtro = contexto.createBiquadFilter(), volumen = contexto.createGain()
    fuente.buffer = buffer
    filtro.type = 'lowpass'; filtro.frequency.value = 650
    volumen.gain.setValueAtTime(0.001, contexto.currentTime)
    volumen.gain.linearRampToValueAtTime(0.045, contexto.currentTime + 1.5)
    volumen.gain.linearRampToValueAtTime(0.001, contexto.currentTime + 3.5)
    fuente.connect(filtro); filtro.connect(volumen); volumen.connect(contexto.destination)
    fuente.start(); fuente.stop(contexto.currentTime + 3.5)
    this.volumenViento = volumen
  }
  animarViento(segundos) {
    if (!vidaActiva()) return
    const intensidad = this.viento.intensidad
    for (const o of this.objetosViento) {
      o.fase += segundos * (o.id.startsWith('puesto-') ? 23 : 1.5 + 2 * intensidad)
      if (o.id.startsWith('puesto-')) o.imagen.scaleY = o.escala * (1 + 0.05 * intensidad + Math.sin(o.fase) * 0.008 * Math.max(0, intensidad - 0.65) / 0.35)
      // El arbusto no tiene tronco: sus hojas tiemblan un poco, sin girar desde la base.
      else if (o.id === 'arbusto-plaza') o.imagen.setScale(o.escalaX * (1 + Math.sin(o.fase) * 0.02 * (0.5 + intensidad)), o.escala * (1 + Math.sin(o.fase + 1.3) * 0.02 * (0.5 + intensidad)))
      // La copa gira desde su borde de abajo y respira un poco en ancho; el tronco no se mueve.
      else {
        o.imagen.angle = this.viento.direccion * 1.5 * intensidad + Math.sin(o.fase) * (0.8 + 2.5 * intensidad)
        o.imagen.scaleX = o.escalaX * (1 + Math.sin(o.fase * 0.7) * 0.015)
      }
    }
    if (this.aSalvo && this.time.now > (this.proximoBrillo || 0)) {
      this.proximoBrillo = this.time.now + 700
      const b = this.add.circle(this.posicion.x, this.posicion.y - 65, 20, 0xffefaa, 0.5).setDepth(10000)
      this.tweens.add({ targets: b, alpha: 0, scale: 2, duration: 600, onComplete: () => b.destroy() })
    }
  }
  correrPorPrenda(segundos, antes) {
    const prenda = this.prendaEnCarrera
    if (this.estadoLana.estado !== 'carrera') {
      this.juegoLana = null
      this.lana.setAngle(0)
      this.sonidos.reproducir('alerta')
    }
    // Lana corre en línea recta, igual que cuando lleva una prenda al escondite.
    const resultado = avanzarCarrera(this.estadoLana, prenda, antes, this.posicion, segundos, { limites: LIMITES, radio: 20, velocidadProtagonista: VELOCIDAD })
    this.estadoLana = resultado.lana
    if (resultado.ganador === 'protagonista') {
      this.cargar(prenda)
      return true
    }
    if (resultado.ganador === 'lana') {
      const libres = this.escondites.filter((e) => !e.prendaRobada && e.prenda !== prenda.id)
      const { escondite, pista } = esconderPrenda(libres, prenda)
      this.destinoLana = escondite
      this.pistaLana = pista
      this.prendaLana = prenda.id
      this.prendaEnCarrera = null
      this.sueltos = this.sueltos.filter((s) => s !== prenda)
      prenda.objeto.destroy()
    }
    return false
  }
  moverLana(segundos, antes) {
    const anterior = { ...this.estadoLana }
    const msSalto = this.saltoLanaDesde === null ? DURACION_SALTO : this.time.now - this.saltoLanaDesde
    if (msSalto >= DURACION_SALTO) this.saltoLanaDesde = null
    let recogioAntes = false
    if (this.saltoLanaDesde === null && this.destinoLana) {
      const destino = this.destinoLana, dx = destino.x - anterior.x, dy = destino.y - anterior.y, d = Math.hypot(dx, dy)
      if (d < 100) {
        destino.prendaRobada = this.prendaLana
        this.actualizarPistas()
        this.decir(this.pistaLana, { tipo: 'comentario' })
        this.prendaLana = null; this.destinoLana = null
      } else {
        const nueva = moverConColisiones(anterior, { x: dx / d, y: dy / d }, 230, segundos, { limites: LIMITES, obstaculos: [], radio: 20 })
        Object.assign(this.estadoLana, nueva, { mira: dx < 0 ? -1 : 1 })
      }
    } else if (this.saltoLanaDesde === null && this.prendaEnCarrera) {
      recogioAntes = this.correrPorPrenda(segundos, antes)
    } else if (this.saltoLanaDesde === null) {
      this.estadoLana = avanzarLana(this.estadoLana, this.posicion, this.cargada?.id, segundos, { limites: LIMITES, obstaculos: this.obstaculos, radio: 20, velocidadProtagonista: VELOCIDAD })
      if (this.estadoLana.alerto) { this.sonidos.reproducir('alerta'); this.tweens.add({ targets: this.lana, y: this.lana.y - 18, duration: 150, yoyo: true }) }
      if (this.estadoLana.capturo && this.cargada && parteDePrenda(this.cargada.id)) {
        const carga = this.cargada
        const libres = this.escondites.filter((e) => !e.prendaRobada)
        const descubiertos = libres.filter((e) => e.descubierto)
        const resultado = quitarPrenda(this.estado, carga.id, descubiertos.length ? descubiertos : libres, this.posicion)
        this.estado = resultado.estado; this.destinoLana = resultado.escondite; this.pistaLana = resultado.pista; this.prendaLana = carga.id
        this.cargada = null; this.mostrarZonas(); this.sonidos.reproducir('captura')
        this.tweens.add({ targets: carga.objeto, x: this.estadoLana.x, y: this.estadoLana.y - 75, duration: 300, onComplete: () => carga.objeto.destroy() })
      }
    }
    const l = this.estadoLana, moviendo = !recogioAntes && Math.hypot(l.x - anterior.x, l.y - anterior.y) > 0.1
    const altura = this.saltoLanaDesde === null ? 0 : posturaDelSalto(msSalto, 18).altura
    this.lana.setPosition(l.x, l.y + (l.estado === 'descansa' ? 10 : 0) - altura); ordenarPorY(this.lana); this.lana.animar(moviendo, l.mira, this.time.now)
    vidaDeLana(this, moviendo)
    if (!this.prendaEnCarrera && !this.destinoLana && this.saltoLanaDesde === null) actualizarJuegoLana(this, segundos)
    this.bocaLana.setPosition(l.x + l.mira * 48, this.lana.y - 70).setAngle(this.lana.angle).setDepth(this.lana.depth + 1).setVisible(!!this.prendaLana)
    if (this.prendaLana && this.bocaLana.texture.key !== this.prendaLana) this.bocaLana.setTexture(this.prendaLana)
    this.signoLana.setText(l.estado === 'descansa' ? 'z' : '!').setPosition(l.x, l.y - 150).setDepth(this.lana.depth + 2)
      .setVisible(!this.destinoLana && (l.estado === 'aviso' || l.estado === 'descansa' || l.estado === 'carrera'))
    return recogioAntes
  }
  update(_tiempo, delta) {
    if (!this.estado) return
    if (this.repasoFiesta || this.probador) {
      this.musica.actualizar()
      Object.assign(globalThis.window.__traje_inti || {}, { probador: !!this.probador, nivel: this.estado.nivel, cargada: this.cargada?.id || null, puestas: [...this.estado.puestas], fase: this.estado.fase })
      this.protagonista.animarMovimiento(this.vista, 0, 0, this.time.now)
      if (this.repasoFiesta) return
      actualizarFrioProbador(this)
      this.flechasBorde?.forEach((m) => m.setVisible(false))
      // Mover el joystick 0,3 s también cierra el probador: el niño se quiere ir caminando (correcciones.md, 40).
      // Solo cuenta un empuje nuevo: el niño llega con el joystick apretado y el probador no debe cerrarse en seguida.
      const pedido = this.controles.leer(), empujando = Math.hypot(pedido.x, pedido.y) > 0.3
      if (!empujando) this.probador.soltado = true
      this.probador.empuje = empujando && this.probador.soltado ? this.probador.empuje + Math.min(delta / 1000, 0.05) : 0
      if (this.probador.empuje >= 0.3 && !this.probador.ocupado) cerrarProbador(this)
      this.tutorial?.actualizar(delta / 1000)
      return
    }
    const segundos = Math.min(delta / 1000, 0.05)
    const faseViento = this.viento.fase
    // Lana ya se queda en patrulla en el nivel 1. Sin ráfagas tampoco hay carrera por la prenda.
    if (!this.enTutorial && !this.pausaCelebracion && !this.fiestaFinal) this.viento = avanzarViento(this.viento, segundos)
    if (this.viento.fase === 'aviso' && faseViento !== 'aviso') {
      if (!this.avisoVientoDicho) { this.decir(FRASES.viento, { tipo: 'comentario' }); this.avisoVientoDicho = true }
      this.soplar()
    }
    if (this.pausaCelebracion || this.fiestaFinal) this.viento.intensidad = suavizarIntensidad(this.viento.intensidad, 'espera', segundos)
    this.animarViento(segundos)
    const vector = this.controles.leer()
    if (Math.hypot(vector.x, vector.y) > 0) this.musica.iniciar()
    this.musica.actualizar()
    const antes = { ...this.posicion }
    this.posicion = moverConColisiones(this.posicion, vector, VELOCIDAD, segundos, { limites: LIMITES, obstaculos: this.obstaculos, radio: 25 })
    if (this.enTutorial && this.distanciaTutorial < 120) this.distanciaTutorial += distancia(antes, this.posicion)
    const enInti = this.posicion.x >= this.izquierdaInti - 60 && this.posicion.x <= this.izquierdaInti + this.altoImagenInti + 60 && this.posicion.y >= this.arribaInti - 60 && this.posicion.y <= this.arribaInti + this.altoImagenInti + 60
    const empuje = (enInti || this.pausaCelebracion || this.fiestaFinal) ? { x: 0 } : empujeDelViento(this.viento, this.posicion, this.refugios)
    this.aSalvo = this.viento.fase === 'rafaga' && empuje.x === 0
    this.posicion = moverConColisiones(this.posicion, { x: Math.sign(empuje.x), y: 0 }, Math.abs(empuje.x), segundos, { limites: LIMITES, obstaculos: this.obstaculos, radio: 25 })
    let recogioAntes = false
    if (this.fiestaFinal) actualizarFiesta(this, segundos)
    else if (this.pausaCelebracion) actualizarSaltoDeNivel(this)
    else recogioAntes = this.moverLana(segundos, antes)
    actualizarCaraInti(this)
    if (!this.fiestaFinal && !this.pausaCelebracion) actualizarVidaInti(this)
    actualizarPlazaViva(this, segundos)
    actualizarHablaInti(this)
    actualizarSenales(this)
    const dx = this.posicion.x - antes.x, dy = this.posicion.y - antes.y
    const velocidad = Math.hypot(dx, dy) / (segundos || 1)
    if (velocidad > 1) this.emitir('inicio', { nivel: this.estado.nivel })
    this.protagonista.setPosition(this.posicion.x, this.posicion.y)
    ordenarPorY(this.protagonista)
    this.vista = vistaDelMovimiento(dx, dy, this.vista)
    this.protagonista.animarMovimiento(this.vista, Math.hypot(dx, dy), segundos, this.time.now)
    if (!this.enTransicion) {
      for (const e of this.escondites) if (prendaEnEscondite(e, this.estado.nivel) && distancia(this.posicion, e) < 80) this.descubrir(e)
      this.sueltos = this.sueltos.map((p) => actualizarEspera(p, this.posicion))
      const suelto = !recogioAntes && this.sueltos.find((p) => !p.volando && !p.esperaAlejarse && this.time.now >= (p.recogerDesde || 0) && distancia(this.posicion, p) < RADIO_RECOGIDA)
      if (suelto) this.cargar(suelto)
      if (this.cargada) this.cargada.objeto.setPosition(this.posicion.x, this.posicion.y - 160 + Math.sin(this.time.now / 300) * 5).setDepth(this.protagonista.depth + 1)
    }
    for (const suelto of this.sueltos) if (!suelto.volando) ordenarEnSuelo(suelto.objeto)
    actualizarAccesoProbador(this)
    this.actualizarBotonSoltar()
    if (!this.probador && !this.enTransicion) volarPrendaEnRafaga(this)
    const conVida = vidaActiva()
    actualizarBordesDorados(this.sueltos, this.time.now, conVida)
    actualizarBordesDorados(this.pistas, this.time.now, conVida)
    this.tutorial?.actualizar(delta / 1000)
    const expuesto = globalThis.window.__traje_inti
    if (expuesto) Object.assign(expuesto, { probador: !!this.probador, nivel: this.estado.nivel, fase: this.estado.fase, cargada: this.cargada?.id || null, puestas: [...this.estado.puestas], posicion: { ...this.posicion }, quitadas: this.estado.quitadas, sueltos: this.sueltos.map((s) => ({ id: s.id, x: s.objeto.x, y: s.objeto.y })), viento: { fase: this.viento.fase, direccion: this.viento.direccion, fuerza: this.viento.fuerza }, aSalvo: this.aSalvo, lana: { estado: this.destinoLana ? 'lleva' : this.estadoLana.estado, x: this.estadoLana.x, y: this.estadoLana.y, boca: this.prendaLana } })
  }
}
