import { ANCHO } from '#kit/reproductor/medidas.js'
import { alcanceDelSalto, FISICA, separacionComoda } from '#kit/reproductor/logica/plataformas.js'

export const ALTO_MUNDO = 720
export const SUELO = 480
export const ALTO_PROTAGONISTA = 110
export const PECHO = ALTO_PROTAGONISTA * 0.6
export const RADIO_TOQUE = 70
export const SEPARACION_GLOBOS = 2 * RADIO_TOQUE + 20
export const SEPARACION_GRUPOS = 350
export const ANCHO_GLOBO = 120
export const ALTO_GLOBO = 110
export const ORIGEN_GLOBO_Y = 0.52
export const CORDON = 48
export const COLA_CORDON = 42
export const FIN_FRANJA_KUSI = 170
export const INICIO_FRANJA_CONTROLES = 530
export const MITAD_ARCO = 294
export const ESPACIO_LORO = 92
const ANCHO_TRAMO_REPASO = 1900
const ALCANCE_META = 110
export const ALTURA_GLOBO_ALTO = 260
export const FLOTACION = 6
export const AMPLITUD_BRISA = 120
export const ALTO_CANGREJO_CHOQUE = 55
const ALCANCE_CHOQUE_X = 56
const DISTANCIA_SEGURA = 250

export function metaDelNivel({ ancho, plataformas }) {
  const x = ancho - 90
  const apoyo = plataformas.filter((p) => ['arena', 'muelle'].includes(p.pieza) &&
    p.x <= x - ALCANCE_META && p.x + p.ancho >= x).sort((a, b) => a.y - b.y)[0]
  return { x, y: apoyo?.y ?? SUELO, apoyo, centroArco: ancho - 600, inicioPantalla: ancho - ANCHO,
    inicioRepaso: ancho - ANCHO_TRAMO_REPASO }
}

export function alLadoDelLoro(cuerpo, meta) {
  const distancia = meta.x - cuerpo.x
  return cuerpo.enSuelo && cuerpo.y === meta.y && distancia > 0 && distancia < ALCANCE_META
}

export function alcanzaMeta(cuerpo, meta, pedidosPendientes) {
  return pedidosPendientes === 0 && alLadoDelLoro(cuerpo, meta)
}

export function dejarAlLadoDelLoro(cuerpo, meta) {
  const hasta = meta.x - ESPACIO_LORO
  if (cuerpo.enSuelo && cuerpo.y === meta.y && cuerpo.x > hasta) {
    cuerpo.x = hasta
    cuerpo.vx = 0
  }
}

export function escalaPareja(alto, altoOriginal) {
  const escala = alto / altoOriginal
  return { x: escala, y: escala }
}

export function distribuirApoyos(plataforma, base, { ancho, alto }) {
  const escala = escalaPareja(base - plataforma.y, alto)
  const anchoVisible = ancho * escala.x
  const cantidad = Math.ceil(plataforma.ancho / anchoVisible)
  return Array.from({ length: cantidad }, (_, i) => {
    const x = cantidad === 1 ? plataforma.x + plataforma.ancho / 2
      : plataforma.x + anchoVisible / 2 + i * (plataforma.ancho - anchoVisible) / (cantidad - 1)
    return { x, escala, anchoVisible }
  })
}

export const distanciaAlGlobo = (cuerpo, globo) => Math.hypot(cuerpo.x - globo.x, cuerpo.y - PECHO - globo.y)

export function tocaGlobo(cuerpo, globo, apoyoDelSalto) {
  return !cuerpo.enSuelo && apoyoDelSalto !== null &&
    (globo.alturaBase >= ALTURA_GLOBO_ALTO || apoyoDelSalto < SUELO) &&
    distanciaAlGlobo(cuerpo, globo) < RADIO_TOQUE
}

