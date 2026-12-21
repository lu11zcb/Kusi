package pe.kusi.movil.viewmodel

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import pe.kusi.movil.BuildConfig
import pe.kusi.movil.modelo.AventuraInfantil
import pe.kusi.movil.modelo.Cuenta
import pe.kusi.movil.modelo.DireccionesServidor
import pe.kusi.movil.modelo.EstadoBibliotecaInfantil
import pe.kusi.movil.modelo.EstadoCierreInfantil
import pe.kusi.movil.modelo.EstadoEntradaKusi
import pe.kusi.movil.modelo.EstadoLogrosInfantil
import pe.kusi.movil.modelo.EstadoTiendaInfantil
import pe.kusi.movil.modelo.FalloAcceso
import pe.kusi.movil.modelo.InicioJuego
import pe.kusi.movil.modelo.KusiRepositorio
import pe.kusi.movil.modelo.PuntoPausa
import pe.kusi.movil.modelo.PreferenciaSonido
import pe.kusi.movil.modelo.RegistroAvisosJuego
import pe.kusi.movil.modelo.avisoDelJuego
import pe.kusi.movil.modelo.iconoCursoInfantil
import pe.kusi.movil.modelo.local.AlmacenPreferencias
import pe.kusi.movil.modelo.portadaDelJuego
import pe.kusi.movil.modelo.remoto.MensajeriaKusi
import pe.kusi.movil.modelo.presentacionJuego
import pe.kusi.movil.modelo.remoto.ConfiguracionRemota

/**
 * El ViewModel de MVVM: guarda el estado de la app y decide qué hacer cuando el niño toca algo.
 * Pide los datos al [KusiRepositorio] (el Model) y publica lo que se dibuja en [estado]. Sobrevive a la
 * rotación del celular, así que el estado no se pierde al girarlo.
 */
class AccesoViewModel(aplicacion: Application) : AndroidViewModel(aplicacion) {
    // HU13: la sesión se recuerda en el celular hasta cerrar sesión o que caduque. Las direcciones del servidor son
    // las compiladas hasta que Firebase diga otras (el túnel cambió de dirección).
    private val repositorio = KusiRepositorio(
        DireccionesServidor(BuildConfig.DJANGO_URL, BuildConfig.EDU_URL, BuildConfig.JUEGO_URL),
        AlmacenPreferencias(aplicacion),
        aplicacion.getSharedPreferences("kusi_mi_cuy", Context.MODE_PRIVATE),
        ConfiguracionRemota(aplicacion)::leer,
    )

    // El estado vive en un StateFlow: la vista lo observa con collectAsState() y se vuelve a dibujar cuando cambia.
    private val _estado = MutableStateFlow(EstadoKusi())
    val estado: StateFlow<EstadoKusi> = _estado.asStateFlow()

    // Atajos para leer y cambiar cada parte del estado: cada cambio publica un EstadoKusi nuevo.
    private fun cambiarEntrada(cambio: (EstadoEntradaKusi) -> EstadoEntradaKusi) =
        _estado.update { it.copy(entrada = cambio(it.entrada)) }
    private var cuenta: Cuenta?
        get() = _estado.value.entrada.cuenta
        set(valor) {
            _estado.update { anterior ->
                anterior.copy(entrada = anterior.entrada.copy(cuenta = valor),
                    sonido = if (valor?.id == anterior.entrada.cuenta?.id) anterior.sonido
                    else repositorio.sonidoLocal(valor?.id ?: SIN_CUENTA))
            }
        }
    private var ocupado: Boolean
        get() = _estado.value.entrada.ocupado
        set(valor) = cambiarEntrada { it.copy(ocupado = valor) }
    private var mensaje: String?
        get() = _estado.value.entrada.mensaje
        set(valor) = cambiarEntrada { it.copy(mensaje = valor) }
    private var validado: Boolean
        get() = _estado.value.entrada.validado
        set(valor) = cambiarEntrada { it.copy(validado = valor) }
    private var iniciando: Boolean
        get() = _estado.value.entrada.iniciando
        set(valor) = cambiarEntrada { it.copy(iniciando = valor) }
    // Cuántas veces Django dijo que la cuenta ya está abierta en otro celular: cada vez, la pantalla de ingreso pregunta.
    private var cuentaEnUso: Int
        get() = _estado.value.entrada.cuentaEnUso
        set(valor) = cambiarEntrada { it.copy(cuentaEnUso = valor) }
    private var biblioteca: EstadoBibliotecaInfantil
        get() = _estado.value.biblioteca
        set(valor) = _estado.update { it.copy(biblioteca = valor) }
    private var cierre: EstadoCierreInfantil
        get() = _estado.value.cierre
        set(valor) = _estado.update { it.copy(cierre = valor) }
    private var logrosDeCuenta: Pair<String, EstadoLogrosInfantil>?
        get() = _estado.value.logrosDeCuenta
        set(valor) = _estado.update { it.copy(logrosDeCuenta = valor) }
    private var tiendaDeCuenta: Pair<String, EstadoTiendaInfantil>?
        get() = _estado.value.tiendaDeCuenta
        set(valor) = _estado.update { it.copy(tiendaDeCuenta = valor) }
    private val logros: EstadoLogrosInfantil get() = _estado.value.logros
    private val tienda: EstadoTiendaInfantil get() = _estado.value.tienda

