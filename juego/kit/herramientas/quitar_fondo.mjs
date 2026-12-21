// Quita el fondo blanco de una pieza sin la visión de macOS: funciona en Windows, Linux y macOS.
// preparar_pieza.mjs la usa cuando no hay visión de macOS (o con TALLER_RECORTE=portatil) y deja
// la pieza con las mismas medidas que preparar_pieza.swift (kit/estilo/README.md, secciones 7 y 14).
//
// Cómo decide qué es fondo, con la guía de estilo de su lado (fondo blanco liso y contorno
// oscuro y cerrado alrededor de la figura):
//   1. El color del fondo es el de los bordes de la imagen.
//   2. Es fondo todo lo claro que se alcanza desde los bordes sin cruzar el contorno.
//   3. Un hueco encerrado (el blanco que se ve entre un asa y la olla) también se quita, pero solo
//      si es del mismo blanco liso del fondo y tiene un tamaño visible. Un blanco de la figura,
//      que trae sombras o un tono crema, se queda.
//   4. El borde se suaviza con el color del contorno, sin halo blanco.
//   5. Se borra lo suelto y chico alrededor de la figura (chispitas, rayitas).

import sharp from 'sharp'

// Distancia al color del fondo (0 a 255, el canal que más se aleja).
const CLARO_FONDO = 48
// Un hueco: en promedio, a 2,5 o menos del blanco del fondo, con el contorno de la figura en el
// 85 % de su orilla, y de al menos 0,04 % de la imagen.
const HUECO_DIFERENCIA_COLOR = 2.5
const HUECO_ORILLA_CONTORNO = 0.85
const HUECO_AREA_MINIMA = 0.0004
const HUECO_PARECIDOS = 0.9
const CONTORNO_PARECIDO = 48
const CONTORNO_ALCANCE = 4
// Un corte del contorno de hasta 2 × GRIETA px (por ejemplo, donde lo cruza un bigote) no deja
// pasar al fondo.
const GRIETA = 2
// Lo suelto que mide menos del 5 % de la figura más grande se borra (chispitas, rayitas, polvo):
// la pieza tiene que ser una sola figura (comprobar_pieza.mjs).
const MANCHA_PROPORCION = 0.05

export async function leerRgba(ruta) {
  const { data, info } = await sharp(ruta).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { ancho: info.width, alto: info.height, datos: Buffer.from(data) }
}

// El color del fondo: la mediana de cada canal en el borde de la imagen.
function colorDelFondo({ ancho, alto, datos }) {
  const canales = [[], [], []]
  const anotar = (x, y) => {
    const i = (y * ancho + x) * 4
    if (datos[i + 3] < 16) return
    for (let c = 0; c < 3; c++) canales[c].push(datos[i + c])
  }
  for (let x = 0; x < ancho; x++) { anotar(x, 0); anotar(x, alto - 1) }
  for (let y = 1; y < alto - 1; y++) { anotar(0, y); anotar(ancho - 1, y) }
  if (canales[0].length === 0) return [255, 255, 255]
  return canales.map(mediana)
}

const luminancia = (datos, p) => (datos[p * 4] * 299 + datos[p * 4 + 1] * 587 + datos[p * 4 + 2] * 114) / 1000
const mediana = (valores) => valores.sort((a, b) => a - b)[valores.length >> 1]

// El color del contorno es lo más oscuro que hay justo al otro lado de la orilla del fondo de
// afuera. Devuelve una marca por píxel: 1 si a CONTORNO_ALCANCE px o menos hay ese color.
function cercaDelContorno({ ancho, alto, datos, esFondo, claro }) {
  const total = ancho * alto
  const muestras = [[], [], []]
  for (let p = 0; p < total; p++) {
    if (!esFondo[p]) continue
    const x = p % ancho; const y = (p - x) / ancho
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nx = x + dx; let ny = y + dy
      if (nx < 0 || ny < 0 || nx >= ancho || ny >= alto || claro(ny * ancho + nx)) continue
      let oscuro = ny * ancho + nx
      for (let paso = 1; paso < 5; paso++) {
        nx += dx; ny += dy
        if (nx < 0 || ny < 0 || nx >= ancho || ny >= alto) break
        if (luminancia(datos, ny * ancho + nx) < luminancia(datos, oscuro)) oscuro = ny * ancho + nx
      }
      for (let c = 0; c < 3; c++) muestras[c].push(datos[oscuro * 4 + c])
    }
  }
  const marca = new Uint8Array(total)
  if (muestras[0].length === 0) return marca
  const contorno = muestras.map(mediana)
  for (let p = 0; p < total; p++) {
    const i = p * 4
    if (Math.max(Math.abs(datos[i] - contorno[0]), Math.abs(datos[i + 1] - contorno[1]), Math.abs(datos[i + 2] - contorno[2])) <= CONTORNO_PARECIDO) marca[p] = 1
  }
  return ensanchar(marca, ancho, alto, CONTORNO_ALCANCE)
}

