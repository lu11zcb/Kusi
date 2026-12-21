package pe.kusi.movil

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.window.DialogProperties
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.viewmodel.compose.viewModel
import pe.kusi.movil.viewmodel.AccesoViewModel
import pe.kusi.movil.modelo.AventuraInfantil
import pe.kusi.movil.modelo.NotificacionAventura
import pe.kusi.movil.vista.PermisoAventuras
import pe.kusi.movil.vista.AplicacionInfantil
import pe.kusi.movil.vista.componentes.SonidosApp
import pe.kusi.movil.vista.componentes.VozGrabadaKusi
import pe.kusi.movil.vista.componentes.sonidoDeToque
import pe.kusi.movil.vista.juego.JuegoLaberinto
import pe.kusi.movil.vista.tema.TemaKusi

class MainActivity : ComponentActivity() {
    private var juegoNotificado by mutableStateOf<String?>(null)

    private fun leerNotificacion(intent: Intent) {
        if (intent.action == NotificacionAventura.EXTRA_JUEGO) {
            juegoNotificado = NotificacionAventura.idValido(intent.getStringExtra(NotificacionAventura.EXTRA_JUEGO))
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        leerNotificacion(intent)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        leerNotificacion(intent)
        enableEdgeToEdge()
        SonidosApp.iniciar(this)
        setContent {
            TemaKusi {
                // Cada botón de la app suena con un «toc» suave al tocarlo (SonidosApp.kt).
                Box(Modifier.fillMaxSize().sonidoDeToque()) {
                    AccesoPantalla(juegoNotificado = juegoNotificado, notificacionAbierta = {
                        juegoNotificado = null
                        intent.removeExtra(NotificacionAventura.EXTRA_JUEGO)
                    })
                    AvisoInicialMicrofono()
                }
            }
        }
    }

    // Si la app pasa al fondo, Kusi deja de hablar.
    override fun onResume() {
        super.onResume()
        SonidosApp.primerPlano(true)
    }

    override fun onPause() {
        super.onPause()
        SonidosApp.primerPlano(false)
        VozGrabadaKusi.callar()
    }

    override fun onDestroy() {
        SonidosApp.liberarMusica()
        super.onDestroy()
    }
}

@Composable
private fun AvisoInicialMicrofono() {
    val contexto = LocalContext.current
    val preferencias = remember(contexto) {
        contexto.getSharedPreferences("kusi_inicio", Context.MODE_PRIVATE)
    }
    var mostrarAviso by remember(preferencias) {
        mutableStateOf(
            !preferencias.getBoolean("aviso_microfono_atendido", false) &&
                contexto.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED
        )
    }
    val solicitarMicrofono = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
    if (!mostrarAviso) return

    fun cerrarAviso() {
        // Recordamos que la familia atendió el aviso, incluso si Android recibe una negativa.
        // El juego consulta el permiso real para respetar cualquier cambio posterior en Ajustes.
        preferencias.edit().putBoolean("aviso_microfono_atendido", true).apply()
        mostrarAviso = false
    }

    AlertDialog(
        onDismissRequest = ::cerrarAviso,
        modifier = Modifier.sonidoDeToque(),
        properties = DialogProperties(dismissOnClickOutside = false),
        text = { Text("Kusi te pedirá decir algunas palabras en voz alta. Tu voz no se graba ni se guarda.") },
        confirmButton = {
            TextButton(onClick = {
                cerrarAviso()
                solicitarMicrofono.launch(Manifest.permission.RECORD_AUDIO)
            }) { Text("Continuar") }
        },
        dismissButton = {
            TextButton(onClick = ::cerrarAviso) { Text("Seguir sin micrófono") }
        }
    )
}

/**
 * La vista de MVVM: observa el estado del [AccesoViewModel] con collectAsState() y le avisa lo que el niño hace.
 * No guarda datos propios ni habla con el servidor.
 */
@Composable
fun AccesoPantalla(
    modelo: AccesoViewModel = viewModel(), juegoNotificado: String? = null, notificacionAbierta: () -> Unit = {},
) {
    val estado by modelo.estado.collectAsState()
    val cuenta = estado.entrada.cuenta
    LifecycleResumeEffect(cuenta?.id) {
        if (cuenta != null && !cuenta.temporal && cuenta.roles.contains("estudiante")) modelo.comprobar()
        onPauseOrDispose { }
    }
    var aventuraNotificada by remember(cuenta?.id) { mutableStateOf<AventuraInfantil?>(null) }
    var errorNotificacion by remember(cuenta?.id) { mutableStateOf(false) }
    LaunchedEffect(juegoNotificado, cuenta?.id, estado.entrada.validado) {
        if (juegoNotificado != null && estado.entrada.validado) {
            try { aventuraNotificada = modelo.abrirNotificacion(juegoNotificado) }
            catch (cancelada: kotlinx.coroutines.CancellationException) { throw cancelada }
            catch (_: Exception) { errorNotificacion = true; notificacionAbierta() }
        }
    }
    LaunchedEffect(cuenta?.id, estado.entrada.validado) {
        if (estado.entrada.validado) modelo.sincronizarNotificaciones()
    }
    if (estado.entrada.validado) PermisoAventuras(modelo::sincronizarNotificaciones)
    if (errorNotificacion) AlertDialog(
        onDismissRequest = { errorNotificacion = false },
        text = { Text("No pudimos abrir esa aventura. Busca los juegos de tu clase en la biblioteca.") },
        confirmButton = { TextButton(onClick = { errorNotificacion = false }) { Text("Entendido") } },
    )
    AplicacionInfantil(estado.entrada,
        ingresar = modelo::ingresar, cambiarClave = modelo::cambiar, comprobar = modelo::comprobar, salir = modelo::salir,
        biblioteca = estado.biblioteca, reintentarBiblioteca = modelo::cargarBiblioteca,
        logros = estado.logros, recargarLogros = modelo::cargarLogros,
        tienda = estado.tienda, cargarTienda = modelo::cargarTienda, comprarPrenda = modelo::comprarPrenda,
        guardarCuy = modelo::guardarCuy,
        sonido = estado.sonido, cambiarSonido = modelo::cambiarSonido,
        cierre = estado.cierre, reintentarGuardado = modelo::reenviarAvisosJuego,
        alVerMision = modelo::marcarAventuraVista,
        aventuraNotificada = aventuraNotificada, consumirNotificacion = {
            aventuraNotificada = null
            notificacionAbierta()
        },
        contenidoJuego = { aventura, finalizar, volver ->
            // El niño juega con el cuy que armó en el vestidor.
            JuegoLaberinto(aventura, modelo::registrarAvisoJuego, finalizar, volver,
                preparar = modelo::prepararJuego, guardarPausa = modelo::guardarPausaJuego, cuy = modelo.cuyParaElJuego(),
                juegoUrl = estado.direccionJuego, silenciado = estado.sonido.silenciado,
                volumen = estado.sonido.volumen,
                falloDeConexion = estado.cierre.sinConexion,
                cambiarSilencio = { modelo.cambiarSonido(estado.sonido.copy(silenciado = it)) })
        })
}
