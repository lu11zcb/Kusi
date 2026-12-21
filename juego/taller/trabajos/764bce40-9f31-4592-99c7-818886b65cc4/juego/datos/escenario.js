import { ANCHO, ALTO } from '#kit/reproductor/medidas.js'

export const PANTALLA = { ancho: ANCHO, alto: ALTO }

// Coordenadas medidas en el PNG original de 1672 × 941 y llevadas al lienzo.
const x = (pixel) => Math.round(pixel * ANCHO / 1672)
const y = (pixel) => Math.round(pixel * ALTO / 941)

export const ESCENARIO = {
  plataforma: { izquierda: x(810), derecha: ANCHO, fondo: y(615), frente: y(720) },
  escalones: { izquierda: x(644), derecha: x(852) },
  arco: { izquierda: x(1450), derecha: ANCHO },
  mar: { frente: y(782), caida: y(830) },
  tempano: { x: 230, y: 640, pies: 630, ancho: 210 },
  director: { x: 1150, y: 545, alto: 170 },
  coro: [
    { clave: 'figura-coro1-canta', x: 827, y: 548, alto: 135, pico: [[111, 194], [133, 218]] },
    { clave: 'figura-coro2-canta', x: 940, y: 548, alto: 115, pico: [[93, 283], [117, 306]] },
    { clave: 'figura-coro1-canta', x: 1045, y: 548, alto: 120, pico: [[111, 194], [133, 218]], volteado: true },
  ],
}
