import { parteDePrenda, parteDeZona } from '../datos/partes.js'
export function evaluarPuesta(prenda, zona) {
  const parte = parteDePrenda(prenda)
  if (!parte) return { resultado:'no_es_ropa', correcto:false, parte:null }
  const correcto = parteDeZona(zona)?.id === parte.id
  return { resultado:correcto ? 'acierto' : 'otra_parte', correcto, parte:parte.id }
}
export function evaluarPedido(pedido, prenda, zona) {
  const puesta = evaluarPuesta(prenda,zona)
  const parte = parteDePrenda(prenda)
  const correcto = puesta.correcto && (pedido?.tipo === 'nombre' ? parte.id === pedido.parte : pedido?.tipo === 'funcion' && parte.grupo === pedido.grupo)
  return { ...puesta, resultado: puesta.correcto && !correcto ? 'otro_pedido' : puesta.resultado, correcto: !!correcto }
}
// La detención evita que cruzar de paso coloque una prenda.
export const crearDetencion = () => ({ zona:null, segundos:0, activada:false })
export function avanzarDetencion(estado, { zona, velocidad, segundos }) {
  if (!zona || velocidad >= 30) return { ...crearDetencion(), detectada:null }
  // Medio segundo quieto y menos de 30 px/s permiten una colocación deliberada.
  const tiempo = (estado.zona === zona ? estado.segundos : 0) + Math.max(0, segundos)
  const activada = estado.zona === zona && estado.activada
  const detectada = tiempo >= 0.5 && !activada ? zona : null
  return { zona, segundos:tiempo, activada:activada || !!detectada, detectada }
}
