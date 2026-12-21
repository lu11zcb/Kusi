import { partirHistoria } from '#kit/reproductor/logica/historia.js'
export function validarTraje(paquete) {
  const errores = []
  const texto = (v, campo, limite = Infinity) => {
    if (typeof v !== 'string' || !v.trim()) errores.push('Falta ' + campo + '.')
    else { if (v.length > limite) errores.push(campo + ' debe tener como máximo ' + limite + ' caracteres.'); if (/(^|[^a-záéíóúñ])(cuy|mal|perdiste)([^a-záéíóúñ]|$)/i.test(v)) errores.push(campo + ' contiene una palabra no permitida.') }
  }
  if (paquete?.formato !== 'kusi-paquete/0') errores.push('Falta el formato kusi-paquete/0.')
  if (paquete?.familia !== 'traje_inti') errores.push('Falta la familia traje_inti.')
  for (const campo of ['titulo','curso','meta','historia','consigna']) texto(paquete?.[campo],campo,campo === 'consigna' ? 90 : Infinity)
  // El separador del kit recorta a tres páginas; reconstruimos las páginas para detectar exceso.
  if (typeof paquete?.historia === 'string') {
    const frases = paquete.historia.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+/).filter(Boolean)
    const paginas = []
    for (const frase of frases) {
      const pagina = partirHistoria(frase)[0] ?? ''
      const ultima = paginas.length - 1
      if (ultima >= 0 && (paginas[ultima] + ' ' + pagina).length <= 110) paginas[ultima] += ' ' + pagina
      else paginas.push(pagina)
    }
    if (paginas.length < 1 || paginas.length > 3) errores.push('La historia necesita de una a tres páginas.')
  }
  if (paquete?.orientacion !== 'horizontal') errores.push('Falta la orientación horizontal.')
  texto(paquete?.cierre?.mensaje,'cierre.mensaje')
  if (!Array.isArray(paquete?.retos) || paquete.retos.length !== 3) errores.push('Se necesitan exactamente 3 retos.')
  else paquete.retos.forEach((reto,i) => { texto(reto?.id,'id del reto ' + (i+1)); if (reto?.nivel !== i+1) errores.push('Falta el nivel ' + (i+1) + '.'); texto(reto?.consigna,'consigna del reto ' + (i+1),90); if (!Array.isArray(reto?.ayudas) || reto.ayudas.length !== 2) errores.push('El reto ' + (i+1) + ' necesita 2 ayudas.'); else reto.ayudas.forEach((ayuda) => texto(ayuda,'ayuda del reto ' + (i+1),90)) })
  return { valido:errores.length === 0, errores }
}
