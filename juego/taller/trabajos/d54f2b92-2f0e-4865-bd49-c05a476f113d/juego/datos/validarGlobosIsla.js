import { partirHistoria } from '#kit/reproductor/logica/historia.js'
import {
  ALTO_GLOBO, AMPLITUD_BRISA, ANCHO_GLOBO, COLA_CORDON, CORDON,
  FIN_FRANJA_KUSI, FLOTACION, INICIO_FRANJA_CONTROLES, ORIGEN_GLOBO_Y, SEPARACION_GLOBOS,
  SEPARACION_GRUPOS, SUELO, apoyosAlcanzables, globoAlAlcanceDelCangrejo, globoAlAlcanceDelCruce,
  globoAlcanzable, huecosDelTerreno, metaDelNivel,
} from '../logica/isla.js'
import { claveGlobo, COLORES, INGLES } from '../logica/pedidos.js'

const texto = (valor, maximo = 60) => typeof valor === 'string' && valor.trim().length > 0 && valor.length <= maximo
const entre = (valor, minimo, maximo) => Number.isFinite(valor) && valor >= minimo && valor <= maximo
const colorValido = (color) => Object.hasOwn(COLORES, color)
const numeroValido = (numero) => Number.isInteger(numero) && entre(numero, 1, INGLES.length - 1)
const lista = (valor) => Array.isArray(valor) ? valor : []
const pieza = (valor) => ['arena', 'duna', 'roca-playa', 'barril', 'muelle'].includes(valor)

