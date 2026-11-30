package pe.kusi.movil

import android.app.Application
import androidx.compose.runtime.*
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class AccesoViewModel(aplicacion: Application) : AndroidViewModel(aplicacion) {
    // HU13: la sesión se recuerda en el celular hasta cerrar sesión o que caduque.
    private val api = AccesoApi(BuildConfig.DJANGO_URL, BuildConfig.EDU_URL, AlmacenPreferencias(aplicacion))
    // Solo los juegos «listos» de la sección del estudiante. Sin juegos, la pantalla
    // dice «Tu profe te avisará» y ofrece buscar de nuevo: no hay un juego de ejemplo.
    var biblioteca by mutableStateOf(EstadoBibliotecaInfantil()); private set
    var cierre by mutableStateOf(EstadoCierreInfantil()); private set
    private var logrosDeCuenta by mutableStateOf<Pair<String, EstadoLogrosInfantil>?>(null)
    private var consultaLogros: Job? = null
    val logros: EstadoLogrosInfantil
        get() = logrosDeCuenta?.takeIf { it.first == cuenta?.id }?.second ?: EstadoLogrosInfantil()
    // La tienda también se guarda con el id de su cuenta: otra cuenta nunca ve un saldo ajeno.
    private var tiendaDeCuenta by mutableStateOf<Pair<String, EstadoTiendaInfantil>?>(null)
    val tienda: EstadoTiendaInfantil
        get() = tiendaDeCuenta?.takeIf { it.first == cuenta?.id }?.second ?: EstadoTiendaInfantil()
    private val registroJuego = RegistroAvisosJuego()
    private var propietarioBiblioteca: String? = null
    private var partidaActual: String? = null
    private var juegoActual: String? = null
    var cuenta by mutableStateOf<Cuenta?>(null); private set
    var ocupado by mutableStateOf(false); private set
    var mensaje by mutableStateOf<String?>(null); private set
    var validado by mutableStateOf(false); private set
    var iniciando by mutableStateOf(true); private set
    // Cuántas veces Django dijo que la cuenta ya está abierta en otro celular: cada vez, la pantalla de ingreso pregunta.
    var cuentaEnUso by mutableIntStateOf(0); private set
    // Solo en memoria mientras se activa la cuenta: nunca preferencias o SavedState.
    private var claveTemporal = ""
    val claveTemporalDisponible get() = claveTemporal.isNotEmpty()
    init { ejecutar {
        try {
            cuenta = api.sesion(); validado = false
            if (cuenta?.temporal == false && cuenta?.roles?.contains("estudiante") == true) {
                api.validarEstudiante(); validado = true
            }
        } finally { iniciando = false }
    } }
    private fun ejecutar(tarea: () -> Unit) {
        if (ocupado) return
        ocupado = true; mensaje = null
        viewModelScope.launch {
            try { withContext(Dispatchers.IO) { tarea() } }
            catch (fallo: FalloAcceso) {
                mensaje = fallo.message
                if (fallo.estado == 401) { cuenta = null; validado = false; claveTemporal = "" }
                if (fallo.estado == 403) validado = false
            }
            catch (_: Exception) { mensaje = "No se pudo completar la operación. Vuelve a intentarlo." }
            finally {
                ocupado = false
                val id = cuenta?.id
                // Al volver a primer plano se consulta de nuevo aunque sea la misma
                // cuenta: el docente pudo asignar una actividad mientras la app dormía.
                if (validado && id != null) cargarBiblioteca()
                if (validado && id != null && logrosDeCuenta?.first == id) cargarLogros()
                if (id == null) {
                    consultaLogros?.cancel()
                    logrosDeCuenta = null
                    tiendaDeCuenta = null
                }
                if (id == null) { propietarioBiblioteca = null; biblioteca = EstadoBibliotecaInfantil(); registroJuego.limpiar(); partidaActual = null; juegoActual = null; cierre = EstadoCierreInfantil() }
            }
        }
    }
    fun ingresar(dni: String, contrasena: String, recordar: Boolean, usarAqui: Boolean = false) = ejecutar {
        claveTemporal = ""
        api.recordar = recordar
        cuenta = try { api.ingresar(dni, contrasena, usarAqui) } catch (fallo: FalloAcceso) {
            if (fallo.estado != 409) throw fallo
            cuentaEnUso++
            return@ejecutar
        }
        validado = false
        if (cuenta?.temporal == true) claveTemporal = contrasena
        if (cuenta?.temporal == false && cuenta?.roles?.contains("estudiante") == true) {
            api.validarEstudiante(); validado = true
        }
    }
    fun cambiar(actual: String, nueva: String, confirmacion: String) = ejecutar {
        cuenta = api.cambiar(actual.ifEmpty { claveTemporal }, nueva, confirmacion); validado = false
        claveTemporal = ""
        if (cuenta?.roles?.contains("estudiante") == true) { api.validarEstudiante(); validado = true }
    }
    fun comprobar() = ejecutar {
        cuenta = api.sesion()
        if (cuenta == null) throw FalloAcceso(401, "La sesión caducó. Vuelve a ingresar.")
        api.validarEstudiante(); validado = true
    }
    // El celular también deja de mostrar la cuenta si la salida falla por red.
    fun salir() = ejecutar { try { api.salir() } finally { cuenta = null; validado = false; claveTemporal = "" } }
    fun cargarBiblioteca() {
        if (!validado || biblioteca.cargando) return
        val propietario = cuenta?.id ?: return
        propietarioBiblioteca = propietario
        biblioteca = biblioteca.copy(cargando = true, error = null)
        viewModelScope.launch {
            try {
                val juegos = withContext(Dispatchers.IO) { api.juegosDePrueba() }
                if (cuenta?.id != propietario) return@launch
                val pausasConocidas = biblioteca.aventuras.filter { it.enPausa }.map { it.id }.toSet()
                val pausas = juegos.map { juego ->
                    async(Dispatchers.IO) {
                        val guardada = try {
                            cuenta?.id == propietario && api.consultarAvanceJuego(juego.id) != null
                        } catch (cancelada: CancellationException) {
                            throw cancelada
                        } catch (_: Exception) {
                            juego.id in pausasConocidas
                        }
                        juego.id to guardada
                    }
                }.awaitAll().toMap()
                if (cuenta?.id == propietario) biblioteca = EstadoBibliotecaInfantil(juegos.map {
                    val presentacion = presentacionJuego(it)
                    AventuraInfantil(it.id, presentacion.titulo, presentacion.curso,
                        presentacion.mision, presentacion.consigna, paquete = it.paquete,
                        icono = iconoCursoInfantil(presentacion.curso, presentacion.clasificacion), nuevo = it.nuevo,
                        enPausa = pausas[it.id] == true, portadaUrl = portadaDelJuego(BuildConfig.JUEGO_URL, it.paquete))
                })
            } catch (cancelada: CancellationException) {
                throw cancelada
            } catch (_: Exception) {
                if (cuenta?.id == propietario) biblioteca = EstadoBibliotecaInfantil(error = "No se pudieron cargar los juegos de tu clase. Vuelve a intentarlo.")
            }
        }
    }

    fun cargarLogros() {
        if (!validado) return
        val propietario = cuenta?.id ?: return
        if (logros.cargando) return
        consultaLogros?.cancel()
        logrosDeCuenta = propietario to logros.copy(cargando = true, error = null)
        consultaLogros = viewModelScope.launch {
            try {
                val nuevos = withContext(Dispatchers.IO) { api.logrosEstudiante() }
                if (cuenta?.id == propietario) logrosDeCuenta = propietario to nuevos
            } catch (cancelada: CancellationException) {
                throw cancelada
            } catch (_: Exception) {
                if (cuenta?.id == propietario) logrosDeCuenta = propietario to logros.copy(
                    cargando = false, error = "No pudimos actualizar tus logros.",
                )
            }
        }
    }

    // El último cuy que Spring confirmó por cuenta: si no cambió, no se vuelve a enviar.
    private var cuyGuardado: Pair<String, String>? = null

    fun guardarCuy(pelaje: Int, accesorios: List<String>) {
        if (!validado) return
        val propietario = cuenta?.id ?: return
        val firma = pelaje.toString() + ":" + accesorios.joinToString(",")
        if (cuyGuardado == propietario to firma) return
        viewModelScope.launch {
            try {
                withContext(Dispatchers.IO) { if (cuenta?.id == propietario) api.guardarApariencia(pelaje, accesorios) }
                cuyGuardado = propietario to firma
            } catch (cancelada: CancellationException) {
                throw cancelada
            } catch (_: Exception) { /* Se vuelve a intentar la próxima vez que se abra la app o cambie el cuy. */ }
        }
    }

    fun cargarTienda() {
        if (!validado) return
        val propietario = cuenta?.id ?: return
        if (tienda.cargando || tienda.comprando != null) return
        tiendaDeCuenta = propietario to tienda.copy(cargando = true, error = null)
        viewModelScope.launch {
            try {
                val nueva = withContext(Dispatchers.IO) { api.tiendaEstudiante() }
                if (cuenta?.id == propietario) tiendaDeCuenta = propietario to nueva
            } catch (cancelada: CancellationException) {
                throw cancelada
            } catch (_: Exception) {
                if (cuenta?.id == propietario) tiendaDeCuenta = propietario to tienda.copy(
                    cargando = false, error = "No pudimos ver tus monedas. Vuelve a intentarlo.",
                )
            }
        }
    }

    fun comprarPrenda(id: String) {
        if (!validado) return
        val propietario = cuenta?.id ?: return
        if (tienda.cargando || tienda.comprando != null) return
        tiendaDeCuenta = propietario to tienda.copy(comprando = id, error = null)
        viewModelScope.launch {
            try {
                val saldo = withContext(Dispatchers.IO) { api.comprarPrenda(id) }
                if (cuenta?.id == propietario) tiendaDeCuenta = propietario to tienda.copy(saldo = saldo, comprando = null,
                    prendas = tienda.prendas.map { if (it.id == id) it.copy(comprada = true) else it })
            } catch (cancelada: CancellationException) {
                throw cancelada
            } catch (fallo: FalloAcceso) {
                if (cuenta?.id == propietario) {
                    tiendaDeCuenta = propietario to tienda.copy(comprando = null,
                        error = fallo.message ?: "No se pudo completar la compra. Vuelve a intentarlo.")
                    // 409: no alcanzó o ya era suya. Se vuelve a consultar para mostrar el saldo real.
                    if (fallo.estado == 409) cargarTienda()
                }
            } catch (_: Exception) {
                if (cuenta?.id == propietario) tiendaDeCuenta = propietario to tienda.copy(comprando = null,
                    error = "No se pudo completar la compra. Vuelve a intentarlo.")
            }
        }
    }

    fun marcarAventuraVista(aventura: AventuraInfantil) {
        if (!aventura.nuevo) return
        val propietario = cuenta?.id ?: return
        viewModelScope.launch {
            try {
                withContext(Dispatchers.IO) { if (cuenta?.id == propietario) api.marcarJuegoVisto(aventura.id) }
                if (cuenta?.id == propietario) biblioteca = biblioteca.copy(aventuras = biblioteca.aventuras.map {
                    if (it.id == aventura.id) it.copy(nuevo = false) else it
                })
            } catch (_: Exception) { /* Conserva «Nueva» hasta confirmar la apertura. */ }
        }
    }

    suspend fun prepararJuego(aventura: AventuraInfantil): InicioJuego {
        val propietario = cuenta?.id ?: throw IllegalStateException("Debes volver a ingresar.")
        val avance = withContext(Dispatchers.IO) { api.consultarAvanceJuego(aventura.id) }
        check(cuenta?.id == propietario) { "La sesión de esta partida cambió." }
        return if (avance == null) InicioJuego(aventura) else InicioJuego(
            aventura.copy(id = avance.juegoId, paquete = avance.paquete), avance.nivel, avance.partida)
    }

    suspend fun guardarPausaJuego(juegoId: String, punto: PuntoPausa) {
        val propietario = cuenta?.id ?: throw IllegalStateException("Debes volver a ingresar.")
        withContext(Dispatchers.IO) {
            registroJuego.vaciar { aviso ->
                check(cuenta?.id == propietario) { "La sesión de esta partida cambió." }
                api.guardarAvisoJuego(aviso)
            }
            check(registroJuego.cantidadPendientes() == 0) { "Todavía falta confirmar tu avance." }
            check(cuenta?.id == propietario) { "La sesión de esta partida cambió." }
            api.guardarAvanceJuego(juegoId, punto)
        }
        if (cuenta?.id == propietario) mostrarPausa(juegoId, true)
    }

    private fun mostrarPausa(juegoId: String, guardada: Boolean) {
        biblioteca = biblioteca.copy(aventuras = biblioteca.aventuras.map {
            if (it.id == juegoId) it.copy(enPausa = guardada) else it
        })
    }

    fun registrarAvisoJuego(juegoId: String, recibido: org.json.JSONObject) {
        if (!validado) return
        val aviso = avisoDelJuego(recibido, juegoId)
        val partida = aviso.optString("partida")
        if (partidaActual != partida) { partidaActual = partida; juegoActual = juegoId; cierre = EstadoCierreInfantil() }
        registroJuego.agregar(aviso)
        if (aviso.optString("tipo") == "fin") cierre = cierre.copy(total = aviso.optInt("niveles", 3))
        reenviarAvisosJuego()
    }

    fun reenviarAvisosJuego() {
        val propietario = cuenta?.id ?: return
        cierre = cierre.copy(guardando = true, error = null, guardado = false)
        viewModelScope.launch {
            try {
                val resumen = withContext(Dispatchers.IO) { registroJuego.vaciar { aviso ->
                    // Un trabajo pendiente nunca usa las cookies de otra cuenta.
                    if (cuenta?.id != propietario) throw IllegalStateException("La sesión de esta partida cambió.")
                    api.guardarAvisoJuego(aviso)
                } }
                if (cuenta?.id == propietario && resumen != null && resumen.optString("partida") == partidaActual) {
                    cierre = cierre.copy(completados = resumen.optInt("niveles_completados"), guardando = registroJuego.cantidadPendientes() > 0,
                        guardado = resumen.optBoolean("termino") && registroJuego.cantidadPendientes() == 0,
                        puntos = if (resumen.has("puntos")) resumen.optInt("puntos").coerceIn(0, 20) else null,
                        monedas = if (resumen.has("monedas_ganadas")) resumen.optInt("monedas_ganadas").coerceAtLeast(0) else null)
                    if (cierre.guardado) juegoActual?.let { mostrarPausa(it, false) }
                    // Las monedas ganadas ya están en Spring: si la tienda se había abierto, se actualiza el saldo.
                    if (cierre.guardado && tiendaDeCuenta?.first == propietario) cargarTienda()
                }
            } catch (_: Exception) {
                if (cuenta?.id == propietario) cierre = cierre.copy(guardando = false, error = "Quedó avance por guardar. Puedes volver a enviarlo.", guardado = false)
            }
        }
    }
    override fun onCleared() { claveTemporal = ""; super.onCleared() }
}