// Ensancha una marca «radio» px hacia cada lado: primero a lo ancho y después a lo alto.
function ensanchar(marca, ancho, alto, radio) {
  const ancha = new Uint8Array(ancho * alto)
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    for (let d = -radio; d <= radio; d++) {
      const nx = x + d
      if (nx >= 0 && nx < ancho && marca[y * ancho + nx]) { ancha[y * ancho + x] = 1; break }
    }
  }
  const resultado = new Uint8Array(ancho * alto)
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    for (let d = -radio; d <= radio; d++) {
      const ny = y + d
      if (ny >= 0 && ny < alto && ancha[ny * ancho + x]) { resultado[y * ancho + x] = 1; break }
    }
  }
  return resultado
}

// Devuelve { datos, instancias }: la misma imagen con el fondo transparente.
export function quitarFondo({ ancho, alto, datos }) {
  const total = ancho * alto
  const fondo = colorDelFondo({ ancho, alto, datos })
  const distancia = new Uint8Array(total)
  for (let p = 0; p < total; p++) {
    const i = p * 4
    distancia[p] = datos[i + 3] < 16 ? 0
      : Math.max(Math.abs(datos[i] - fondo[0]), Math.abs(datos[i + 1] - fondo[1]), Math.abs(datos[i + 2] - fondo[2]))
  }
  const claro = (p) => distancia[p] <= CLARO_FONDO

  // 2. El fondo de afuera: se avanza solo de lado a lado y de arriba abajo (no en diagonal),
  // así una línea de contorno en diagonal también lo detiene. Para que no se cuele por un corte
  // angosto del contorno, primero avanza con el contorno ensanchado GRIETA px y después se
  // acerca esos GRIETA px a la figura.
  const oscuro = new Uint8Array(total)
  for (let p = 0; p < total; p++) if (!claro(p)) oscuro[p] = 1
  const muro = ensanchar(oscuro, ancho, alto, GRIETA)
  const esFondo = new Uint8Array(total)
  let pila = []
  const sembrar = (p) => { if (!esFondo[p] && claro(p) && !muro[p]) { esFondo[p] = 1; pila.push(p) } }
  for (let x = 0; x < ancho; x++) { sembrar(x); sembrar((alto - 1) * ancho + x) }
  for (let y = 0; y < alto; y++) { sembrar(y * ancho); sembrar(y * ancho + ancho - 1) }
  const vecinos4 = (p, visitar) => {
    const x = p % ancho
    if (x > 0) visitar(p - 1)
    if (x < ancho - 1) visitar(p + 1)
    if (p >= ancho) visitar(p - ancho)
    if (p < total - ancho) visitar(p + ancho)
  }
  while (pila.length) vecinos4(pila.pop(), sembrar)
  for (let paso = 0; paso < GRIETA; paso++) {
    const nuevos = []
    for (let p = 0; p < total; p++) {
      if (esFondo[p]) continue
      if (!claro(p)) continue
      let toca = false
      vecinos4(p, (v) => { if (esFondo[v]) toca = true })
      if (toca) nuevos.push(p)
    }
    for (const p of nuevos) esFondo[p] = 1
  }
  pila = []

  // 3. Los huecos encerrados. Un hueco muestra el fondo: tiene su mismo blanco (en promedio) y
  // lo rodea el contorno de la figura. Una parte blanca del dibujo (nieve, espuma, una bandera)
  // tiene otro tono o la rodean otros colores, y se queda.
  const promedioFondo = [0, 0, 0]
  let cantidadFondo = 0
  for (let p = 0; p < total; p++) {
    if (!esFondo[p]) continue
    for (let c = 0; c < 3; c++) promedioFondo[c] += datos[p * 4 + c]
    cantidadFondo++
  }
  for (let c = 0; c < 3; c++) promedioFondo[c] /= Math.max(1, cantidadFondo)
  const junto = cercaDelContorno({ ancho, alto, datos, esFondo, claro })
  const visto = new Uint8Array(total)
  const areaMinima = Math.max(24, HUECO_AREA_MINIMA * total)
  for (let inicio = 0; inicio < total; inicio++) {
    if (visto[inicio] || esFondo[inicio] || !claro(inicio)) continue
    const region = [inicio]
    visto[inicio] = 1
    const suma = [0, 0, 0]
    let orilla = 0; let orillaConContorno = 0; let parecidos = 0
    for (let k = 0; k < region.length; k++) {
      const p = region[k]
      for (let c = 0; c < 3; c++) suma[c] += datos[p * 4 + c]
      if (Math.max(Math.abs(datos[p * 4] - promedioFondo[0]), Math.abs(datos[p * 4 + 1] - promedioFondo[1]),
        Math.abs(datos[p * 4 + 2] - promedioFondo[2])) <= 3) parecidos++
      let esOrilla = false
      vecinos4(p, (v) => {
        if (!claro(v)) esOrilla = true
        else if (!visto[v] && !esFondo[v]) { visto[v] = 1; region.push(v) }
      })
      if (esOrilla) { orilla++; if (junto[p]) orillaConContorno++ }
    }
    const mismoBlanco = suma.every((valor, c) => Math.abs(valor / region.length - promedioFondo[c]) <= HUECO_DIFERENCIA_COLOR)
    if (region.length >= areaMinima && mismoBlanco && parecidos >= HUECO_PARECIDOS * region.length &&
      orillaConContorno >= HUECO_ORILLA_CONTORNO * orilla) {
      for (const p of region) esFondo[p] = 1
    }
  }

  // 4. El borde. Un píxel cerca del fondo es una mezcla del contorno con el blanco: su
  // transparencia sale de cuánto se parece al píxel más oscuro de la figura a su lado, y
  // toma ese color. Así el borde queda suave y oscuro, sin halo.
  const salida = Buffer.from(datos)
  const alfa = new Uint8Array(total)
  for (let p = 0; p < total; p++) alfa[p] = esFondo[p] ? 0 : datos[p * 4 + 3]
  const RADIO = 2
  for (let p = 0; p < total; p++) {
    const x = p % ancho; const y = (p - x) / ancho
    let cercaDelFondo = false; let cercaDeFigura = false; let referencia = -1
    for (let dy = -RADIO; dy <= RADIO; dy++) {
      const ny = y + dy
      if (ny < 0 || ny >= alto) continue
      for (let dx = -RADIO; dx <= RADIO; dx++) {
        const nx = x + dx
        if (nx < 0 || nx >= ancho) continue
        const q = ny * ancho + nx
        if (esFondo[q]) { cercaDelFondo = true; continue }
        cercaDeFigura = true
        if (referencia < 0 || distancia[q] > distancia[referencia]) referencia = q
      }
    }
    if (!cercaDelFondo || !cercaDeFigura || distancia[referencia] <= CLARO_FONDO) continue
    const i = p * 4; const r = referencia * 4
    // Proyección del píxel sobre la recta que va del fondo al color de referencia.
    let arriba = 0; let abajo = 0
    for (let c = 0; c < 3; c++) {
      const haciaReferencia = datos[r + c] - fondo[c]
      arriba += (datos[i + c] - fondo[c]) * haciaReferencia
      abajo += haciaReferencia * haciaReferencia
    }
    const mezcla = Math.min(1, Math.max(0, arriba / abajo))
    // Si el píxel no queda sobre esa recta, no es una mezcla: es un color propio de la figura.
    let desvio = 0
    for (let c = 0; c < 3; c++) {
      desvio = Math.max(desvio, Math.abs(datos[i + c] - (fondo[c] + mezcla * (datos[r + c] - fondo[c]))))
    }
    if (desvio > CLARO_FONDO && !esFondo[p]) continue
    alfa[p] = Math.min(datos[i + 3], Math.round(255 * mezcla))
    if (alfa[p] > 0) for (let c = 0; c < 3; c++) salida[i + c] = datos[r + c]
  }

  // 5. Lo suelto y chico alrededor de la figura se borra.
  const grupo = new Int32Array(total).fill(-1)
  const areas = []
  for (let inicio = 0; inicio < total; inicio++) {
    if (grupo[inicio] !== -1 || alfa[inicio] === 0) continue
    const region = [inicio]
    grupo[inicio] = areas.length
    for (let k = 0; k < region.length; k++) {
      const p = region[k]
      const x = p % ancho; const y = (p - x) / ancho
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx; const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= ancho || ny >= alto) continue
        const q = ny * ancho + nx
        if (grupo[q] === -1 && alfa[q] > 0) { grupo[q] = areas.length; region.push(q) }
      }
    }
    areas.push(region.length)
  }
  const mayor = Math.max(0, ...areas)
  const quedan = areas.map((area) => area >= MANCHA_PROPORCION * mayor)
  for (let p = 0; p < total; p++) {
    if (alfa[p] > 0 && !quedan[grupo[p]]) alfa[p] = 0
    salida[p * 4 + 3] = alfa[p]
  }
  const instancias = quedan.filter(Boolean).length
  return { datos: salida, instancias }
}

