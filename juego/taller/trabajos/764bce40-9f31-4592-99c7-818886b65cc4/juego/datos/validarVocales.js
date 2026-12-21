import { partirHistoria } from '#kit/reproductor/logica/historia.js'

const PALABRAS_PROHIBIDAS = /\b(?:cu[y]|mal|perdiste)\b/iu
const NOMBRE_DE_LA_GUIA = /\bKusi\b/iu

export function validarVocales(paquete) {
  const errores = []
  if (!paquete || typeof paquete !== 'object' || Array.isArray(paquete)) {
    return { valido: false, errores: ['Falta el guion del juego.'] }
  }

  function texto(valor, campo, comoGuia = false) {
    if (typeof valor !== 'string' || !valor.trim()) {
      errores.push('Falta texto en ' + campo + '.')
      return false
    }
    if (PALABRAS_PROHIBIDAS.test(valor)) errores.push('Usa palabras amables en ' + campo + '.')
    if (comoGuia && NOMBRE_DE_LA_GUIA.test(valor)) errores.push('Escribe ' + campo + ' en primera persona.')
    return true
  }

  function instruccion(valor, campo) {
    if (texto(valor, campo, true) && valor.length > 90) {
      errores.push('Acorta ' + campo + ' a 90 caracteres o menos.')
    }
  }

  if (paquete.formato !== 'kusi-paquete/0') errores.push('El formato debe ser kusi-paquete/0.')
  if (paquete.familia !== 'vocales_hielo') errores.push('La familia debe ser vocales_hielo.')
  if (paquete.orientacion !== 'horizontal') errores.push('La orientación debe ser horizontal.')
  texto(paquete.titulo, 'el título')
  texto(paquete.curso, 'el curso')
  texto(paquete.meta, 'la meta')
  if (texto(paquete.historia, 'la historia')) {
    const paginas = partirHistoria(paquete.historia)
    // El kit limita las páginas. Comprueba que el límite no oculte parte del cuento.
    if (!paginas.length || paginas.join(' ') !== paquete.historia.replace(/\s+/g, ' ').trim()) {
      errores.push('Escribe la historia completa en una a tres páginas cortas.')
    }
  }
  instruccion(paquete.consigna, 'la consigna')
  texto(paquete.cierre?.mensaje, 'el mensaje de cierre', true)

  if (!Array.isArray(paquete.retos) || paquete.retos.length !== 3) {
    errores.push('El guion debe tener exactamente tres retos.')
  } else {
    const ids = new Set()
    for (const [indice, reto] of paquete.retos.entries()) {
      const campo = 'el reto ' + (indice + 1)
      if (texto(reto?.id, 'el id de ' + campo)) {
        if (ids.has(reto.id)) errores.push('El id de ' + campo + ' está repetido.')
        ids.add(reto.id)
      }
      if (reto?.nivel !== indice + 1) errores.push('El nivel de ' + campo + ' debe ser ' + (indice + 1) + '.')
      instruccion(reto?.consigna, 'la consigna de ' + campo)
      if (!Array.isArray(reto?.ayudas) || reto.ayudas.length !== 2) {
        errores.push('Escribe exactamente dos ayudas para ' + campo + '.')
      } else {
        reto.ayudas.forEach((ayuda, numero) => instruccion(ayuda, 'la ayuda ' + (numero + 1) + ' de ' + campo))
      }
    }
  }
  return { valido: errores.length === 0, errores }
}
