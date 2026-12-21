import { ambiente, darVida, repartirYColocar, sombraBajo } from '#kit/reproductor/efectos/mundoVivo.js'
import { generador } from '#kit/reproductor/logica/decorado.js'
import { ANCHO } from '#kit/reproductor/medidas.js'
import { AMPLITUD_BRISA, ANCHO_GLOBO, MITAD_ARCO, SUELO, distribuirApoyos, metaDelNivel } from '../logica/isla.js'
import { palmera, pieza } from './dibujosIsla.js'

const ARENA = 0xffe8bf
const DORADA = 0xf2c98a
const ESPUMA = 0xfff9e9
const HORIZONTE = 315
const GROSOR_TABLAS = 29
// Límites visibles de las piezas de 256 px que entrega el dibujante.
const MEDIDAS_APOYO = { barril: { ancho: 158, alto: 200 }, 'roca-playa': { ancho: 200, alto: 98 } }
const PERFIL = {
  playa: { semilla: 49, orilla: ['isla-concha', 'isla-estrella'] },
  pozas: { semilla: 136, orilla: ['isla-concha', 'isla-estrella'] },
  muelle: { semilla: 202, orilla: ['isla-concha', 'isla-estrella'] },
}

function textura(escena, clave, ancho, alto, pintar) {
  if (escena.textures.exists(clave)) return
  const imagen = escena.textures.createCanvas(clave, ancho, alto)
  pintar(imagen.getContext())
  imagen.refresh()
}

function prepararAdornos(escena) {
  textura(escena, 'isla-concha', 32, 24, (lienzo) => {
    lienzo.fillStyle = '#ffdabf'
    lienzo.strokeStyle = '#ac7053'
    lienzo.lineWidth = 1.5
    lienzo.beginPath()
    lienzo.moveTo(16, 21)
    lienzo.bezierCurveTo(-7, 17, 4, 2, 12, 5)
    lienzo.bezierCurveTo(16, 0, 21, 5, 22, 5)
    lienzo.bezierCurveTo(33, 2, 35, 18, 16, 21)
    lienzo.fill()
    lienzo.stroke()
    for (const x of [8, 14, 20, 25]) {
      lienzo.beginPath()
      lienzo.moveTo(16, 20)
      lienzo.quadraticCurveTo(x, 12, x, 8)
      lienzo.stroke()
    }
  })
  textura(escena, 'isla-estrella', 34, 34, (lienzo) => {
    lienzo.fillStyle = '#e7a384'
    lienzo.strokeStyle = '#b57659'
    lienzo.lineJoin = 'round'
    lienzo.lineWidth = 1.6
    lienzo.beginPath()
    for (let i = 0; i < 10; i += 1) {
      const angulo = i * Math.PI / 5 - Math.PI / 2
      const radio = i % 2 ? 6 : 14
      lienzo.lineTo(17 + radio * Math.cos(angulo), 17 + radio * Math.sin(angulo))
    }
    lienzo.closePath()
    lienzo.fill()
    lienzo.stroke()
    lienzo.fillStyle = '#ffcfac'
    lienzo.fillRect(15, 15, 4, 4)
  })
  textura(escena, 'isla-nube', 170, 61, (lienzo) => {
    lienzo.fillStyle = '#fff9ed'
    lienzo.beginPath()
    for (const [x, y, ancho, alto] of [[85, 40, 83, 18], [53, 32, 32, 19], [96, 25, 43, 24]]) {
      lienzo.moveTo(x + ancho, y)
      lienzo.ellipse(x, y, ancho, alto, 0, 0, 2 * Math.PI)
    }
    lienzo.fill()
  })
  textura(escena, 'isla-gaviota', 42, 17, (lienzo) => {
    lienzo.strokeStyle = '#507c87'
    lienzo.lineWidth = 2.5
    lienzo.lineCap = 'round'
    lienzo.beginPath()
    lienzo.moveTo(3, 5)
    lienzo.quadraticCurveTo(14, 2, 21, 12)
    lienzo.quadraticCurveTo(30, 2, 39, 5)
    lienzo.stroke()
  })
  textura(escena, 'isla-hoja', 20, 11, (lienzo) => {
    lienzo.fillStyle = '#8fa766'
    lienzo.beginPath()
    lienzo.ellipse(10, 5.5, 9, 3.5, -0.28, 0, 2 * Math.PI)
    lienzo.fill()
  })
}

