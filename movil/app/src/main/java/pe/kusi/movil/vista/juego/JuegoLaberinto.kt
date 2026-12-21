package pe.kusi.movil.vista.juego

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Handler
import android.os.Looper
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import java.io.ByteArrayInputStream
import java.net.URI
import kotlinx.coroutines.launch
import org.json.JSONObject
import pe.kusi.movil.BuildConfig
import pe.kusi.movil.R
import pe.kusi.movil.modelo.AventuraInfantil
import pe.kusi.movil.modelo.InicioJuego
import pe.kusi.movil.modelo.PuntoPausa
import pe.kusi.movil.modelo.direccionJuego
import pe.kusi.movil.modelo.direccionJuegoPermitida
import pe.kusi.movil.modelo.leerMensajeJuego
import pe.kusi.movil.modelo.mensajePaqueteJuego
import pe.kusi.movil.vista.componentes.AvisoKusi
import pe.kusi.movil.vista.componentes.BotonKusi
import pe.kusi.movil.vista.componentes.SonidosApp
import pe.kusi.movil.vista.componentes.recordarVozKusi
import pe.kusi.movil.vista.componentes.sonidoDeToque

/** El mismo contenedor abre las familias de la biblioteca y los juegos del taller. */
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun JuegoLaberinto(
    aventura: AventuraInfantil, registrar: (String, JSONObject) -> Unit, finalizar: () -> Unit, volver: () -> Unit,
    preparar: suspend (AventuraInfantil) -> InicioJuego = { InicioJuego(it) },
    guardarPausa: suspend (String, PuntoPausa) -> Unit = { _, _ -> error("El guardado no está conectado.") },
    // El cuy que armó el niño en el vestidor (AparienciaCuy.paraElJuego): el juego lo usa de protagonista.
    cuy: String? = null,
    // Dónde está el servidor del juego (EstadoKusi.direccionJuego): cambia si el túnel cambió de dirección.
    juegoUrl: String = BuildConfig.JUEGO_URL,
    silenciado: Boolean = false,
    volumen: Int = 50,
    falloDeConexion: Boolean = false,
    cambiarSilencio: (Boolean) -> Unit = {},
) {
    val voz = recordarVozKusi { }
    val registrarActual by rememberUpdatedState(registrar)
    val finalizarActual by rememberUpdatedState(finalizar)
    val hablarActual by rememberUpdatedState(voz.hablar)
    val callarActual by rememberUpdatedState(voz.callar)
    val cambiarSilencioActual by rememberUpdatedState(cambiarSilencio)
    val conectado by recordarConexionDeJuego()
    var error by remember { mutableStateOf<String?>(null) }
    var recarga by remember { mutableIntStateOf(0) }
    var inicio by remember(aventura.id) { mutableStateOf<InicioJuego?>(null) }
    var vistaActual by remember { mutableStateOf<WebView?>(null) }
    var cargado by remember { mutableStateOf(false) }
    var solicitaPausa by remember { mutableStateOf(false) }
    var pausado by remember { mutableStateOf(false) }
    var punto by remember { mutableStateOf<PuntoPausa?>(null) }
    var guardando by remember { mutableStateOf(false) }
    var guardado by remember { mutableStateOf(false) }
    var errorGuardado by remember { mutableStateOf<String?>(null) }
    var pausaPorRed by remember { mutableStateOf(false) }
    // El niño pidió salir desde la pausa del juego: al confirmarse el guardado, se vuelve a la lista.
    var saliendo by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val hiloPrincipal = remember { Handler(Looper.getMainLooper()) }
    // El juego tiene sus propios sonidos: mientras está abierto, los toques de la app no suenan (SonidosApp.kt).
    DisposableEffect(Unit) {
        SonidosApp.jugando(true)
        onDispose { SonidosApp.jugando(false) }
    }

    fun guardar(pausa: PuntoPausa) {
        if (guardando) return
        if (!conectado) {
            errorGuardado = "Tu avance está pendiente. Podrás guardarlo cuando vuelva la conexión."
            return
        }
        val juegoId = inicio?.aventura?.id ?: return
        guardando = true; guardado = false; errorGuardado = null
        scope.launch {
            try {
                guardarPausa(juegoId, pausa); guardado = true
                if (saliendo) volver()
            } catch (_: Exception) {
                errorGuardado = "No pudimos confirmar tu avance. Sigue en pausa; puedes volver a guardarlo."
                // Si quería salir, se muestra la ventana de pausa de la app para reintentar o volver igual.
                if (saliendo) { saliendo = false; solicitaPausa = true; pausado = true }
            }
            finally { guardando = false }
        }
    }
    fun pedirPausa() {
        if (!cargado || solicitaPausa) return
        solicitaPausa = true; pausado = false; punto = null; guardado = false; errorGuardado = null
        callarActual()
        vistaActual?.evaluateJavascript("window.postMessage({tipo:'pausar'}, '*');", null)
        hiloPrincipal.postDelayed({
            if (solicitaPausa && !pausado) errorGuardado = "No pudimos confirmar la pausa. Inténtalo otra vez."
        }, 5000)
    }
    BackHandler { if (cargado) pedirPausa() else volver() }
    val ciclo = LocalLifecycleOwner.current.lifecycle
    val pausarActual by rememberUpdatedState(::pedirPausa)
    LaunchedEffect(conectado, cargado, falloDeConexion) {
        if ((!conectado || falloDeConexion) && cargado) {
            pausaPorRed = true
            pedirPausa()
        }
    }
    LaunchedEffect(cargado, silenciado, volumen) {
        if (cargado) vistaActual?.evaluateJavascript(
            "window.postMessage({tipo:'sonido',silenciado:" + silenciado + ",volumen:" + volumen + "}, '*');", null,
        )
    }
    DisposableEffect(ciclo) {
        val observador = LifecycleEventObserver { _, evento -> if (evento == Lifecycle.Event.ON_PAUSE) pausarActual() }
        ciclo.addObserver(observador)
        onDispose { ciclo.removeObserver(observador) }
    }
    LaunchedEffect(aventura.id, recarga) {
        inicio = null; cargado = false; error = null
        solicitaPausa = false; pausado = false; punto = null; pausaPorRed = false
        guardado = false; errorGuardado = null
        callarActual()
        try { inicio = preparar(aventura) }
        catch (_: Exception) { error = "No pudimos recuperar tu aventura. Vamos a intentarlo otra vez." }
    }
    // Sin barra de arriba: cada juego trae su propio botón Pausa (con Seguir y Salir), y la barra de la app repetía
    // la pausa y el volver. El juego usa toda la pantalla. El gesto de volver del celular sigue pausando y guardando.
    Column(Modifier.fillMaxSize()) {
        if (error != null) Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            AvisoKusi(error!!)
            BotonKusi("Intentar otra vez", { recarga += 1 }, habilitado = conectado, icono = R.drawable.ic_kusi_replay)
            TextButton(onClick = volver) { Text("Volver a la misión") }
        } else if (inicio == null) {
            LinearProgressIndicator(Modifier.fillMaxWidth())
            Text("Buscando tu avance…", Modifier.padding(20.dp))
        }
        inicio?.let { preparado -> key(preparado.aventura.id, recarga) {
            AndroidView(modifier = Modifier.weight(1f).fillMaxWidth(), factory = { contexto ->
                WebView(contexto).apply {
                    // Compose crea la vista con un alto «según su contenido» y la página del juego mide el 100 % de ese
                    // alto: quedaba en 0 y el niño veía la pantalla oscura aunque el juego cargaba. Con MATCH_PARENT,
                    // la página mide lo mismo que el espacio que el juego tiene en la pantalla.
                    layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                    val vista = this
                    vistaActual = vista
                    var activa = true
                    val puente = object {
                        @JavascriptInterface fun emitir(texto: String) {
                            val mensaje = leerMensajeJuego(texto) ?: return
                            hiloPrincipal.post {
                                if (!activa) return@post
                                when (mensaje.tipo) {
                                    "listo" -> preparado.aventura.paquete?.let { paquete ->
                                        vista.evaluateJavascript(mensajePaqueteJuego(paquete, preparado.partida), null)
                                    }
                                    "cargado" -> { error = null; cargado = true }
                                    "error" -> error = "No se pudo abrir la aventura."
                                    "sonido" -> mensaje.silenciado?.let(cambiarSilencioActual)
                                    "pausado" -> mensaje.pausa?.let {
                                        pausado = true; punto = it; callarActual(); guardar(it)
                                    }
                                    "reanudado" -> if (!solicitaPausa) { pausado = false; saliendo = false }
                                    // Salir desde la pausa del juego: si el avance ya se guardó se vuelve al instante;
                                    // si se está guardando, vuelve al terminar (en guardar); sin partida, vuelve igual.
                                    "salir" -> {
                                        callarActual(); saliendo = true
                                        val actual = punto
                                        when {
                                            guardado || actual == null -> volver()
                                            !guardando -> guardar(actual)
                                        }
                                    }
                                    "aviso" -> mensaje.aviso?.let { aviso ->
                                        registrarActual(preparado.aventura.id, aviso)
                                        if (aviso.optString("tipo") == "fin") finalizarActual()
                                    }
                                }
                            }
                        }
                        @JavascriptInterface fun decir(texto: String) {
                            if (texto.isNotBlank() && texto.length <= 500) hiloPrincipal.post {
                                if (activa && !solicitaPausa) hablarActual(texto)
                            }
                        }
                        fun cerrar() { activa = false }
                    }
                    tag = { puente.cerrar() }
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false
                    settings.mediaPlaybackRequiresUserGesture = false
                    settings.setSupportMultipleWindows(false)
                    // WebView identifica el origen por su protocolo, servidor y puerto, sin la ruta del juego.
                    val origenJuego = URI(juegoUrl).resolve("/").toString()
                    webChromeClient = object : WebChromeClient() {
                        override fun onPermissionRequest(solicitud: PermissionRequest) {
                            val permisoMicrofono = contexto.checkSelfPermission(Manifest.permission.RECORD_AUDIO) ==
                                PackageManager.PERMISSION_GRANTED
                            val recursos = recursosPermitidosJuego(
                                solicitud.resources,
                                permisoMicrofono,
                                direccionJuegoPermitida(origenJuego, solicitud.origin.toString())
                            )
                            if (recursos.isEmpty()) solicitud.deny() else solicitud.grant(recursos)
                        }
                    }
                    webViewClient = object : WebViewClient() {
                        override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?) =
                            request == null || !direccionJuegoPermitida(juegoUrl, request.url.toString())
                        @Deprecated("Compatibilidad con WebView antiguo")
                        override fun shouldOverrideUrlLoading(view: WebView?, url: String?) =
                            url == null || !direccionJuegoPermitida(juegoUrl, url)
                        override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                            if (request == null || direccionJuegoPermitida(juegoUrl, request.url.toString())) return null
                            return WebResourceResponse("text/plain", "UTF-8", 403, "Recurso fuera del juego", emptyMap(), ByteArrayInputStream(ByteArray(0)))
                        }
                        override fun onReceivedError(view: WebView?, request: WebResourceRequest?, fallo: android.webkit.WebResourceError?) {
                            if (request?.isForMainFrame == true) hiloPrincipal.post { if (activa) error = "No se pudo conectar con la aventura. Pide ayuda a tu profe." }
                        }
                    }
                    addJavascriptInterface(puente, "KusiPuente")
                    loadUrl(direccionJuego(juegoUrl, preparado.aventura.paquete != null, preparado.nivel, cuy, silenciado, volumen, presencia = true))
                }
            }, onRelease = { vista ->
                @Suppress("UNCHECKED_CAST")
                (vista.tag as? (() -> Unit))?.invoke()
                if (vistaActual === vista) vistaActual = null
                vista.removeJavascriptInterface("KusiPuente")
                vista.stopLoading(); vista.destroy()
            })
        } }
    }
    if (solicitaPausa) AlertDialog(modifier = Modifier.sonidoDeToque(siempre = true), onDismissRequest = {}, title = { Text(if (pausado) "Tu aventura está en pausa" else "Pausando…") }, text = {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            if (!conectado || falloDeConexion) Text("Se cortó la conexión. Tu aventura sigue aquí.")
            when {
                guardando -> Text("Guardando tu reto…")
                guardado -> Text("Tu avance quedó guardado. Al volver abrirás este reto y la misma aventura.")
                errorGuardado != null -> Text(errorGuardado!!)
                else -> Text("Esperando que la aventura se detenga…")
            }
            Text("Los retos terminados se conservan. Si cierras la aventura, el reto pendiente empieza desde su inicio.", style = MaterialTheme.typography.bodySmall)
        }
    }, confirmButton = {
        TextButton(enabled = !guardando && conectado && (!pausaPorRed || guardado), onClick = {
            vistaActual?.evaluateJavascript("window.postMessage({tipo:'reanudar'}, '*');", null)
            solicitaPausa = false; pausado = false; errorGuardado = null; pausaPorRed = false
        }) { Text("Seguir jugando") }
    }, dismissButton = {
        if (guardado) TextButton(onClick = { solicitaPausa = false; volver() }) { Text("Volver a la misión") }
        else if (errorGuardado != null) TextButton(enabled = !guardando && conectado, onClick = {
            val confirmado = punto
            if (pausado && confirmado != null) guardar(confirmado)
            else { solicitaPausa = false; pedirPausa() }
        }) { Text("Guardar otra vez") }
    })
}