export function apoyosAlcanzables(plataformas, inicio) {
  const { hueco, subida } = separacionComoda()
  const alcanzados = new Set(plataformas.filter((p) => p.y === inicio.y && inicio.x >= p.x && inicio.x <= p.x + p.ancho))
  for (let anterior = -1; anterior !== alcanzados.size;) {
    anterior = alcanzados.size
    for (const desde of alcanzados) {
      for (const p of plataformas) {
        const separacion = Math.max(0, desde.x - p.x - p.ancho, p.x - desde.x - desde.ancho)
        if (separacion <= hueco && desde.y - p.y <= subida) alcanzados.add(p)
      }
    }
  }
  return alcanzados
}

export function globoAlcanzable(globo, apoyos) {
  const { alturaMaxima } = alcanceDelSalto()
  return [...apoyos].some((p) => {
    const alcanceX = Math.max(0, p.x - globo.x, globo.x - p.x - p.ancho)
    const subida = p.y - PECHO - globo.y
    return alcanceX <= 45 && subida >= 18 && subida <= alturaMaxima - 12 &&
      (globo.y >= ALTURA_GLOBO_ALTO || p.y < SUELO)
  })
}

function globoAAlturaDelSalto(globo, suelo, alturaMaxima) {
  if (globo.y < ALTURA_GLOBO_ALTO && suelo === SUELO) return false
  const margenY = RADIO_TOQUE + FLOTACION
  const pechoEnSuelo = suelo - PECHO
  return globo.y > pechoEnSuelo - alturaMaxima - margenY && globo.y < pechoEnSuelo + margenY
}

// Reserva el alcance de un salto completo a ambos lados del tramo, incluso si el niño salta corriendo.
export function globoAlAlcanceDelCangrejo(globo, tramo, brisa = false) {
  const { alcanceX, alturaMaxima } = alcanceDelSalto()
  const margenX = alcanceX + RADIO_TOQUE
  return globo.x + (brisa ? AMPLITUD_BRISA : 0) > tramo.desde - margenX &&
    globo.x < tramo.hasta + margenX &&
    globoAAlturaDelSalto(globo, tramo.y, alturaMaxima)
}

// Solo los intervalos sin ningún apoyo obligan a saltar para seguir el recorrido.
export function huecosDelTerreno(plataformas) {
  const huecos = []
  let borde = 0
  for (const plataforma of [...plataformas].sort((a, b) => a.x - b.x)) {
    if (borde > 0 && plataforma.x > borde) huecos.push({ desde: borde, hasta: plataforma.x })
    borde = Math.max(borde, plataforma.x + plataforma.ancho)
  }
  return huecos
}

export function globoAlAlcanceDelCruce(globo, { desde, hasta }, brisa) {
  const margen = 2 * RADIO_TOQUE
  return globo.x + (brisa ? AMPLITUD_BRISA : 0) >= desde - margen &&
    globo.x <= hasta + margen &&
    globoAAlturaDelSalto(globo, SUELO, alcanceDelSalto().alturaMaxima)
}

export function crearCangrejo(tramo) {
  return { ...tramo, x: (tramo.desde + tramo.hasta) / 2, mira: 1, estado: 'patrulla', restante: 0 }
}

// Las posiciones marcan los pies. Se compara X en el instante en que cruzan
// el lomo para distinguir un pisotón de un choque que empezó por el costado.
export function choqueConCangrejo(cuerpo, cangrejo) {
  const lomo = cangrejo.y - ALTO_CANGREJO_CHOQUE
  const distancia = cuerpo.x - cangrejo.x
  const piesAntes = cuerpo.yAnterior ?? cuerpo.y
  if (cuerpo.vy > 0 && piesAntes <= lomo && cuerpo.y >= lomo) {
    const distanciaAntes = (cuerpo.xAnterior ?? cuerpo.x) - (cangrejo.xAnterior ?? cangrejo.x)
    const avance = cuerpo.y === piesAntes ? 1 : (lomo - piesAntes) / (cuerpo.y - piesAntes)
    if (Math.abs(distanciaAntes + (distancia - distanciaAntes) * avance) < ALCANCE_CHOQUE_X) return 'pisa'
  }
  if (Math.abs(distancia) < ALCANCE_CHOQUE_X && cuerpo.y >= lomo && cuerpo.y - ALTO_PROTAGONISTA < cangrejo.y) {
    return 'choca'
  }
  return null
}

