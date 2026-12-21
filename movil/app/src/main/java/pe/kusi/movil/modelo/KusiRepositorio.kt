package pe.kusi.movil.modelo

import android.content.SharedPreferences
import org.json.JSONObject

/**
 * El Model de MVVM: el ViewModel le pide aquí los datos y no sabe de dónde vienen.
 * Hoy la cuenta, los juegos, los logros y la tienda vienen de Django y Spring por internet ([AccesoApi]),
 * y el cuy que el niño armó está guardado en el celular. Si mañana los juegos también se guardan en el
 * celular (para jugar sin conexión), solo cambia este archivo: el ViewModel y las pantallas siguen igual.
 */
class KusiRepositorio(
    // Las direcciones con que se compiló el APK: valen mientras Firebase no diga otras.
    private val compiladas: DireccionesServidor,
    private val almacen: AlmacenSesion?,
    private val preferenciasCuy: SharedPreferences,
    // Firebase (Remote Config); null en las pruebas.
    private val leerRemotas: (() -> DireccionesRemotas?)? = null,
) {
    /** Dónde están ahora el servidor y el juego. */
    @Volatile var direcciones = compiladas
        private set

    @Volatile private var api = AccesoApi(compiladas.django, compiladas.edu, almacen)

    /** Si es false, la sesión se olvida al cerrar la app (HU13). */
    var recordar: Boolean
        get() = api.recordar
        set(valor) { api.recordar = valor }

    /**
     * Pregunta a Firebase si el servidor cambió de dirección (el túnel se reinició). Si cambió, las próximas consultas
     * van a la nueva. La sesión recordada se guarda en el celular, así que el niño no tiene que volver a entrar.
     */
    fun actualizarDirecciones() {
        val nuevas = compiladas.conRemotas(leerRemotas?.invoke() ?: return)
        if (nuevas == direcciones) return
        val recordarAntes = api.recordar
        direcciones = nuevas
        api = AccesoApi(nuevas.django, nuevas.edu, almacen).also { it.recordar = recordarAntes }
    }

    // La cuenta (Django).
    fun sesion(): Cuenta? = api.sesion()
    fun ingresar(dni: String, contrasena: String, usarAqui: Boolean): Cuenta = api.ingresar(dni, contrasena, usarAqui)
    fun cambiarClave(actual: String, nueva: String, confirmacion: String): Cuenta = api.cambiar(actual, nueva, confirmacion)
    fun validarEstudiante(): Cuenta = api.validarEstudiante()
    fun salir() = api.salir()

    // Los juegos de la sección del estudiante y su avance (Spring).
    fun juegosDelEstudiante(): List<JuegoDisponible> = api.juegosDePrueba()
    fun registrarNotificaciones(token: String?) = api.registrarNotificaciones(token)
    fun juegoAsignado(id: String) = api.juegoAsignado(id)
    fun marcarJuegoVisto(juegoId: String) = api.marcarJuegoVisto(juegoId)
    fun consultarAvanceJuego(juegoId: String): AvanceJuego? = api.consultarAvanceJuego(juegoId)
    fun guardarAvanceJuego(juegoId: String, punto: PuntoPausa): AvanceJuego = api.guardarAvanceJuego(juegoId, punto)
    fun guardarAvisoJuego(aviso: JSONObject): JSONObject = api.guardarAvisoJuego(aviso)

    // Los logros, las monedas y la tienda de «Mi cuy» (Spring).
    fun logros(): EstadoLogrosInfantil = api.logrosEstudiante()
    fun tienda(): EstadoTiendaInfantil = api.tiendaEstudiante()
    fun comprarPrenda(id: String): Long = api.comprarPrenda(id)
    fun guardarApariencia(pelaje: Int, accesorios: List<String>) = api.guardarApariencia(pelaje, accesorios)

    fun sonidoLocal(cuenta: String): PreferenciaSonido = PreferenciaSonido(
        preferenciasCuy.getBoolean("sonido_silenciado_" + cuenta, false),
        preferenciasCuy.getInt("sonido_volumen_" + cuenta, 50),
    )

    fun guardarSonidoLocal(cuenta: String, sonido: PreferenciaSonido, pendiente: Boolean) {
        preferenciasCuy.edit()
            .putBoolean("sonido_silenciado_" + cuenta, sonido.silenciado)
            .putInt("sonido_volumen_" + cuenta, sonido.volumen)
            .putBoolean("sonido_pendiente_" + cuenta, pendiente)
            .apply()
    }

    fun sonidoPendiente(cuenta: String): Boolean = preferenciasCuy.getBoolean("sonido_pendiente_" + cuenta, false)
    fun leerSonido(): PreferenciaSonido = api.leerSonido()
    fun guardarSonido(sonido: PreferenciaSonido): PreferenciaSonido = api.guardarSonido(sonido)

    /** El cuy que el niño armó en el vestidor, como lo pide el juego (se guarda en este celular, por cuenta). */
    fun cuyParaElJuego(cuentaId: String): String = aparienciaGuardada(preferenciasCuy, cuentaId).paraElJuego
}
