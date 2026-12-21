import * as Phaser from 'phaser'
import { crearProtagonista } from '#kit/reproductor/dibujos/protagonista.js'
import { crearCriatura } from '#kit/reproductor/dibujos/criaturaAnimada.js'
import { crearControles } from '#kit/reproductor/interfaz/controles.js'
import { crearHud } from '#kit/reproductor/interfaz/hud.js'
import { crearTutorial } from '#kit/reproductor/interfaz/tutorial.js'
import { avanzarCuerpo, crearCuerpo, FISICA } from '#kit/reproductor/logica/plataformas.js'
import { vistaDelMovimiento } from '#kit/reproductor/logica/controles.js'
import { formaDelSalto } from '#kit/reproductor/logica/salto.js'
import { avisarPartida, crearPartida } from '#kit/reproductor/logica/partida.js'
import { callarVoz, vozOcupada } from '#kit/reproductor/logica/voz.js'
import { crearCanto } from '#kit/reproductor/efectos/canto.js'
import { SonidosLaberinto } from '#kit/reproductor/efectos/SonidosLaberinto.js'
import { leerSilencio, guardarSilencio } from '#kit/reproductor/efectos/silencio.js'
import { Polvito } from '#kit/reproductor/efectos/Polvito.js'
import { PopFruta } from '#kit/reproductor/efectos/PopFruta.js'
import { vidaActiva } from '#kit/reproductor/efectos/vida.js'
import { sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import {
  ALTO_CANGREJO_CHOQUE, ALTO_GLOBO, ALTO_MUNDO, ALTO_PROTAGONISTA, AMPLITUD_BRISA, FIN_FRANJA_KUSI, FLOTACION, ORIGEN_GLOBO_Y,
  alcanzaMeta, alLadoDelLoro, avanzarCangrejo, choqueConCangrejo, crearCangrejo, dejarAlLadoDelLoro, distanciaAlGlobo,
  fueraDelTramo, metaDelNivel, puntoSeguroDelCangrejo, tocaGlobo,
} from '../logica/isla.js'
import {
  AVISO_CANGREJO, AYUDA_LENTA, CAIDA_POZA, CELEBRACION, CHOQUE_CANGREJO, COLORES, FALTA_GLOBO, IR_AL_LORO, PISOTON, TUTORIAL, claveGlobo,
  aceptaToque, evaluarToque, frasePedido, frasesDePractica, palabrasNuevas,
} from '../logica/pedidos.js'
import {
  colgarGlobo, dibujoGlobo, lineasDeBrisa, ponerArco, ponerLoro, puntoArco,
} from './dibujosIsla.js'
import { ponerIsla } from './playaIsla.js'
import { salpicarPoza } from './efectosCaida.js'

const CANCION = ['do4', 'mi4', 'sol4', 'do5', 'la4', 'sol4', 'mi4', 'do5']
  .map((nota, i) => ({ vocal: 'a', voz: 'media', nota, duracion: i === 7 ? 1.1 : 0.55 }))
const MELODIA_CORTA = CANCION.slice(0, 3)
const DURACION_CANCION = 2400
const COLORES_ARCO = ['red', 'orange', 'yellow', 'green', 'blue', 'purple']
const SUPERFICIE_POZA = 503
const PROTECCION_REAPARICION = 1000
const REPETIR_PRACTICA = 8000
const ESPERA_SIN_VOZ = 2500

export class EscenaGlobosIsla extends Phaser.Scene {
  constructor() { super('globos-isla') }

  init(datos) {
    this.datos = datos
    this.paquete = datos.paquete
    this.partida = datos.partida ?? crearPartida()
    this.indiceNivel = datos.indiceNivel ?? 0
    this.nivel = this.indiceNivel + 1
    this.reto = this.paquete.retos[this.indiceNivel]
    this.limites = { izquierda: 45, derecha: this.reto.ancho - 45, abajo: 670 }
  }

  create() {
    this.vida = vidaActiva()
    this.fase = 'preparacion'
    this.repaso = false
    this.indicePedido = 0
    this.pedido = null
    this.respuesta = null
    this.turnoKusi = false
    this.ayudas = 0
    this.brillo = false
    this.tutorial = null
    this.yaCamino = false
    this.yaTocoPractica = false
    this.recuperando = false
    this.protegidoHasta = 0
    this.avisoCangrejo = false
    this.anduvo = false
    this.apoyoDelSalto = null
    this.vista = 'frente'
    this.aplastarHasta = 0
    this.brisaDesde = 8 + Math.random() * 4
    this.brisaReloj = 0
    this.meta = metaDelNivel(this.reto)
    this.avisoMeta = false

    ponerIsla(this, this.reto)
    this.arco = []
    this.totalArco = this.reto.pedidos.length
    ponerArco(this, this.meta)
    this.loro = ponerLoro(this, this.meta)
    sombraBajo(this, this.loro, { ancho: 69, alto: 13, alfa: 0.17 })
    this.globosColgados = []
    this.cuerpo = crearCuerpo(this.reto.inicio)
    this.protagonista = crearProtagonista(this, { alto: ALTO_PROTAGONISTA })
    this.escalaProtagonista = this.protagonista.scaleX
    this.protagonista.setPosition(this.cuerpo.x, this.cuerpo.y).setDepth(10)
    this.sombraProtagonista = sombraBajo(this, this.protagonista, { ancho: 67, alto: 14, alfa: 0.18 })
    this.cameras.main.setBounds(0, 0, this.reto.ancho, ALTO_MUNDO)
    this.cameras.main.startFollow(this.protagonista, true, 0.13, 0)

    this.controles = crearControles(this, { saltar: true })
    this.sonidos = new SonidosLaberinto(this, { activo: this.vida, silenciado: leerSilencio() })
    this.canto = crearCanto(this)
    this.polvito = new Polvito(this, { casilla: 80, activo: this.vida })
    this.destellos = new PopFruta(this, { casilla: 115, activo: this.vida })
    this.hud = crearHud(this, {
      silenciado: this.sonidos.silenciado,
      alAyuda: () => this.ayudar(),
      alSilenciar: () => {
        const silenciado = this.sonidos.cambiarSilencio()
        guardarSilencio(silenciado)
        this.hud.sonido(silenciado)
      },
    })
    // Ambos accesos conservan la frase del tutorial y respetan los turnos de la lección.
    const escuchar = this.children.list.find((dibujo) => dibujo.texture?.key === 'boton-escuchar')
    const kusi = this.children.list.find((dibujo) => dibujo.texture?.key === 'kusi-animado')
    this.prepararEscuchar(escuchar, 'pointerdown')
    this.prepararEscuchar(kusi, 'pointerup')
    this.marcador = this.hud.indicador({ icono: 'globo', texto: this.textoArco() })
    const marcadorNivel = this.hud.indicador({ texto: 'Nivel ' + this.nivel })
    // La estrella de puntos del reproductor ocupa el extremo derecho de la fila.
    const colocarMarcadores = () => {
      this.marcador.colocar(this.scale.width - 175, 146)
      marcadorNivel.colocar(this.scale.width - 309, 146)
    }
    colocarMarcadores()
    this.scale.on('resize', colocarMarcadores)
    this.events.once('shutdown', () => this.scale.off('resize', colocarMarcadores))

    this.halo = this.add.circle(0, 0, 65, 0xffe284, 0.25).setStrokeStyle(5, 0xffce42).setDepth(11).setVisible(false)
    this.flecha = this.add.text(0, 0, '', {
      fontFamily: 'Fredoka', fontSize: '56px', color: '#ffd646', stroke: '#4b211b', strokeThickness: 6,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(30).setVisible(false)
    this.viento = this.add.graphics().setScrollFactor(0).setDepth(5)
    this.cangrejos = this.reto.cangrejos.map((tramo) => {
      const cangrejo = crearCangrejo(tramo)
      cangrejo.dibujo = crearCriatura(this, 'criatura-cangrejo', { alto: 80 })
        .setPosition(cangrejo.x, cangrejo.y).setDepth(8).setVisible(false)
      cangrejo.sombra = sombraBajo(this, cangrejo.dibujo, { ancho: 61, alto: 13, alfa: 0.14 }).setVisible(false)
      return cangrejo
    })
    this.globos = this.crearGlobos(this.reto.globos)
    for (const g of this.globos) g.dibujo.setVisible(false)
    this.practica = null
    this.events.once('shutdown', () => {
      this.sonidos.destruir()
      callarVoz()
    })
    this.aviso('listo', { familia: 'globos_isla' })
    if (this.nivel === 1) this.prepararTutorial()
    else this.empezarAprendizaje()
  }

  aviso(tipo, datos = {}) {
    avisarPartida(this.partida, tipo, { nivel: this.nivel, ...datos })
  }

  textoArco() { return this.arco.length + ' / ' + this.totalArco }

  prepararEscuchar(boton, evento) {
    if (!boton) return
    const repetirUltimo = boton.listeners(evento)[0]
    boton.removeListener(evento, repetirUltimo)
    boton.on(evento, (...args) => {
      if (this.fase === 'tutorial') return repetirUltimo?.(...args)
      args[3]?.stopPropagation()
      if (this.turnoKusi || this.respuesta) return
      if (this.fase === 'aprender') this.presentarPractica()
      else if (this.pedido) this.repetirPedido()
      else repetirUltimo?.(...args)
    })
  }

  crearGlobos(datos) {
    return datos.map((globo, indice) => {
      const dibujo = dibujoGlobo(this, globo, globo.x, globo.y)
      return {
        ...globo, alturaBase: globo.y, baseX: globo.x, baseY: globo.y, indice, recogido: false, bloqueadoHasta: 0,
        colorPintado: dibujo.getData('colorPintado'), dibujo,
      }
    })
  }

  prepararTutorial() {
    this.fase = 'tutorial'
    this.practica = { x: 310, y: 314, alturaBase: 314 }
    this.practica.dibujo = dibujoGlobo(this, {}, this.practica.x, this.practica.y)
    const joystick = () => this.controles.estado().joystick
    this.tutorial = crearTutorial(this, this.hud, {
      partida: this.partida,
      pasos: [
        {
          frase: TUTORIAL[0], gesto: 'joystick', objetivo: joystick,
          hacia: () => ({ x: joystick().x + 58, y: joystick().y }),
          hecho: () => this.yaCamino,
        },
        {
          frase: TUTORIAL[1], gesto: 'tocar', objetivo: () => this.controles.estado().saltar,
          hecho: () => this.yaTocoPractica,
        },
      ],
      alTerminar: () => {
        this.practica.dibujo.destroy()
        this.practica = null
        this.empezarAprendizaje()
      },
    })
  }

  empezarAprendizaje() {
    this.fase = 'aprender'
    this.palabras = palabrasNuevas(this.reto.descubre)
    this.indicePalabra = 0
    this.felicitacionPractica = null
    const { x, y } = this.reto.inicio
    const apoyo = this.reto.plataformas.find((p) => p.y === y && p.x <= x && p.x + p.ancho >= x)
    this.limitesPractica = { ...this.limites,
      izquierda: Math.max(this.limites.izquierda, apoyo.x, x - 130),
      derecha: Math.min(this.limites.derecha, apoyo.x + apoyo.ancho, x + 400),
    }
    this.ponerPractica()
  }

  ponerPractica() {
    const palabra = this.palabras[this.indicePalabra]
    if (!palabra) {
      this.turnoKusi = true
      this.hud.decir(this.reto.consigna, { tipo: 'pregunta', alTerminar: ({ interrumpida }) => {
        if (interrumpida) return
        this.turnoKusi = false
        for (const g of this.globos) g.dibujo.setVisible(true)
        for (const c of this.cangrejos) {
          c.dibujo.setVisible(true)
          c.sombra.setVisible(true)
        }
        this.abrirPedido()
      } })
      return
    }
    const { izquierda, derecha } = this.limitesPractica
    const x = Math.max(izquierda, Math.min(derecha, this.cuerpo.x + 55))
    const suelo = Math.min(this.reto.inicio.y, ...this.reto.plataformas
      .filter((p) => p.x <= x && p.x + p.ancho >= x).map((p) => p.y))
    const y = Math.max(FIN_FRANJA_KUSI + ALTO_GLOBO * ORIGEN_GLOBO_Y, suelo - 166)
    const dibujo = dibujoGlobo(this, palabra, x, y)
    this.practica = { ...palabra, x, y, alturaBase: y, dibujo }
    this.presentarPractica()
  }

  presentarPractica() {
    if (!this.practica) return
    const { presentacion } = frasesDePractica(this.practica)
    this.turnoKusi = true
    this.hud.decirSeguidas(presentacion, { tipo: 'respuesta', alTerminar: ({ interrumpida }) => {
      if (interrumpida) return
      this.turnoKusi = false
      this.repetirPracticaEn = this.time.now + REPETIR_PRACTICA
      if (this.felicitacionPractica) this.felicitarPractica()
    } })
  }

  actualizarPractica() {
    if (this.recuperando || !this.practica) return
    if (!tocaGlobo(this.cuerpo, this.practica, this.apoyoDelSalto)) {
      if (!this.turnoKusi && this.time.now >= this.repetirPracticaEn) this.presentarPractica()
      return
    }
    this.felicitacionPractica = frasesDePractica(this.practica).felicitacion
    this.practica.dibujo.destroy()
    this.practica = null
    this.sonidos.reproducir('comer')
    if (!this.turnoKusi) this.felicitarPractica()
  }

  felicitarPractica() {
    this.turnoKusi = true
    this.hud.decir(this.felicitacionPractica, { tipo: 'respuesta', alTerminar: ({ interrumpida }) => {
      if (interrumpida) return
      this.felicitacionPractica = null
      this.indicePalabra += 1
      this.ponerPractica()
    } })
  }

  abrirPedido(alTerminar) {
    this.fase = 'pedido'
    const ronda = this.repaso ? this.reto.repaso : this.reto
    this.pedido = ronda.pedidos[this.indicePedido]
    this.ayudas = 0
    this.quitarBrillo()
    this.repetirPedido(alTerminar)
  }

  repetirPedido(alTerminar = () => {}) {
    if (this.pedido) this.hud.decir(frasePedido(this.pedido), { tipo: 'pregunta', fijo: true, alTerminar })
  }

  ayudar() {
    if (!aceptaToque(this) || this.repaso) return
    this.ayudas = Math.min(this.ayudas + 1, 2)
    this.aviso('ayuda', { ayuda: this.ayudas })
    const frase = this.ayudas === 1 ? AYUDA_LENTA(this.pedido) : this.reto.ayudas[1]
    this.hud.decir(frase, { tipo: 'respuesta', alTerminar: () => {} })
    if (this.ayudas === 2) {
      this.brillo = true
      this.actualizarBrillo(this.time.now)
    }
  }

  quitarBrillo() {
    this.brillo = false
    this.halo.setVisible(false)
    this.flecha.setVisible(false)
  }

  actualizarBrillo(tiempo) {
    if (!this.brillo) return
    const globo = this.globos.find((g) => !g.recogido && claveGlobo(g) === claveGlobo(this.pedido))
    if (!globo) return this.quitarBrillo()
    this.halo.setPosition(globo.x, globo.y)
      .setScale(this.vida ? 1 + 0.1 * Math.sin(tiempo / 170) : 1).setVisible(true)
    const camara = this.cameras.main
    const pantallaX = globo.x - camara.scrollX
    const izquierda = pantallaX < 42
    const fuera = izquierda || pantallaX > camara.width - 42
    this.flecha.setVisible(fuera).setText(izquierda ? '←' : '→')
      .setPosition(izquierda ? 38 : camara.width - 38, globo.y)
  }

  moverProtagonista(entrada, segundos, tiempo) {
    const antes = this.cuerpo.x
    const antesY = this.cuerpo.y
    const limites = this.fase === 'aprender' ? this.limitesPractica : this.limites
    avanzarCuerpo(this.cuerpo, entrada, this.reto.plataformas, segundos, { limites })
    // La física usa solo el terreno. Al aterrizar, deja libre el sitio que ocupa el loro.
    dejarAlLadoDelLoro(this.cuerpo, this.meta)
    if (entrada.x || entrada.saltar) {
      if (!this.anduvo) this.aviso('inicio')
      this.anduvo = true
    }
    const enPoza = this.cuerpo.y >= SUPERFICIE_POZA && this.reto.pozas.some((p) =>
      this.cuerpo.x >= p.x && this.cuerpo.x <= p.x + p.ancho)
    if (enPoza || this.cuerpo.reaparecio) {
      const x = this.cuerpo.reaparecio ? antes : this.cuerpo.x
      this.recuperar(this.cuerpo.seguro, { x, y: SUPERFICIE_POZA })
      return
    }
    if (Math.abs(this.cuerpo.x - this.reto.inicio.x) > 32) this.yaCamino = true
    if (this.cuerpo.salto) this.apoyoDelSalto = antesY
    if (this.cuerpo.aterrizo) {
      this.apoyoDelSalto = null
      this.aplastarHasta = tiempo + 105
      if (this.vida) this.polvito.nube(this.cuerpo.x, this.cuerpo.y, this.vista)
    }
    const dx = this.cuerpo.x - antes
    this.vista = vistaDelMovimiento(dx, 0, this.vista)
    const progreso = this.cuerpo.enSuelo ? 0.85 + 0.15 * Math.max(0, this.aplastarHasta - tiempo) / 105
      : (1 + this.cuerpo.vy / FISICA.salto) / 2
    const forma = this.vida && (!this.cuerpo.enSuelo || tiempo < this.aplastarHasta)
      ? formaDelSalto(progreso) : { escalaX: 1, escalaY: 1 }
    this.protagonista.setPosition(this.cuerpo.x, this.cuerpo.y)
      .setScale(this.escalaProtagonista * forma.escalaX, this.escalaProtagonista * forma.escalaY)
    this.protagonista.animarMovimiento(this.vista, Math.abs(dx), segundos, tiempo)
  }

  desplazarBrisa(segundos) {
    if (!this.reto.brisa || !['pedido', 'respuesta'].includes(this.fase)) return 0
    this.brisaReloj += segundos
    const diferencia = this.brisaReloj - this.brisaDesde
    this.viento.setVisible(diferencia >= -1 && diferencia < 0)
    if (diferencia >= -1 && diferencia < 0) lineasDeBrisa(this.viento, this.vida ? this.brisaReloj : 0, this.cameras.main.width)
    if (diferencia < 0) return 0
    if (diferencia >= 2.4) {
      this.brisaDesde = this.brisaReloj + 8 + Math.random() * 4
      return 0
    }
    return AMPLITUD_BRISA * Math.sin(Math.PI * diferencia / 2.4)
  }

  moverGlobos(tiempo, brisa) {
    let candidato = null
    let distancia = Infinity
    for (const g of this.globos) {
      if (g.recogido) continue
      g.x = g.baseX + brisa
      g.y = g.baseY + (this.vida ? Math.sin(tiempo / 390 + g.indice) * FLOTACION : 0)
      const distanciaActual = distanciaAlGlobo(this.cuerpo, g)
      if (distanciaActual > 88 || tiempo >= g.bloqueadoHasta) g.bloqueadoHasta = 0
      const avance = Math.min(1, (tiempo - (g.rebotoEn ?? -Infinity)) / 470)
      const rebote = this.vida ? 39 * Math.sin(Math.PI * avance) : 0
      const alturaVisible = FIN_FRANJA_KUSI + ALTO_GLOBO * ORIGEN_GLOBO_Y
      g.dibujo.setPosition(g.x, Math.max(alturaVisible, g.y - rebote))
      if (aceptaToque(this) && !g.bloqueadoHasta && distanciaActual < distancia &&
          tocaGlobo(this.cuerpo, g, this.apoyoDelSalto)) {
        candidato = g
        distancia = distanciaActual
      }
    }
    if (candidato) this.tocar(candidato, tiempo)
  }

  moverCangrejos(segundos, tiempo, antes) {
    for (const c of this.cangrejos) {
      if (c.estado === 'vencido') continue
      if (antes && !this.recuperando) {
        if (antes.x <= c.desde) c.ladoEntrada = -1
        if (antes.x >= c.hasta) c.ladoEntrada = 1
        if (fueraDelTramo(antes.seguro, c, c.ladoEntrada ?? -1)) c.puntoSeguro = antes.seguro
      }
      const estado = c.estado
      c.xAnterior = c.x
      const protegido = this.time.now < this.protegidoHasta
      if (avanzarCangrejo(c, this.recuperando || protegido ? null : this.cuerpo, segundos)) this.sonidos.reproducir('alerta')
      if (!this.avisoCangrejo && estado !== 'persigue' && c.estado === 'persigue') {
        this.avisoCangrejo = true
        this.hud.decir(AVISO_CANGREJO, { tipo: 'comentario' })
      }
      const moviendose = c.estado === 'patrulla' || c.estado === 'persigue'
      c.dibujo.setPosition(c.x, c.y)
      c.dibujo.animar(moviendose, c.mira, tiempo)
      c.dibujo.setAngle(this.vida && c.estado === 'avisa' ? c.mira * 7 : 0)
      if (!antes || this.recuperando) continue

      // El kit pone vy a cero si también se aterrizó en una plataforma en este cuadro.
      const vy = this.cuerpo.vy || (this.cuerpo.y - antes.y) / (segundos || 1)
      const choque = choqueConCangrejo({ ...this.cuerpo, vy, xAnterior: antes.x, yAnterior: antes.y }, c)
      if (choque === 'pisa') this.pisarCangrejo(c)
      else if (choque === 'choca' && !protegido) {
        const lado = c.ladoEntrada ?? -1
        const suelo = this.reto.plataformas
        const seguro = puntoSeguroDelCangrejo(c, lado, suelo, this.limites, this.cangrejos, c.puntoSeguro) ??
          puntoSeguroDelCangrejo({ ...c, desde: c.x, hasta: c.x }, lado, suelo, this.limites) ?? this.reto.inicio
        c.estado = 'patrulla'
        c.restante = 0
        this.recuperar(seguro)
        break
      }
    }
  }

  pisarCangrejo(c) {
    c.estado = 'vencido'
    const y = c.y - ALTO_CANGREJO_CHOQUE
    Object.assign(this.cuerpo, {
      y, vy: -420, enSuelo: false, plataforma: null, sinSuelo: FISICA.graciaSalto, guardaSalto: 0,
    })
    this.protagonista.setY(y)
    this.hud.decir(PISOTON, { tipo: 'comentario' })
    if (!this.vida) {
      c.dibujo.setVisible(false)
      c.sombra.setVisible(false)
      return
    }
    c.dibujo.setAngle(0).setScale(c.dibujo.scaleX, c.dibujo.scaleY * 0.35)
    this.polvito.nube(c.x, c.y, 'frente', 1.4)
    this.time.delayedCall(150, () => {
      c.sombra.setVisible(false)
      this.destellos.comer(c.dibujo)
      this.sonidos.reproducir('comer')
    })
  }

  recuperar(seguro, agua = null) {
    this.apoyoDelSalto = null
    if (this.fase !== 'aprender') {
      const tipo = this.respuesta || this.turnoKusi ? 'comentario' : 'respuesta'
      this.hud.decir(agua ? CAIDA_POZA : CHOQUE_CANGREJO, { tipo })
    }
    const reaparecer = () => {
      this.cuerpo = crearCuerpo(seguro)
      this.cuerpo.enSuelo = true
      this.cuerpo.plataforma = this.reto.plataformas.find((p) =>
        p.y === seguro.y && seguro.x >= p.x && seguro.x <= p.x + p.ancho) ?? null
      this.recuperando = false
      this.protegidoHasta = this.time.now + PROTECCION_REAPARICION
      this.protagonista.interrumpirEstado('asustado')
      this.protagonista.setPosition(seguro.x, seguro.y).setAlpha(1)
      this.protagonista.animarMovimiento(this.vista, 0, 0, this.time.now)
      this.sombraProtagonista.setPosition(seguro.x, seguro.y).setVisible(true)
    }
    if (!this.vida) {
      reaparecer()
      return
    }
    this.recuperando = true
    this.vista = 'frente'
    this.protagonista.setScale(this.escalaProtagonista).setAlpha(1).mostrarEstado('asustado', 'frente')
    this.sombraProtagonista.setVisible(false)
    if (agua) {
      this.protagonista.setPosition(agua.x, agua.y)
      salpicarPoza(this, agua.x, agua.y)
      this.tweens.add({
        targets: this.protagonista, y: agua.y + ALTO_PROTAGONISTA, alpha: 0, duration: 650,
        ease: 'Sine.easeIn', onComplete: reaparecer,
      })
    } else {
      this.sonidos.reproducir('captura')
      const y = this.protagonista.y
      const camara = this.cameras.main
      const fondo = camara.scrollY + Math.max(camara.height, ALTO_MUNDO) + ALTO_PROTAGONISTA
      this.tweens.addCounter({
        from: 0, to: 1, duration: 900,
        onUpdate: (tween) => {
          const t = tween.getValue()
          this.protagonista.setY(y - 360 * t + (fondo - y + 360) * t * t)
        },
        onComplete: reaparecer,
      })
    }
  }

  tocar(globo, tiempo) {
    if (!aceptaToque(this)) return
    const { correcto, objeto, frase } = evaluarToque(this.pedido, globo, this.repaso)
    const respuesta = this.respuesta = { hablada: false, llegada: !correcto }
    const continuar = () => {
      if (this.respuesta !== respuesta || !respuesta.hablada || !respuesta.llegada) return
      this.respuesta = null
      if (correcto || this.repaso) this.pedidoSiguiente()
    }
    const terminarRespuesta = () => {
      esperaSinVoz.remove()
      respuesta.hablada = true
      continuar()
    }
    if (correcto || this.repaso) this.fase = 'respuesta'
    this.aviso('accion', { objeto, correcto, ...(this.repaso ? { repaso: true } : {}) })
    const esperaSinVoz = this.time.delayedCall(ESPERA_SIN_VOZ, () => {
      // El HUD da tiempo extra para leer cuando el motor se queda sin audio.
      if (!vozOcupada()) terminarRespuesta()
    })
    this.hud.decir(frase, { tipo: 'respuesta', alTerminar: ({ interrumpida }) => {
      if (!interrumpida) terminarRespuesta()
    } })
    if (!correcto) {
      this.sonidos.reproducir('error')
      globo.bloqueadoHasta = tiempo + 1000
      globo.rebotoEn = tiempo
      return
    }

    this.quitarBrillo()
    globo.recogido = true
    this.sonidos.reproducir('comer')
    this.protagonista.mostrarEstado('feliz', 'frente')
    if (this.vida) this.destellos.salirEstrellitas(globo.x, globo.y)
    this.notas(globo.x, globo.y, globo.color)
    const llegada = () => {
      globo.dibujo.destroy()
      this.arco.push({ numero: globo.numero, color: globo.color })
      this.marcador.poner(this.textoArco())
      this.marcador.resaltar()
      this.canto.coro(MELODIA_CORTA, { tempo: 174 })
      respuesta.llegada = true
      continuar()
    }
    if (this.vida) {
      const destino = this.marcador.centro()
      globo.dibujo.setScrollFactor(0).setPosition(globo.x - this.cameras.main.scrollX, globo.y).setDepth(4010)
      this.tweens.add({ targets: globo.dibujo, ...destino, scale: 0.22, duration: 570,
        ease: 'Sine.easeInOut', onComplete: llegada })
    } else llegada()
  }

  notas(x, y, color) {
    if (!this.vida) return
    const tono = COLORES[color].tinta.toString(16).padStart(6, '0')
    for (let i = 0; i < 4; i += 1) {
      const nota = this.add.text(x - 35 + 22 * i, y, i % 2 ? '♫' : '♪', {
        fontFamily: 'Fredoka', fontSize: '30px', color: '#' + tono, stroke: '#4b211b', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(14)
      this.tweens.add({ targets: nota, y: y - 60 - i * 7, alpha: 0, duration: 570 + i * 90,
        onComplete: () => nota.destroy() })
    }
  }

  pedidoSiguiente() {
    this.indicePedido += 1
    const ronda = this.repaso ? this.reto.repaso : this.reto
    if (this.indicePedido < ronda.pedidos.length) return this.abrirPedido()
    this.fase = 'meta'
    this.pedido = null
    this.viento.setVisible(false)
    this.hud.decir(IR_AL_LORO, { tipo: 'respuesta', fijo: true })
  }

  actualizarMeta() {
    const alLado = alLadoDelLoro(this.cuerpo, this.meta)
    if (aceptaToque(this) && alLado && !this.avisoMeta) {
      this.avisoMeta = true
      this.hud.decirSeguidas([FALTA_GLOBO, frasePedido(this.pedido)], { tipo: 'respuesta' })
    } else if (!alLado) this.avisoMeta = false
    if (this.fase !== 'meta') return
    const camara = this.cameras.main
    const x = this.meta.x - camara.scrollX
    this.flecha.setVisible(x > camara.width || x < 0).setText(x < 0 ? '←' : '→')
      .setPosition(x < 0 ? 38 : camara.width - 38, this.meta.y - 65)
    const ronda = this.repaso ? this.reto.repaso : this.reto
    if (alcanzaMeta(this.cuerpo, this.meta, ronda.pedidos.length - this.indicePedido)) this.llegarAlLoro()
  }

  llegarAlLoro() {
    this.prepararCelebracion()
    this.hud.celebrar()
    this.enfocarArco()
    this.colgarRecogidos()
    if (this.reto.repaso && !this.repaso) {
      this.retirarGlobosSueltos()
      this.time.delayedCall(this.vida ? 590 : 0, () => {
        this.canto.coro(CANCION, { tempo: 140 })
        this.festejarArco()
        this.time.delayedCall(this.vida ? DURACION_CANCION : 0, () => this.iniciarRepaso())
      })
    } else this.terminarNivel()
  }

  colgarRecogidos() {
    const camara = this.cameras.main
    const origen = this.marcador.centro()
    this.arco.slice(this.globosColgados.length).forEach((globo, i) => {
      const indice = this.globosColgados.length
      const punto = puntoArco(this.meta, indice, this.totalArco)
      const dibujo = colgarGlobo(this, globo, punto)
      this.globosColgados.push(dibujo)
      if (this.vida) {
        dibujo.setPosition(origen.x + camara.scrollX, origen.y).setScale(0.22).setDepth(13)
        this.tweens.add({ targets: dibujo, ...punto, scale: 0.48, duration: 470, delay: i * 18,
          ease: 'Sine.easeInOut', onComplete: () => dibujo.setDepth(6) })
      }
    })
  }

  iniciarRepaso() {
    this.repaso = true
    this.turnoKusi = true
    const { inicioRepaso } = this.meta
    this.limites.izquierda = inicioRepaso + 25
    this.cameras.main.setBounds(inicioRepaso, 0, this.reto.ancho - inicioRepaso, ALTO_MUNDO)
    this.avisoMeta = true
    this.loro.animarLoro(false)
    this.indicePedido = 0
    this.totalArco += this.reto.repaso.pedidos.length
    this.marcador.poner(this.textoArco())
    this.globosColgados.forEach((dibujo, i) => {
      const punto = puntoArco(this.meta, i, this.totalArco)
      dibujo.setPosition(punto.x, punto.y)
    })
    for (const globo of this.globos) {
      if (!globo.recogido) globo.dibujo.destroy()
    }
    this.globos = this.crearGlobos(this.reto.repaso.globos)
    this.cameras.main.startFollow(this.protagonista, true, 0.13, 0)
    this.abrirPedido(({ interrumpida }) => {
      if (interrumpida) return
      // Solo puede contar un salto pedido después de oír el primer pedido.
      this.apoyoDelSalto = null
      this.cuerpo.guardaSalto = 0
      this.turnoKusi = false
    })
  }

  enfocarArco() {
    const camara = this.cameras.main
    const centro = this.reto.ancho - camara.width / 2
    camara.stopFollow()
    if (!this.vida) camara.centerOnX(centro)
    else camara.pan(centro, camara.height / 2, 480, 'Sine.easeInOut')
  }

  prepararCelebracion() {
    this.fase = 'celebracion'
    this.turnoKusi = true
    this.pedido = null
    this.quitarBrillo()
    this.viento.setVisible(false)
    this.cuerpo.vx = 0
    this.cuerpo.guardaSalto = 0
    this.vista = 'derecha'
    this.protagonista.setScale(this.escalaProtagonista).mostrarEstado('feliz', this.vista)
    this.loro.animarLoro(true)
  }

  retirarGlobosSueltos() {
    for (const globo of this.globos) {
      if (globo.recogido) continue
      const dibujo = globo.dibujo
      if (this.vida) {
        this.tweens.add({ targets: dibujo, y: dibujo.y - 130, alpha: 0, duration: 450,
          ease: 'Sine.easeIn', onComplete: () => dibujo.setVisible(false) })
      } else dibujo.setVisible(false)
    }
  }

  festejarArco() {
    const orden = [...this.arco].sort((a, b) => COLORES_ARCO.indexOf(a.color) - COLORES_ARCO.indexOf(b.color))
    for (const dibujo of this.globosColgados) dibujo.destroy()
    this.globosColgados = orden.map((globo, i) => colgarGlobo(this, globo, puntoArco(this.meta, i, orden.length)))
    if (!this.vida) return
    for (let i = 0; i < this.globosColgados.length; i += 1) {
      const dibujo = this.globosColgados[i]
      this.time.delayedCall(i * 138, () => {
        const luz = this.add.star(dibujo.x + 5, dibujo.y - 4, 4, 4, 18, 0xfff4c6, 0.95).setDepth(13)
        this.tweens.add({ targets: dibujo, scale: 0.55, yoyo: true, duration: 185, ease: 'Sine.easeInOut' })
        this.tweens.add({ targets: luz, y: luz.y - 22, alpha: 0, duration: 460, onComplete: () => luz.destroy() })
      })
    }
  }

  terminarNivel() {
    const ultimo = this.indiceNivel + 1 === this.paquete.retos.length
    this.aviso('reto_completado')
    this.sonidos.reproducir('nivel')
    this.retirarGlobosSueltos()
    this.time.delayedCall(590, () => {
      this.canto.coro(CANCION, { tempo: 140 })
      if (!ultimo) {
        const finCancion = this.time.now + DURACION_CANCION
        this.hud.decir(CELEBRACION, { tipo: 'respuesta', alTerminar: ({ interrumpida }) => {
          if (interrumpida) return
          const siguiente = () => this.scene.restart({ ...this.datos, partida: this.partida, indiceNivel: this.indiceNivel + 1 })
          if (this.time.now < finCancion) this.time.delayedCall(finCancion - this.time.now, siguiente)
          else siguiente()
        } })
        return
      }
      this.festejarArco()
      this.time.delayedCall(DURACION_CANCION, () => this.cerrarPartida())
    })
  }

  cerrarPartida() {
    this.hud.celebrar()
    this.hud.decir(this.paquete.cierre.mensaje, { tipo: 'respuesta', fijo: true, alTerminar: ({ interrumpida }) => {
      if (interrumpida) return
      this.fase = 'fin'
      avisarPartida(this.partida, 'fin', { niveles: this.paquete.retos.length })
    } })
  }

  update(tiempo, delta) {
    const segundos = Math.min(delta / 1000, 0.05)
    if (this.fase !== 'fin' && this.fase !== 'celebracion') {
      const entrada = this.controles.leer()
      const antes = this.recuperando ? null : { x: this.cuerpo.x, y: this.cuerpo.y, seguro: this.cuerpo.seguro }
      if (antes) this.moverProtagonista(entrada, segundos, tiempo)
      if (this.fase === 'tutorial') {
        if (this.practica && this.yaCamino && tocaGlobo(this.cuerpo, this.practica, this.apoyoDelSalto)) {
          this.yaTocoPractica = true
          this.practica.dibujo.setVisible(false)
          this.sonidos.reproducir('comer')
        }
        this.tutorial.actualizar(segundos)
      } else if (this.fase === 'aprender') {
        this.actualizarPractica()
      } else {
        this.moverCangrejos(segundos, tiempo, antes)
      }
      this.moverGlobos(tiempo, this.desplazarBrisa(segundos))
      this.actualizarBrillo(tiempo)
      if (!this.recuperando) this.actualizarMeta()
    } else this.protagonista.animarMovimiento(this.vista, 0, segundos, tiempo)

    if (this.vida && !this.recuperando) {
      const restante = this.protegidoHasta - this.time.now
      this.protagonista.setAlpha(restante > 0 && Math.floor(restante / 125) % 2 === 0 ? 0.35 : 1)
    }
    this.loro.setFlipX(this.cuerpo.x < this.loro.x)

    window.__globosIsla = {
      nivel: this.nivel, fase: this.fase, repaso: this.repaso, pedido: this.pedido,
      posicion: { x: this.cuerpo.x, y: this.cuerpo.y, enSuelo: this.cuerpo.enSuelo },
      practica: this.practica && { x: this.practica.x, y: this.practica.y,
        numero: this.practica.numero, color: this.practica.color,
        colorPintado: this.practica.dibujo.getData('colorPintado') },
      globos: this.globos.map((g) => ({
        numero: g.numero, color: g.color, colorPintado: g.colorPintado, x: g.x, y: g.dibujo.y ?? g.y, recogido: g.recogido,
      })),
      cangrejos: this.cangrejos.map(({ x, y, estado, mira }) => ({ x, y, estado, mira })),
      arco: this.arco.length, total: this.totalArco,
      coloresDelArco: this.globosColgados.map((dibujo) => dibujo.getData('colorPintado')),
      controles: this.controles.estado(),
    }
  }
}
