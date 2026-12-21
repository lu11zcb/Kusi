import { EscenaVocalesHielo } from './escenas/EscenaVocalesHielo.js'
import { validarVocales } from './datos/validarVocales.js'

export default {
  familia: 'vocales_hielo',
  nombre: 'Las vocales congeladas',
  escena: EscenaVocalesHielo,
  validar: validarVocales,
  usaMicrofono: true,
  piezas: [
    'fondo-antartida', 'fondo-cuento-1', 'fondo-cuento-2', 'fondo-cuento-3',
    'figura-director-dirige', 'figura-director-celebra',
    'figura-coro1-canta', 'figura-coro2-canta', 'criatura-lobito', 'figura-lobito-estornuda',
    'criatura-pollito', 'ballena', 'barco-expedicion', 'estacion-antartica',
    'bola-nieve', 'trozo-hielo-1', 'trozo-hielo-2', 'trozo-hielo-3',
    'figura-foca-aplaude', 'figura-coro1-aletea', 'figura-coro2-aletea', 'figura-pollito-zambulle',
    'boca-a', 'boca-e', 'boca-i', 'boca-o', 'boca-u',
    'bloque-hielo', 'tempano', 'nota-hielo', 'ancla', 'estrella', 'isla-hielo', 'ola',
  ],
}