    private var consultaLogros: Job? = null
    private val turnoSonido = Mutex()
    private companion object { const val SIN_CUENTA = "sin_cuenta" }
    private val registroJuego = RegistroAvisosJuego()
    private var propietarioBiblioteca: String? = null
    private var partidaActual: String? = null
    private var juegoActual: String? = null
    // Solo en memoria mientras se activa la cuenta: nunca preferencias o SavedState.
    private var claveTemporal = ""
        set(valor) {
            field = valor
            cambiarEntrada { it.copy(claveTemporalDisponible = valor.isNotEmpty()) }
        }

    /** El cuy que el niño armó en el vestidor, para que juegue con él. */
    fun cuyParaElJuego(): String? = cuenta?.id?.let(repositorio::cuyParaElJuego)

    // Antes de hablar con el servidor se pregunta su dirección: al abrir la app y al volver a ella.
    private fun leerDirecciones() {
        repositorio.actualizarDirecciones()
        _estado.update { it.copy(direccionJuego = repositorio.direcciones.juego) }
    }

    init { ejecutar {
        try {
            _estado.update { it.copy(sonido = repositorio.sonidoLocal(SIN_CUENTA)) }
            leerDirecciones()
            cuenta = repositorio.sesion(); validado = false
            if (cuenta?.temporal == false && cuenta?.roles?.contains("estudiante") == true) {
                repositorio.validarEstudiante(); validado = true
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
                if (fallo.estado == 401) {
                    MensajeriaKusi.desactivarLocal(getApplication())
                    cuenta = null; validado = false; claveTemporal = ""
                }
                if (fallo.estado == 403) validado = false
            }
            catch (_: Exception) { mensaje = "No se pudo completar la operación. Vuelve a intentarlo." }
            finally {
                ocupado = false
                val id = cuenta?.id
                // Al volver a primer plano se consulta de nuevo aunque sea la misma
                // cuenta: el docente pudo asignar una actividad mientras la app dormía.
                if (validado && id != null) cargarBiblioteca()
                if (validado && id != null) sincronizarSonido(id)
                if (validado && id != null) sincronizarNotificaciones()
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
        repositorio.recordar = recordar
        cuenta = try { repositorio.ingresar(dni, contrasena, usarAqui) } catch (fallo: FalloAcceso) {
            if (fallo.estado != 409) throw fallo
            cuentaEnUso++
            return@ejecutar
        }
        validado = false
        if (cuenta?.temporal == true) claveTemporal = contrasena
        if (cuenta?.temporal == false && cuenta?.roles?.contains("estudiante") == true) {
            repositorio.validarEstudiante(); validado = true
        }
    }
    fun cambiar(actual: String, nueva: String, confirmacion: String) = ejecutar {
        cuenta = repositorio.cambiarClave(actual.ifEmpty { claveTemporal }, nueva, confirmacion); validado = false
        claveTemporal = ""
        if (cuenta?.roles?.contains("estudiante") == true) { repositorio.validarEstudiante(); validado = true }
    }
    fun comprobar() = ejecutar {
        leerDirecciones()
        cuenta = repositorio.sesion()
        if (cuenta == null) throw FalloAcceso(401, "La sesión caducó. Vuelve a ingresar.")
        repositorio.validarEstudiante(); validado = true
    }
    // El celular también deja de mostrar la cuenta si la salida falla por red.
    fun salir() = ejecutar {
        sincronizacionNotificaciones?.cancel()
        MensajeriaKusi.desactivarLocal(getApplication())
        try {
            try { repositorio.registrarNotificaciones(null) } catch (_: FalloAcceso) { }
            repositorio.salir()
        } finally {
            cuenta = null; validado = false; claveTemporal = ""
        }
    }

    private var sincronizacionNotificaciones: Job? = null

    fun sincronizarNotificaciones() {
        val propietario = cuenta?.id ?: return
        if (!validado || sincronizacionNotificaciones?.isActive == true) return
        sincronizacionNotificaciones = viewModelScope.launch(Dispatchers.IO) {
            if (validado && cuenta?.id == propietario) {
                try { MensajeriaKusi.sincronizar(getApplication(), repositorio) }
                catch (_: Exception) { /* Se vuelve a intentar al regresar a la app. */ }
            }
        }
    }

    suspend fun abrirNotificacion(id: String): AventuraInfantil? {
        val propietario = cuenta?.id ?: return null
        if (!validado) return null
        return withContext(Dispatchers.IO) {
            val juego = repositorio.juegoAsignado(id)
            if (cuenta?.id != propietario) return@withContext null
            val presentacion = presentacionJuego(juego)
            AventuraInfantil(juego.id, presentacion.titulo, presentacion.curso, presentacion.mision,
                presentacion.consigna, paquete = juego.paquete,
                icono = iconoCursoInfantil(presentacion.curso, presentacion.clasificacion),
                portadaUrl = portadaDelJuego(repositorio.direcciones.juego, juego.paquete))
        }
    }

    fun cambiarSonido(sonido: PreferenciaSonido) {
        val id = cuenta?.id ?: SIN_CUENTA
        repositorio.guardarSonidoLocal(id, sonido, pendiente = id != SIN_CUENTA)
        _estado.update { it.copy(sonido = sonido) }
        if (validado && id != SIN_CUENTA) sincronizarSonido(id)
    }

    private fun sincronizarSonido(id: String) {
        viewModelScope.launch {
            turnoSonido.withLock {
                if (cuenta?.id != id || !validado) return@withLock
                val anterior = repositorio.sonidoLocal(id)
                val pendiente = repositorio.sonidoPendiente(id)
                val resultado = try {
                    withContext(Dispatchers.IO) {
                        if (cuenta?.id != id || !validado) return@withContext null
                        if (pendiente) repositorio.guardarSonido(anterior) else repositorio.leerSonido()
                    }
                } catch (cancelado: CancellationException) {
                    throw cancelado
                } catch (_: Exception) {
                    // Se conserva el valor local y se reintenta al validar la sesión.
                    null
                } ?: return@withLock
                if (cuenta?.id == id && repositorio.sonidoLocal(id) == anterior) {
                    repositorio.guardarSonidoLocal(id, resultado, pendiente = false)
                    _estado.update { it.copy(sonido = resultado) }
                }
            }
        }
    }
    fun cargarBiblioteca() {
        if (!validado || biblioteca.cargando) return
        val propietario = cuenta?.id ?: return
        propietarioBiblioteca = propietario
        biblioteca = biblioteca.copy(cargando = true, error = null)
        viewModelScope.launch {
            try {
                val juegos = withContext(Dispatchers.IO) { repositorio.juegosDelEstudiante() }
                if (cuenta?.id != propietario) return@launch
                val pausasConocidas = biblioteca.aventuras.filter { it.enPausa }.map { it.id }.toSet()
                val pausas = juegos.map { juego ->
                    async(Dispatchers.IO) {
                        val guardada = try {
                            cuenta?.id == propietario && repositorio.consultarAvanceJuego(juego.id) != null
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
                        enPausa = pausas[it.id] == true, portadaUrl = portadaDelJuego(repositorio.direcciones.juego, it.paquete))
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
                val nuevos = withContext(Dispatchers.IO) { repositorio.logros() }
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
                withContext(Dispatchers.IO) { if (cuenta?.id == propietario) repositorio.guardarApariencia(pelaje, accesorios) }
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
                val nueva = withContext(Dispatchers.IO) { repositorio.tienda() }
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
                val saldo = withContext(Dispatchers.IO) { repositorio.comprarPrenda(id) }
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
                withContext(Dispatchers.IO) { if (cuenta?.id == propietario) repositorio.marcarJuegoVisto(aventura.id) }
                if (cuenta?.id == propietario) biblioteca = biblioteca.copy(aventuras = biblioteca.aventuras.map {
                    if (it.id == aventura.id) it.copy(nuevo = false) else it
                })
            } catch (_: Exception) { /* Conserva «Nueva» hasta confirmar la apertura. */ }
        }
    }

    suspend fun prepararJuego(aventura: AventuraInfantil): InicioJuego {
        val propietario = cuenta?.id ?: throw IllegalStateException("Debes volver a ingresar.")
        val avance = withContext(Dispatchers.IO) { repositorio.consultarAvanceJuego(aventura.id) }
        check(cuenta?.id == propietario) { "La sesión de esta partida cambió." }
        return if (avance == null) InicioJuego(aventura) else InicioJuego(
            aventura.copy(id = avance.juegoId, paquete = avance.paquete), avance.nivel, avance.partida)
    }

    suspend fun guardarPausaJuego(juegoId: String, punto: PuntoPausa) {
        val propietario = cuenta?.id ?: throw IllegalStateException("Debes volver a ingresar.")
        withContext(Dispatchers.IO) {
            registroJuego.vaciar { aviso ->
                check(cuenta?.id == propietario) { "La sesión de esta partida cambió." }
                repositorio.guardarAvisoJuego(aviso)
            }
            check(registroJuego.cantidadPendientes() == 0) { "Todavía falta confirmar tu avance." }
            check(cuenta?.id == propietario) { "La sesión de esta partida cambió." }
            repositorio.guardarAvanceJuego(juegoId, punto)
        }
        if (cuenta?.id == propietario) {
            mostrarPausa(juegoId, true)
            cierre = cierre.copy(sinConexion = false)
        }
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
                    repositorio.guardarAvisoJuego(aviso)
                } }
                if (cuenta?.id == propietario && resumen != null && resumen.optString("partida") == partidaActual) {
                    cierre = cierre.copy(completados = resumen.optInt("niveles_completados"), guardando = registroJuego.cantidadPendientes() > 0,
                        guardado = resumen.optBoolean("termino") && registroJuego.cantidadPendientes() == 0,
                        puntos = if (resumen.has("puntos")) resumen.optInt("puntos").coerceIn(0, 20) else null,
                        monedas = if (resumen.has("monedas_ganadas")) resumen.optInt("monedas_ganadas").coerceAtLeast(0) else null,
                        sinConexion = false)
                    if (cierre.guardado) juegoActual?.let { mostrarPausa(it, false) }
                    // Las monedas ganadas ya están en Spring: si la tienda se había abierto, se actualiza el saldo.
                    if (cierre.guardado && tiendaDeCuenta?.first == propietario) cargarTienda()
                }
            } catch (fallo: Exception) {
                if (fallo is CancellationException) throw fallo
                // Basta el estado HTTP para distinguir una sesión, el proxy y
                // una validación del aviso. No se escribe su contenido ni la cuenta.
                val estadoHttp = (fallo as? FalloAcceso)?.estado
                android.util.Log.w("KusiPartidas", "Aviso pendiente, estado HTTP " + (estadoHttp ?: "sin respuesta válida"))
                if (cuenta?.id == propietario) cierre = cierre.copy(guardando = false,
                    error = "Quedó avance por guardar. Puedes volver a enviarlo.", guardado = false,
                    sinConexion = fallo is FalloAcceso && fallo.estado == 0)
            }
        }
    }
    override fun onCleared() { claveTemporal = ""; super.onCleared() }
}