export function validarGlobosIsla(guion) {
  const errores = []
  const guionValido = guion && guion.formato === 'kusi-paquete/0' && guion.familia === 'globos_isla'
  if (!guionValido) return { valido: false, errores: ['El formato debe ser kusi-paquete/0 y la familia globos_isla.'] }
  if (!texto(guion.titulo, 100) || !texto(guion.curso, 100) || !texto(guion.meta, 140)) errores.push('Completa el título, el curso y la meta.')
  if (guion.orientacion !== 'horizontal') errores.push('La orientación debe ser horizontal.')
  if (!texto(guion.historia, 330) || !partirHistoria(guion.historia).length) errores.push('Escribe la historia como un texto breve.')
  if (!texto(guion.consigna) || !texto(guion.cierre?.mensaje)) errores.push('Completa la consigna y el cierre con frases de hasta 60 caracteres.')
  if (lista(guion.retos).length !== 3) errores.push('Incluye los tres niveles de la isla.')

  const ids = new Set()
  lista(guion.retos).forEach((reto, indice) => {
    const falta = (motivo) => errores.push('Nivel ' + (indice + 1) + '. ' + motivo)
    if (!reto || typeof reto !== 'object') return falta('Faltan los datos del nivel.')
    if (!texto(reto.id) || ids.has(reto.id)) falta('Cada nivel necesita un id distinto.')
    ids.add(reto.id)
    if (!texto(reto.consigna) || lista(reto.ayudas).length !== 2 || !reto.ayudas.every((ayuda) => texto(ayuda))) {
      falta('Escribe una consigna y dos ayudas de hasta 60 caracteres.')
    }
    const colores = lista(reto.colores)
    const numeros = lista(reto.numeros)
    if (!colores.length || !colores.every(colorValido)) falta('Indica colores válidos en inglés.')
    if (!numeros.length || !numeros.every(numeroValido)) falta('Indica números enteros del 1 al 10.')
    const grupos = lista(reto.descubre?.numeros)
    if (!Array.isArray(reto.descubre?.colores) || !reto.descubre.colores.every((c) => colores.includes(c)) ||
        !Array.isArray(reto.descubre?.numeros) || !grupos.every((grupo) => lista(grupo).length >= 1 &&
          grupo.length <= 3 && grupo.every((n) => numeros.includes(n)))) {
      falta('Revisa los colores y grupos de números que se presentan.')
    }
    const { ancho } = reto
    if (!entre(ancho, 3800, 9000)) falta('Indica un ancho de 3800 a 9000 px.')
    const plataformas = lista(reto.plataformas)
    const inicio = reto.inicio
    const terrenoValido = plataformas.length && plataformas.every((p) => p && entre(p.x, 0, ancho) &&
      entre(p.ancho, 40, ancho - p.x) && entre(p.y, 340, SUELO) && pieza(p.pieza))
    const apoyos = terrenoValido && inicio && entre(inicio.x, 45, ancho - 45) && entre(inicio.y, 340, SUELO)
      ? apoyosAlcanzables(plataformas, inicio) : new Set()
    if (!terrenoValido || apoyos.size !== plataformas.length) falta('Comprueba el inicio y une los apoyos con saltos cómodos.')
    const meta = terrenoValido ? metaDelNivel(reto) : null
    if (!meta?.apoyo || !apoyos.has(meta.apoyo)) falta('Deja suelo firme al lado del loro al final del nivel.')
    const pozas = lista(reto.pozas)
    const pozasValidas = Array.isArray(reto.pozas) && pozas.every((p) => p && entre(p.x, 0, ancho) &&
      entre(p.ancho, 1, ancho - p.x))
    if (!pozasValidas) falta('Revisa la posición y el ancho de las pozas.')
    const cruces = (pozasValidas ? pozas : []).map(({ x, ancho }, i) => ({
      desde: x, hasta: x + ancho, nombre: 'la poza ' + (i + 1) + ' (x = ' + x + ')',
    }))
    for (const hueco of terrenoValido ? huecosDelTerreno(plataformas) : []) {
      if (!cruces.some(({ desde, hasta }) => desde === hueco.desde && hasta === hueco.hasta)) {
        cruces.push({ ...hueco, nombre: 'el hueco de x = ' + hueco.desde + ' a x = ' + hueco.hasta })
      }
    }
    if (typeof reto.brisa !== 'boolean') falta('Indica si hay brisa en este nivel.')
    if (!Array.isArray(reto.cangrejos) || !reto.cangrejos.every((c) => c && entre(c.desde, 0, ancho) &&
        entre(c.hasta, c.desde + 20, ancho) && entre(c.y, 340, SUELO) && entre(c.velocidad, 1, 209) &&
        plataformas.some((p) => p && p.y === c.y && c.desde >= p.x && c.hasta <= p.x + p.ancho))) {
      falta('Cada cangrejo necesita un tramo firme y una velocidad suave.')
    }

    const brisa = reto.brisa ? AMPLITUD_BRISA : 0
    const mitadGlobo = ANCHO_GLOBO / 2

    function validarRonda(ronda, nombre) {
      const globos = lista(ronda.globos)
      const pedidos = lista(ronda.pedidos)
      const combinacionValida = (g) => g && numeroValido(g.numero) && colorValido(g.color) &&
        numeros.includes(g.numero) && colores.includes(g.color)
      if (globos.length < 3 || !globos.every(combinacionValida)) {
        return falta(nombre + ': incluye al menos tres globos con número y color válidos.')
      }
      const repaso = nombre === 'Repaso'
      if (repaso && !entre(globos.length, 6, 7)) falta(nombre + ': incluye seis o siete globos.')
      const ordenados = [...globos].sort((a, b) => a.x - b.x)
      let tamanoGrupo = 1
      for (let i = 1; i < ordenados.length; i += 1) {
        const separacion = ordenados[i].x - ordenados[i - 1].x
        if (separacion < SEPARACION_GLOBOS) {
          falta(nombre + ': separa ' + claveGlobo(ordenados[i - 1]) + ' y ' + claveGlobo(ordenados[i]) +
            ' por al menos ' + SEPARACION_GLOBOS + ' px en horizontal.')
        }
        tamanoGrupo = separacion < SEPARACION_GRUPOS ? tamanoGrupo + 1 : 1
        if (tamanoGrupo === 4) falta(nombre + ': deja al menos ' + SEPARACION_GRUPOS + ' px entre grupos de hasta tres globos.')
      }
      const claves = new Set(globos.map(claveGlobo))
      if (claves.size !== globos.length) falta(nombre + ': los globos deben tener combinaciones distintas.')
      if (!pedidos.length || !pedidos.every((p) => combinacionValida(p) && typeof p.espanol === 'boolean')) {
        return falta(nombre + ': revisa el número, el color y el idioma de cada pedido.')
      }
      const vistos = new Set()
      for (const pedido of pedidos) {
        const clave = claveGlobo(pedido)
        if (!claves.has(clave)) falta(nombre + ': falta el globo ' + clave + '.')
        if (vistos.has(clave)) falta(nombre + ': se repite el pedido ' + clave + '.')
        const opciones = globos.filter((g) => !vistos.has(claveGlobo(g)))
        const pedidoEnMundo = opciones.find((g) => claveGlobo(g) === clave)
        if (pedidoEnMundo) {
          const distractores = opciones.filter((g) => g !== pedidoEnMundo &&
            (g.numero === pedido.numero || g.color === pedido.color))
          const minimo = repaso ? 2 : 3
          if (distractores.length < minimo || !distractores.some((g) => Math.abs(g.x - pedidoEnMundo.x) >= SEPARACION_GRUPOS)) {
            falta(nombre + ': reparte por el recorrido ' + (repaso ? 'dos' : 'tres') +
              ' distractores que compartan número o color con ' + clave + '.')
          }
        }
        vistos.add(clave)
      }
      for (const globo of globos) {
        const clave = claveGlobo(globo)
        if (!entre(globo.x, mitadGlobo, ancho - mitadGlobo - brisa)) {
          falta(nombre + ': mueve ' + clave + ' dentro del mundo, también cuando sople la brisa.')
        }
        const arriba = FIN_FRANJA_KUSI + ALTO_GLOBO * ORIGEN_GLOBO_Y + FLOTACION
        const abajo = INICIO_FRANJA_CONTROLES - CORDON - COLA_CORDON - FLOTACION - 2
        if (!entre(globo.y, arriba, abajo)) {
          falta(nombre + ': mueve ' + clave + ' fuera de las franjas de Kusi y de los controles.')
        }
        if (lista(reto.cangrejos).some((c) => c &&
            (globoAlAlcanceDelCangrejo(globo, c, reto.brisa) ||
              (repaso && globo.x <= c.hasta && globo.x + brisa >= c.desde)))) {
          falta(nombre + ': mueve ' + clave + ' para que un salto en el tramo del cangrejo quede libre.')
        }
        const cruce = cruces.find((tramo) => globoAlAlcanceDelCruce(globo, tramo, reto.brisa))
        if (cruce) falta(nombre + ': mueve ' + clave + ' para que el salto sobre ' + cruce.nombre + ' quede libre.')
        if (!globoAlcanzable(globo, apoyos)) falta(nombre + ': falta un apoyo para alcanzar ' + clave + '.')
        if (repaso && meta && globo.x < meta.inicioRepaso + mitadGlobo) {
          falta(nombre + ': coloca ' + clave + ' en el tramo final del recorrido.')
        }
      }
    }

    validarRonda(reto, 'Pedidos')
    if (indice === 2) {
      if (!reto.repaso || lista(reto.repaso.pedidos).length !== 3 ||
          reto.repaso.pedidos.some((p) => p?.espanol !== false)) falta('Incluye tres pedidos de repaso solo en inglés.')
      if (reto.repaso) validarRonda(reto.repaso, 'Repaso')
    } else if (reto.repaso) falta('Deja el repaso para el último nivel.')
  })
  return { valido: errores.length === 0, errores }
}
