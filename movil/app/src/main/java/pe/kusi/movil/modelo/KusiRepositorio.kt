package pe.kusi.movil.modelo

import android.content.SharedPreferences
import org.json.JSONObject

/**
 * El Model de MVVM: el ViewModel le pide aquí los datos y no sabe de dónde vienen.
 * Hoy la cuenta, los juegos, los logros y la tienda vienen de Django y Spring por internet ([AccesoApi]),
 * y el cuy que el niño armó está guardado en el celular. Si mañana los juegos también se guardan en el
 * celular (para jugar sin conexión), solo cambia este archivo: el ViewModel y las pantallas siguen igual.
 */
class KusiRepositorio(private val api: AccesoApi, private val preferenciasCuy: SharedPreferences) {
    /** Si es false, la sesión se olvida al cerrar la app (HU13). */
    var recordar: Boolean
        get() = api.recordar
        set(valor) { api.recordar = valor }

    // La cuenta (Django).
    fun sesion(): Cuenta? = api.sesion()
    fun ingresar(dni: String, contrasena: String, usarAqui: Boolean): Cuenta = api.ingresar(dni, contrasena, usarAqui)
    fun cambiarClave(actual: String, nueva: String, confirmacion: String): Cuenta = api.cambiar(actual, nueva, confirmacion)
    fun validarEstudiante(): Cuenta = api.validarEstudiante()
    fun salir() = api.salir()

    // Los juegos de la sección del estudiante y su avance (Spring).
    fun juegosDelEstudiante(): List<JuegoDisponible> = api.juegosDePrueba()
    fun marcarJuegoVisto(juegoId: String) = api.marcarJuegoVisto(juegoId)
    fun consultarAvanceJuego(juegoId: String): AvanceJuego? = api.consultarAvanceJuego(juegoId)
    fun guardarAvanceJuego(juegoId: String, punto: PuntoPausa): AvanceJuego = api.guardarAvanceJuego(juegoId, punto)
    fun guardarAvisoJuego(aviso: JSONObject): JSONObject = api.guardarAvisoJuego(aviso)

    // Los logros, las monedas y la tienda de «Mi cuy» (Spring).
    fun logros(): EstadoLogrosInfantil = api.logrosEstudiante()
    fun tienda(): EstadoTiendaInfantil = api.tiendaEstudiante()
    fun comprarPrenda(id: String): Long = api.comprarPrenda(id)
    fun guardarApariencia(pelaje: Int, accesorios: List<String>) = api.guardarApariencia(pelaje, accesorios)

    /** El cuy que el niño armó en el vestidor, como lo pide el juego (se guarda en este celular, por cuenta). */
    fun cuyParaElJuego(cuentaId: String): String = aparienciaGuardada(preferenciasCuy, cuentaId).paraElJuego
}