function ponerMar(escena, reto) {
  const pantallas = reto.ancho / ANCHO
  const fondo = escena.add.image(0, 0, 'fondo-isla').setOrigin(0).setDepth(-20).setScrollFactor(0.14, 0)
  const cubrir = () => {
    const ancho = Math.max(ANCHO, escena.scale.width)
    const cobertura = ancho + Math.max(0, reto.ancho - ancho) * 0.14 + 4
    fondo.setScale(Math.max(cobertura / fondo.width, HORIZONTE / (fondo.height * 0.593)))
      .setY(HORIZONTE - fondo.displayHeight * 0.593)
    fondo.setVisible(fondo.width > fondo.height)
  }
  cubrir()
  escena.scale.on('resize', cubrir)
  escena.events.once('shutdown', () => escena.scale.off('resize', cubrir))
  escena.cameras.main.setBackgroundColor(0xb5e5ed)
  escena.add.rectangle(0, HORIZONTE, reto.ancho, 210, 0x69c8d3).setOrigin(0).setDepth(-21)
  const muelle = reto.plataformas.find((p) => p.pieza === 'muelle')
  const xBarco = muelle ? Math.max(115, muelle.x - 65) : 365
  const yBarco = HORIZONTE + (muelle ? 79 : 41)
  const barco = pieza(escena, 'barco-expedicion', xBarco, yBarco, 210, 0.74)
    .setDepth(-15).setScrollFactor(0.75, 0)
  darVida(escena, barco, 'mecer', { fuerza: 0.9 })
  const azar = generador(PERFIL[reto.id]?.semilla ?? 49)
  for (let x = 0; x < reto.ancho - 52; x += 89) {
    const luz = escena.add.ellipse(x + azar() * 52, 325 + azar() * 116, 16 + azar() * 48, 2 + azar() * 3,
      0xfff4c6, 0.35 + azar() * 0.35).setDepth(-13)
    darVida(escena, luz, 'brillar')
  }
  ambiente(escena, { area: { x: -160, y: 115, ancho: reto.ancho + 320, alto: 108 }, clave: 'isla-nube', cantidad: Math.ceil(pantallas * 6.5),
    velocidad: 13, direccion: { x: 1, y: 0 }, escala: [0.9, 1.8], alfa: 0.67, profundidad: -16 })
  ambiente(escena, { area: { x: -45, y: 246, ancho: reto.ancho + 90, alto: 48 }, clave: 'isla-gaviota', cantidad: Math.ceil(pantallas * 2.5),
    velocidad: 43, direccion: { x: 1, y: 0 }, escala: [0.8, 1.55], alfa: 0.74, profundidad: -14 })
  if (reto.brisa) ambiente(escena, { area: { x: -45, y: 299, ancho: reto.ancho + 90, alto: 130 }, clave: 'isla-hoja', cantidad: Math.ceil(pantallas * 6),
    velocidad: 57, direccion: { x: 1, y: -0.09 }, escala: [0.75, 1.45], alfa: 0.72, profundidad: 7 })
  return barco
}

function borde(x) {
  return 466 + Math.sin(x / 128) * 8 + Math.sin(x / 49) * 3
}

function franja(grafico, x, hasta, inferior, color, desplazar = 0) {
  grafico.fillStyle(color, 1).beginPath().moveTo(x, borde(x) + desplazar)
  for (let paso = x + 12; paso < hasta; paso += 12) grafico.lineTo(paso, borde(paso) + desplazar)
  grafico.lineTo(hasta, borde(hasta) + desplazar).lineTo(hasta, inferior).lineTo(x, inferior).closePath().fillPath()
}

