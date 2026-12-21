package pe.kusi.movil.viewmodel

import pe.kusi.movil.BuildConfig
import pe.kusi.movil.modelo.EstadoBibliotecaInfantil
import pe.kusi.movil.modelo.EstadoCierreInfantil
import pe.kusi.movil.modelo.EstadoEntradaKusi
import pe.kusi.movil.modelo.EstadoLogrosInfantil
import pe.kusi.movil.modelo.EstadoTiendaInfantil
import pe.kusi.movil.modelo.PreferenciaSonido

/**
 * Todo lo que dibuja la app en un solo lugar. El [AccesoViewModel] es su única fuente de verdad: lo publica
 * en un StateFlow y la vista lo lee con collectAsState(). La vista nunca lo cambia; le avisa al ViewModel.
 */
data class EstadoKusi(
    // La cuenta y la pantalla de ingreso (si está ocupado, el mensaje, si la cuenta está abierta en otro celular…).
    val entrada: EstadoEntradaKusi = EstadoEntradaKusi(null, iniciando = true),
    // Solo los juegos «listos» de la sección del estudiante. Sin juegos, la pantalla
    // dice «Tu profe te avisará» y ofrece buscar de nuevo: no hay un juego de ejemplo.
    val biblioteca: EstadoBibliotecaInfantil = EstadoBibliotecaInfantil(),
    val cierre: EstadoCierreInfantil = EstadoCierreInfantil(),
    // Los logros y la tienda se guardan con el id de su cuenta: otra cuenta nunca ve un saldo ajeno.
    val logrosDeCuenta: Pair<String, EstadoLogrosInfantil>? = null,
    val tiendaDeCuenta: Pair<String, EstadoTiendaInfantil>? = null,
    // Dónde está el servidor del juego: la compilada o la que dijo Firebase si el túnel cambió de dirección.
    val direccionJuego: String = BuildConfig.JUEGO_URL,
    val sonido: PreferenciaSonido = PreferenciaSonido(),
) {
    val logros: EstadoLogrosInfantil
        get() = logrosDeCuenta?.takeIf { it.first == entrada.cuenta?.id }?.second ?: EstadoLogrosInfantil()
    val tienda: EstadoTiendaInfantil
        get() = tiendaDeCuenta?.takeIf { it.first == entrada.cuenta?.id }?.second ?: EstadoTiendaInfantil()
}