// La figura recortada a su tamaño (lo que no es transparente).
function recortarAlContenido({ ancho, alto, datos }) {
  let x0 = ancho; let y0 = alto; let x1 = -1; let y1 = -1
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    if (datos[(y * ancho + x) * 4 + 3] === 0) continue
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  if (x1 < 0) return null
  const anchoFigura = x1 - x0 + 1; const altoFigura = y1 - y0 + 1
  const figura = Buffer.alloc(anchoFigura * altoFigura * 4)
  for (let y = 0; y < altoFigura; y++) {
    datos.copy(figura, y * anchoFigura * 4, ((y0 + y) * ancho + x0) * 4, ((y0 + y) * ancho + x1 + 1) * 4)
  }
  return { ancho: anchoFigura, alto: altoFigura, datos: figura }
}

const crudo = ({ ancho, alto }) => ({ raw: { width: ancho, height: alto, channels: 4 } })
const PNG = { compressionLevel: 9, adaptiveFiltering: true }

// Mismas opciones y misma respuesta que preparar_pieza.swift.
export async function prepararPiezaPortatil(original, destino, { apoyado = false, fondo = false, figura = false, recorte = false } = {}) {
  if (fondo) {
    // Un fondo cubre toda la pantalla: se agranda hasta cubrir 1672 × 941 y se recorta al centro.
    await sharp(original).resize(1672, 941, { fit: 'cover', position: 'centre', kernel: 'lanczos3' })
      .flatten({ background: '#ffffff' }).removeAlpha().png(PNG).toFile(destino)
    return { tipo: 'fondo', ancho: 1672, alto: 941 }
  }
  let imagen
  try {
    imagen = await leerRgba(original)
  } catch {
    throw new Error('No se pudo leer el original.')
  }
  const { datos, instancias } = quitarFondo(imagen)
  const cortada = recortarAlContenido({ ...imagen, datos })
  if (!cortada) throw new Error('No se encontró ninguna figura en la imagen.')
  if (recorte) {
    await sharp(cortada.datos, crudo(cortada)).png(PNG).toFile(destino)
    return { tipo: 'recorte', ancho: cortada.ancho, alto: cortada.alto, instancias }
  }

  // Se reduce sin deformarla: el lado mayor mide 200 px (704 en una figura entera), centrada a
  // lo ancho; «apoyado» deja su punto más bajo en la fila 244, como los pies de los personajes.
  const lado = figura ? 768 : 256
  const ladoMayor = figura ? 704 : 200
  const escala = ladoMayor / Math.max(cortada.ancho, cortada.alto)
  const ancho = Math.max(1, Math.round(cortada.ancho * escala))
  const alto = Math.max(1, Math.round(cortada.alto * escala))
  const reducida = await sharp(cortada.datos, crudo(cortada)).resize(ancho, alto, { kernel: 'lanczos3' }).png().toBuffer()
  const arriba = apoyado && !figura ? 245 - alto : Math.round((lado - alto) / 2)
  await sharp({ create: { width: lado, height: lado, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: reducida, left: Math.round((lado - ancho) / 2), top: arriba }])
    .png(PNG).toFile(destino)
  return { tipo: figura ? 'figura' : 'objeto', lado_mayor: Math.max(ancho, alto), instancias }
}