function ponerArena(escena, reto) {
  const espuma = escena.add.graphics().setDepth(-6)
  const arena = escena.add.graphics().setDepth(-4)
  for (const p of reto.plataformas.filter((p) => p.pieza === 'arena')) {
    // La arena sigue detrás de la poza dibujada. El hueco se conserva en la física.
    const bordeDelApoyo = p.x + p.ancho
    const poza = reto.pozas.find(({ x }) => x === bordeDelApoyo)
    const fin = bordeDelApoyo + (poza?.ancho ?? 0)
    franja(espuma, p.x, fin, 720, ESPUMA, -9)
    franja(arena, p.x, fin, 1100, DORADA)
    franja(arena, p.x, fin, 1100, 0xf8dba6, 19)
    franja(arena, p.x, fin, 1100, ARENA, 47)
  }
  darVida(escena, espuma, 'flotar', { fuerza: 0.47 })
  const azar = generador(931)
  for (let i = 0; i < Math.ceil(reto.ancho / 21); i += 1) {
    const x = azar() * reto.ancho
    const y = 486 + azar() * 233
    if (reto.pozas.some((p) => x >= p.x - 10 && x <= p.x + p.ancho + 10 && y < 579)) continue
    const color = i % 3 ? 0xd4a46e : 0xfff5df
    arena.fillStyle(color, 0.24).fillEllipse(x, y, 4 + azar() * 38, 2 + azar() * 11)
  }
  arena.fillStyle(0xbe8a62, 0.28)
  for (let comienzo = 300; comienzo < reto.ancho - 130; comienzo += 340 + azar() * 220) {
    for (let i = 0; i < 7; i += 1) {
      const x = comienzo + i * 18
      const y = 500 + i * 3 + (i % 2) * 11
      if (reto.pozas.some((p) => x >= p.x - 6 && x <= p.x + p.ancho + 6)) continue
      arena.fillEllipse(x, y, 9, 5).fillEllipse(x + 6, y, 4, 3)
    }
  }
  for (const p of reto.pozas) ponerPoza(escena, p)
}

function ponerPoza(escena, poza) {
  const x = poza.x + poza.ancho / 2
  const g = escena.add.graphics().setDepth(-3)
  g.fillStyle(0xdcae79, 1).fillEllipse(x, 516, poza.ancho + 19, 107)
  g.fillStyle(0x389ba8, 1).fillEllipse(x, 510, poza.ancho + 7, 83)
  g.fillStyle(0x76d5d1, 1).fillEllipse(x, 503, poza.ancho - 10, 66)
  g.fillStyle(0xc2f1dd, 0.86).fillEllipse(x - 18, 493, 50, 4).fillEllipse(x + 30, 518, 39, 3)
}

function dibujarDuna(escena, p) {
  const g = escena.add.graphics().setDepth(0)
  const inicio = p.x - 24
  const fin = p.x + p.ancho + 24
  const trazado = () => {
    g.beginPath().moveTo(inicio, SUELO + 8)
    for (let i = 1; i <= 36; i += 1) {
      const t = i / 36
      const perfil = Math.sin(Math.PI * Math.min(1, t * 4, (1 - t) * 4) / 2)
      const altura = perfil * (SUELO + 8 - p.y + Math.sin(t * Math.PI) * 3)
      g.lineTo(inicio + (fin - inicio) * t, SUELO + 8 - altura)
    }
  }
  trazado()
  g.fillStyle(DORADA, 1).lineTo(fin + 10, SUELO + 16).lineTo(inicio - 10, SUELO + 16).closePath().fillPath()
  trazado()
  g.lineStyle(2, 0xae7953, 0.72).strokePath()
  g.lineStyle(3, 0xffedc6, 0.8).lineBetween(p.x + 38, p.y + 10, p.x + p.ancho * 0.56, p.y + 4)
}

