import { EscenaGlobosIsla } from './escenas/EscenaGlobosIsla.js'
import { validarGlobosIsla } from './datos/validarGlobosIsla.js'

export default {
  familia: 'globos_isla', musica: 'agua',
  nombre: 'Isla de los Globos Numéricos',
  escena: EscenaGlobosIsla,
  validar: validarGlobosIsla,
  piezas: [
    'fondo-isla', 'fondo-cuento-1', 'fondo-cuento-2', 'globo', 'palmera', 'roca-playa',
    'criatura-cangrejo', 'figura-loro-espera', 'figura-loro-celebra', 'barco-expedicion', 'ancla', 'barril', 'baul', 'ola',
  ],
}