@Composable
private fun recordarConexionDeJuego(): State<Boolean> {
    val contexto = LocalContext.current
    val administrador = remember(contexto) { contexto.getSystemService(ConnectivityManager::class.java) }
    fun hayRed() = administrador == null || administrador.activeNetwork?.let(administrador::getNetworkCapabilities)
        ?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true
    val estado = remember(administrador) { mutableStateOf(hayRed()) }
    DisposableEffect(administrador) {
        val principal = Handler(Looper.getMainLooper())
        val actualizar = Runnable { estado.value = hayRed() }
        val escuchar = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { principal.post(actualizar) }
            override fun onLost(network: Network) { principal.post(actualizar) }
            override fun onCapabilitiesChanged(network: Network, capacidades: NetworkCapabilities) { principal.post(actualizar) }
        }
        administrador?.registerDefaultNetworkCallback(escuchar)
        estado.value = hayRed()
        onDispose {
            administrador?.unregisterNetworkCallback(escuchar)
            principal.removeCallbacks(actualizar)
        }
    }
    return estado
}

internal fun recursosPermitidosJuego(
    solicitados: Array<String>, permisoMicrofono: Boolean, origenPermitido: Boolean
): Array<String> {
    // La lista explícita evita conceder la cámara u otros recursos que WebView añada en el futuro.
    val audio = PermissionRequest.RESOURCE_AUDIO_CAPTURE
    return if (permisoMicrofono && origenPermitido && audio in solicitados) arrayOf(audio) else emptyArray()
}