function ponerMuelle(escena, p) {
  const g = escena.add.graphics().setDepth(1)
  for (let x = p.x + 18; x < p.x + p.ancho; x += 143) {
    const base = Math.round(borde(x)) + 36
    g.fillStyle(0x79513d, 1).fillRoundedRect(x, p.y + 4, 24, base - p.y, 4)
    g.fillStyle(0xbb8960, 1).fillRect(x + 4, p.y + 19, 7, base - p.y - 27)
    g.lineStyle(2, 0x57392c, 0.83).strokeRoundedRect(x, p.y + 4, 24, base - p.y, 4)
    for (let i = 0; i < 3; i += 1) g.lineStyle(2, 0xdfbd8a, 1).lineBetween(x - 1, p.y + 35 + i * 3, x + 25, p.y + 37 + i * 3)
  }
  const tablas = [0xb58660, 0xc59468, 0xc3926c, 0xd3a778]
  for (let x = p.x, i = 0; x < p.x + p.ancho; x += 49, i += 1) {
    const ancho = Math.min(49, p.x + p.ancho - x)
    g.fillStyle(tablas[i % tablas.length], 1).fillRect(x, p.y, ancho, GROSOR_TABLAS)
    g.lineStyle(2, 0x67432f, 0.87).strokeRect(x, p.y, ancho, GROSOR_TABLAS)
    g.lineStyle(1, 0x795840, 0.5).lineBetween(x + 3, p.y + 14, x + ancho - 4, p.y + 12)
    g.fillStyle(0x695347, 0.9).fillCircle(x + 4, p.y + 5, 2)
  }
  const yAncla = p.y + GROSOR_TABLAS + 4
  const altoAncla = Math.min(86, (SUELO - yAncla - 3) * 256 / 200)
  if (altoAncla > 0) pieza(escena, 'ancla', p.x + p.ancho - 66, yAncla, altoAncla, 28 / 256).setDepth(0.8)
}

function colocarApoyos(escena, reto) {
  for (const p of reto.plataformas) {
    if (p.pieza === 'muelle') ponerMuelle(escena, p)
    if (p.pieza === 'duna') dibujarDuna(escena, p)
    const medidas = MEDIDAS_APOYO[p.pieza]
    if (!medidas) continue
    const inferior = reto.plataformas.find((otro) => otro.pieza === 'muelle' && otro.y > p.y &&
      p.x >= otro.x && p.x + p.ancho <= otro.x + otro.ancho)
    const base = inferior?.y ?? SUELO
    if (base <= p.y) continue
    const roca = p.pieza === 'roca-playa'
    const profundidad = inferior ? 3 : 0.7
    for (const { x, escala, anchoVisible } of distribuirApoyos(p, base, medidas)) {
      const apoyo = escena.add.image(x, base, p.pieza).setOrigin(0.5, 245 / 256)
        .setScale(escala.x, escala.y).setDepth(profundidad)
      sombraBajo(escena, apoyo, { ancho: anchoVisible, alto: 10, alfa: 0.2 })
    }
    if (roca) {
      const borde = escena.add.graphics().setDepth(profundidad + 0.01)
      borde.fillStyle(0xe9d7b7, 1).fillRoundedRect(p.x, p.y, p.ancho, 9, 3)
      borde.lineStyle(2, 0x624a3d, 1).strokeRoundedRect(p.x, p.y, p.ancho, 9, 3)
    }
  }
}