export function fueraDelTramo(punto, cangrejo, lado) {
  return lado < 0 ? punto.x <= cangrejo.desde - DISTANCIA_SEGURA : punto.x >= cangrejo.hasta + DISTANCIA_SEGURA
}

export function puntoSeguroDelCangrejo(cangrejo, lado, plataformas, limites, cangrejos = [], ultimoSeguro = null) {
  const otros = cangrejos.filter((otro) => otro !== cangrejo && otro.estado !== 'vencido')
  const lejosDeOtros = (punto) => otros.every((otro) =>
    punto.y < otro.y - ALTO_CANGREJO_CHOQUE || punto.y - ALTO_PROTAGONISTA >= otro.y ||
    fueraDelTramo(punto, otro, -1) || fueraDelTramo(punto, otro, 1))
  const dentro = (punto) => punto.x >= limites.izquierda && punto.x <= limites.derecha
  if (ultimoSeguro && dentro(ultimoSeguro) && fueraDelTramo(ultimoSeguro, cangrejo, lado) &&
      lejosDeOtros(ultimoSeguro)) return ultimoSeguro

  // Si nunca pisó antes del tramo, busca un apoyo con margen en la misma orilla.
  const bordes = [cangrejo, ...otros].flatMap((c) => [c.desde - DISTANCIA_SEGURA, c.hasta + DISTANCIA_SEGURA])
  for (const rumbo of [lado, -lado]) {
    let mejor = null
    for (const p of plataformas) {
      const izquierda = Math.max(p.x + 20, limites.izquierda)
      const derecha = Math.min(p.x + p.ancho - 20, limites.derecha)
      for (const x of [izquierda, derecha, ...bordes]) {
        const punto = { x, y: p.y }
        if (x < izquierda || x > derecha || !fueraDelTramo(punto, cangrejo, rumbo) || !lejosDeOtros(punto)) continue
        if (!mejor || (x - mejor.x) * rumbo < 0 || (x === mejor.x && p.y < mejor.y)) mejor = punto
      }
    }
    if (mejor) return mejor
  }
  return null
}

export function avanzarCangrejo(cangrejo, cuerpo, dt) {
  const c = cangrejo
  const cerca = cuerpo && Math.abs(cuerpo.x - c.x) < 450 && Math.abs(cuerpo.y - c.y) < 145
  const enTramo = cuerpo && cuerpo.x >= c.desde - 55 && cuerpo.x <= c.hasta + 55
  c.restante = Math.max(0, c.restante - dt)
  if (c.estado === 'avisa' && c.restante === 0 && cuerpo) {
    c.estado = 'persigue'
    c.restante = 4
  } else if (c.estado === 'persigue' && c.restante === 0) {
    cansarCangrejo(c)
  } else if (c.estado === 'cansado' && c.restante === 0) {
    c.estado = 'patrulla'
  } else if (c.estado === 'patrulla' && cerca && enTramo) {
    c.estado = 'avisa'
    c.restante = 0.6
    c.mira = cuerpo.x < c.x ? -1 : 1
    return true
  }

  if (c.estado === 'persigue' && cuerpo) {
    const objetivo = Math.max(c.desde, Math.min(c.hasta, cuerpo.x))
    const distancia = objetivo - c.x
    if (distancia) c.mira = Math.sign(distancia)
    c.x += c.mira * Math.min(Math.abs(distancia), FISICA.velocidad * Math.min(0.55, c.velocidad / 110) * dt)
  } else if (c.estado === 'patrulla') {
    c.x = Math.max(c.desde, Math.min(c.hasta, c.x + c.mira * c.velocidad * dt))
    if (c.x === c.desde || c.x === c.hasta) c.mira *= -1
  }
  return false
}

export function cansarCangrejo(cangrejo) {
  cangrejo.estado = 'cansado'
  cangrejo.restante = 2
}