function decorar(escena, reto, barco) {
  const perfil = PERFIL[reto.id] ?? PERFIL.playa
  const { centroArco } = metaDelNivel(reto)
  const globos = [...reto.globos, ...(reto.repaso?.globos ?? [])]
  const brisa = reto.brisa ? AMPLITUD_BRISA : 0
  const ocupados = [reto.inicio, ...globos]
    .map(({ x, y }) => ({ x: x - 38, y: y - 43, ancho: 76 + brisa, alto: 87 }))
  for (const p of reto.plataformas.filter((p) => p.pieza !== 'arena')) {
    ocupados.push({ x: p.x - 8, y: p.y - 18, ancho: p.ancho + 16, alto: 63 })
  }
  for (const p of reto.pozas) ocupados.push({ x: p.x - 8, y: 450, ancho: p.ancho + 16, alto: 102 })
  const azar = generador(perfil.semilla)
  const mitadBarco = barco.displayWidth / 2 + 8
  const izquierdaBarco = barco.x - mitadBarco
  // Las palmeras se desplazan más rápido en pantalla que el barco.
  const salidaBarco = (barco.x + mitadBarco) / barco.scrollFactorX
  let ultimaPalma = -300
  for (let paso = 125; paso < reto.ancho - 125; paso += 90) {
    const x = paso + azar() * 25
    const alto = 186 + azar() * 104
    // Deja libre la copa, incluido su balanceo y el espacio que barre la brisa.
    const mediaCopa = alto * 0.44 + 12
    const copaSobreGlobo = globos.some((g) => x + mediaCopa > g.x - ANCHO_GLOBO / 2 &&
      x - mediaCopa < g.x + ANCHO_GLOBO / 2 + brisa)
    const copaSobreBarco = x + mediaCopa > izquierdaBarco && x - mediaCopa < salidaBarco
    if (copaSobreGlobo || copaSobreBarco || x - ultimaPalma < 390 || Math.abs(x - centroArco) < MITAD_ARCO + 150) continue
    palmera(escena, x, borde(x) - 12, alto, -7, true)
    ultimaPalma = x
  }
  for (let x = 0; x < reto.ancho; x += ANCHO) {
    const ancho = Math.min(ANCHO, reto.ancho - x)
    const semilla = perfil.semilla + x / ANCHO * 11
    const olas = repartirYColocar(escena, { area: { x, y: 382, ancho, alto: 95 }, cantidad: Math.ceil(ancho / ANCHO * (reto.pozas.length ? 10 : 8)),
      claves: ['ola'], separacion: 102, semilla, vida: null })
    for (const ola of olas) {
      ola.setScale(54 * ola.scaleX / ola.width).setDepth(-8).setAlpha(0.55)
      darVida(escena, ola, 'flotar', { fuerza: 0.65 })
    }
    const orilla = repartirYColocar(escena, { area: { x, y: 447, ancho, alto: 99 }, cantidad: Math.ceil(ancho / ANCHO * 12),
      claves: perfil.orilla, evitar: ocupados, separacion: 66, semilla: semilla + 1, vida: null })
    for (const dibujo of orilla) dibujo.setDepth(-1)
    // Una roca lejana por pantalla, fuera de los tramos elevados y las pozas.
    const xRoca = [0.37, 0.69, 0.51, 0.82].map((parte) => x + parte * ancho).find((candidato) =>
      Math.abs(candidato - centroArco) > MITAD_ARCO + 100 &&
      reto.plataformas.every((p) => p.pieza === 'arena' || candidato < p.x - 70 || candidato > p.x + p.ancho + 70) &&
      reto.pozas.every((p) => candidato < p.x - 70 || candidato > p.x + p.ancho + 70))
    if (xRoca !== undefined) pieza(escena, 'roca-playa', xRoca, borde(xRoca) + 1, 70)
      .setDepth(-3.5).setAlpha(0.57).setTint(0xf4e5cb)
    const detalles = repartirYColocar(escena, { area: { x, y: 492, ancho, alto: 221 }, cantidad: Math.ceil(ancho / ANCHO * 17),
      claves: ['isla-concha', 'isla-estrella'], evitar: ocupados, separacion: 48, semilla: semilla + 2, vida: null })
    for (const adorno of detalles) adorno.setDepth(-2).setAlpha(0.84).setAngle(adorno.x % 71 - 35)
  }
}

export function ponerIsla(escena, reto) {
  prepararAdornos(escena)
  const barco = ponerMar(escena, reto)
  ponerArena(escena, reto)
  colocarApoyos(escena, reto)
  decorar(escena, reto, barco)
}
