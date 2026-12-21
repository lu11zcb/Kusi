package pe.kusi.movil.vista.componentes

import android.graphics.BitmapFactory
import android.speech.tts.TextToSpeech
import android.util.LruCache
import androidx.compose.animation.core.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.unit.dp
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import pe.kusi.movil.R
import pe.kusi.movil.modelo.AventuraInfantil
import pe.kusi.movil.modelo.iconoCursoInfantil
import pe.kusi.movil.vista.inicio.Curso

@Composable
fun IconoKusi(recurso: Int, descripcion: String? = null, modifier: Modifier = Modifier, color: Color = LocalContentColor.current) {
    Icon(painterResource(recurso), descripcion, modifier.size(28.dp), tint = color)
}
@Composable
fun BotonKusi(texto: String, alPulsar: () -> Unit, modifier: Modifier = Modifier, habilitado: Boolean = true, icono: Int? = null, secundario: Boolean = false, compacto: Boolean = false) {
    val interaccion = remember { MutableInteractionSource() }
    val pulsado by interaccion.collectIsPressedAsState()
    val relieve = if (compacto) 4.dp else 6.dp
    val hundimiento by animateFloatAsState(if (pulsado && habilitado) relieve.value else 0f, spring(dampingRatio = .68f, stiffness = 900f), label = "boton-con-relieve")
    val tacto = LocalHapticFeedback.current
    val colores = MaterialTheme.colorScheme
    val fondo = if (secundario) colores.secondaryContainer else colores.primaryContainer
    val tinta = if (secundario) colores.onSecondaryContainer else colores.onPrimaryContainer
    val base = if (!habilitado) colores.outlineVariant else if (secundario) colores.secondary.copy(alpha = .55f) else Color(0xFF176B34)
    // La base permanece fija y solo baja la cara pulsable. Button conserva sus roles, foco y bloqueo nativos.
    Box(modifier.padding(bottom = relieve)) {
        Box(Modifier.matchParentSize().offset(y = relieve).background(base, MaterialTheme.shapes.medium))
        Button(onClick = { tacto.performHapticFeedback(HapticFeedbackType.LongPress); alPulsar() }, enabled = habilitado,
            interactionSource = interaccion, modifier = Modifier.fillMaxWidth().heightIn(min = if (compacto) 48.dp else 60.dp).offset(y = hundimiento.dp),
            colors = ButtonDefaults.buttonColors(containerColor = fondo, contentColor = tinta, disabledContainerColor = colores.surfaceVariant, disabledContentColor = colores.onSurfaceVariant),
            border = BorderStroke(1.5.dp, if (habilitado) tinta.copy(alpha = .10f) else colores.outlineVariant),
            elevation = null, shape = MaterialTheme.shapes.medium, contentPadding = PaddingValues(horizontal = if (compacto) 12.dp else 16.dp, vertical = if (compacto) 8.dp else 12.dp)) {
            if (icono != null) {
                Box(Modifier.size(if (compacto) 28.dp else 34.dp).background(tinta.copy(alpha = .10f), CircleShape), contentAlignment = Alignment.Center) { IconoKusi(icono, modifier = Modifier.size(23.dp)) }
                Spacer(Modifier.width(10.dp))
            }
            Text(texto, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center, modifier = Modifier.weight(1f, fill = false))
        }
    }
}
/** Respuesta breve al tocar: nunca anima de forma continua ni exige perseguir un botón. */
@Composable
fun CuyInteractivo(voz: VozKusi, modifier: Modifier = Modifier, mensaje: String = "¡Hola! Soy Kusi. ¡Vamos a descubrir una aventura juntos!", recurso: Int = R.drawable.kusi_guia) {
    val giro = remember { Animatable(0f) }
    val salto = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val tacto = LocalHapticFeedback.current
    Image(painterResource(recurso), "Toca a Kusi para saludar", contentScale = if (recurso == R.drawable.kusi_guia) ContentScale.Fit else ContentScale.Crop, modifier =
        modifier.graphicsLayer { rotationZ = giro.value; translationY = salto.value; scaleX = 1f + (-salto.value / 500f); scaleY = scaleX }
            .clickable(role = androidx.compose.ui.semantics.Role.Button, onClickLabel = "Saludar a Kusi") {
                voz.hablar(mensaje)
                tacto.performHapticFeedback(HapticFeedbackType.LongPress)
                scope.launch { giro.snapTo(-7f); giro.animateTo(0f, spring(.35f, 300f)) }
                scope.launch { salto.snapTo(-12f); salto.animateTo(0f, spring(.4f, 300f)) }
            })
}
@Composable
fun MarcaKusi(modifier: Modifier = Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        EmblemaKusi(Modifier.size(44.dp))
        Text("Kusi", style = MaterialTheme.typography.headlineLarge, color = MaterialTheme.colorScheme.primary)
    }
}
@Composable
fun BotonIconoKusi(icono: Int, descripcion: String, alPulsar: () -> Unit) {
    FilledTonalIconButton(onClick = alPulsar, modifier = Modifier.padding(horizontal = 6.dp).size(48.dp),
        shape = MaterialTheme.shapes.medium,
        colors = IconButtonDefaults.filledTonalIconButtonColors(containerColor = MaterialTheme.colorScheme.tertiaryContainer, contentColor = MaterialTheme.colorScheme.onTertiaryContainer)) {
        IconoKusi(icono, descripcion, Modifier.size(26.dp))
    }
}
@Composable
fun coloresCampoKusi() = OutlinedTextFieldDefaults.colors(
    focusedContainerColor = MaterialTheme.colorScheme.tertiaryContainer.copy(alpha = .22f),
    unfocusedContainerColor = MaterialTheme.colorScheme.background.copy(alpha = .7f),
    focusedBorderColor = MaterialTheme.colorScheme.primary,
    unfocusedBorderColor = MaterialTheme.colorScheme.outlineVariant,
    focusedLabelColor = MaterialTheme.colorScheme.primary,
    unfocusedLabelColor = MaterialTheme.colorScheme.onSurfaceVariant)
@Composable
fun CampoClaveKusi(valor: String, cambiar: (String) -> Unit, etiqueta: String, habilitado: Boolean = true) {
    var visible by remember { mutableStateOf(false) }
    OutlinedTextField(value = valor, onValueChange = cambiar, label = { Text(etiqueta) }, singleLine = true,
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password), enabled = habilitado, shape = MaterialTheme.shapes.medium,
        colors = coloresCampoKusi(), textStyle = MaterialTheme.typography.titleMedium,
        trailingIcon = { IconButton(onClick = { visible = !visible }, enabled = habilitado, modifier = Modifier.size(56.dp)) { IconoKusi(if (visible) R.drawable.ic_eye_slash else R.drawable.ic_eye, if (visible) "Ocultar $etiqueta" else "Mostrar $etiqueta") } }, modifier = Modifier.fillMaxWidth())
}
@Composable
fun AvisoKusi(texto: String, error: Boolean = false) {
    val colores = MaterialTheme.colorScheme
    Surface(color = if (error) colores.errorContainer else colores.tertiaryContainer, contentColor = if (error) colores.onErrorContainer else colores.onTertiaryContainer,
        shape = MaterialTheme.shapes.medium, modifier = Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite }) {
        Row(Modifier.padding(16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.Top) {
            IconoKusi(R.drawable.ic_info)
            Text(texto, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        }
    }
}
@Composable
fun TarjetaKusi(modifier: Modifier = Modifier, contenido: @Composable ColumnScope.() -> Unit) {
    Surface(modifier, color = MaterialTheme.colorScheme.surface, shape = MaterialTheme.shapes.large,
        border = BorderStroke(2.dp, MaterialTheme.colorScheme.outlineVariant)) {
        Column(Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(16.dp), content = contenido)
    }
}
/**
 * Voz de Kusi. [hablando] es verdadero solo mientras el teléfono está pronunciando una frase:
 * lo usa la animación de Rive para mover la boca de Kusi al mismo tiempo que se oye la voz.
 */
data class VozKusi(val disponible: Boolean, val hablar: (String) -> Unit, val callar: () -> Unit = {}, val hablando: Boolean = false)
@Composable
fun recordarVozKusi(avisar: (String) -> Unit): VozKusi {
    val contexto = LocalContext.current
    val preferencias = remember(contexto) { contexto.getSharedPreferences("kusi_mi_cuy", android.content.Context.MODE_PRIVATE) }
    var lista by remember { mutableStateOf(false) }
    var hablando by remember { mutableStateOf(false) }
    var fraseActiva by remember { mutableStateOf<String?>(null) }
    var numeroFrase by remember { mutableLongStateOf(0L) }
    val motor = remember { mutableStateOf<TextToSpeech?>(null) }
    val avisoActual by rememberUpdatedState(avisar)
    DisposableEffect(contexto) {
        var cerrado = false
        // El motor de voz avisa desde otro hilo; el estado de la pantalla se cambia en el principal.
        val principal = android.os.Handler(android.os.Looper.getMainLooper())
        fun marcar(id: String?, valor: Boolean) {
            principal.post {
                if (!cerrado && id != null && id == fraseActiva) {
                    hablando = valor
                    if (!valor) fraseActiva = null
                }
            }
        }
        val instancia = TextToSpeech(contexto) { estado ->
            if (!cerrado && estado == TextToSpeech.SUCCESS) {
                val idioma = motor.value?.setLanguage(Locale.forLanguageTag("es-PE")) ?: TextToSpeech.LANG_NOT_SUPPORTED
                lista = idioma >= TextToSpeech.LANG_AVAILABLE
                motor.value?.setSpeechRate(0.88f)
            }
        }
        // Empieza a hablar al sonar la primera sílaba y termina al acabar, al fallar o al callarla.
        instancia.setOnUtteranceProgressListener(object : android.speech.tts.UtteranceProgressListener() {
            override fun onStart(id: String?) = marcar(id, true)
            override fun onDone(id: String?) = marcar(id, false)
            override fun onStop(id: String?, interrumpida: Boolean) = marcar(id, false)
            @Deprecated("Requerido por versiones antiguas de Android")
            override fun onError(id: String?) = marcar(id, false)
            override fun onError(id: String?, codigo: Int) = marcar(id, false)
        })
        motor.value = instancia
        onDispose {
            cerrado = true
            lista = false
            fraseActiva = null
            hablando = false
            instancia.stop()
            instancia.shutdown()
            motor.value = null
        }
    }
    return VozKusi(lista, hablando = hablando, hablar = hablar@{ texto ->
        if (SonidosApp.silenciado || !preferencias.getBoolean("voz", true)) return@hablar
        val id = "frase-kusi-${++numeroFrase}"
        fraseActiva = id
        hablando = false
        if (!lista || motor.value?.speak(texto, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            fraseActiva = null
            avisoActual("La voz no está disponible en este celular. También puedes leer la ayuda.")
        }
    }, callar = {
        fraseActiva = null
        hablando = false
        motor.value?.stop()
    })
}

private class PortadaEnMemoria(
    val imagen: ImageBitmap,
    val bytesImagen: Int,
    val muestra: Int,
    val archivo: ByteArray?,
)

private val portadasEnMemoria = object : LruCache<String, PortadaEnMemoria>(20 * 1024 * 1024) {
    override fun sizeOf(direccion: String, portada: PortadaEnMemoria): Int =
        portada.bytesImagen + (portada.archivo?.size ?: 0)
}

// Una tarjeta y su misión comparten la descarga incluso si el niño abre la misión antes de que termine.
private val bloqueosDePortada = Array(16) { Mutex() }

private val cursosPorIcono = Curso.entries.associateBy { iconoCursoInfantil(it.titulo, false) }

@Composable
internal fun PortadaAventura(aventura: AventuraInfantil, modifier: Modifier = Modifier, temaCurso: Curso? = null) {
    val direccion = aventura.portadaUrl
    // Usar la imagen en memoria desde el primer cuadro evita que reaparezca el dibujo al cambiar de pantalla.
    var remota by remember(direccion) { mutableStateOf(direccion?.let { portadasEnMemoria.get(it)?.imagen }) }
    BoxWithConstraints(modifier) {
        val ancho = constraints.maxWidth
        val alto = constraints.maxHeight
        LaunchedEffect(direccion, ancho, alto) {
            if (direccion != null && ancho > 0 && alto > 0) {
                cargarPortada(direccion, ancho, alto)?.let { remota = it }
            }
        }
        val imagen = remota
        if (imagen != null) {
            Image(imagen, null, Modifier.matchParentSize(), contentScale = ContentScale.Crop)
        } else {
            SelloDeAventura(aventura, temaCurso, Modifier.matchParentSize())
        }
    }
}

@Composable
private fun SelloDeAventura(aventura: AventuraInfantil, temaCurso: Curso?, modifier: Modifier) {
    val iconoCurso = iconoCursoInfantil(aventura.curso, false)
    val curso = temaCurso ?: cursosPorIcono[iconoCurso]
    val icono = if (aventura.icono == R.drawable.ic_kusi_compass) iconoCurso else aventura.icono
    Box(modifier.background(curso?.papel ?: Color(0xFFE4F0D3)), contentAlignment = Alignment.Center) {
        if (curso != null) {
            Image(painterResource(curso.dibujoEnCursos), null, Modifier.fillMaxWidth(.36f).fillMaxHeight(.66f))
        } else {
            Icon(painterResource(icono), null, Modifier.fillMaxWidth(.24f).fillMaxHeight(.45f), tint = Color(0xFF365C39))
        }
    }
}

private suspend fun cargarPortada(direccion: String, ancho: Int, alto: Int): ImageBitmap? = withContext(Dispatchers.IO) {
    val bloqueo = bloqueosDePortada[direccion.hashCode().ushr(1) % bloqueosDePortada.size]
    bloqueo.withLock {
        val guardada = portadasEnMemoria.get(direccion)
        if (guardada != null && (guardada.muestra == 1 ||
                (guardada.imagen.width >= ancho && guardada.imagen.height >= alto))) {
            return@withLock guardada.imagen
        }
        val archivo = guardada?.archivo ?: descargarPortada(direccion) ?: return@withLock null
        val medidas = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(archivo, 0, archivo.size, medidas)
        // Reducimos solo si ambos lados alcanzan en píxeles para que el recorte no tenga que ampliar la imagen.
        var muestra = 1
        while (medidas.outWidth / (muestra * 2) >= ancho && medidas.outHeight / (muestra * 2) >= alto) {
            muestra *= 2
        }
        if (guardada != null && guardada.muestra <= muestra) return@withLock guardada.imagen
        val opciones = BitmapFactory.Options().apply { inSampleSize = muestra }
        val bitmap = BitmapFactory.decodeByteArray(archivo, 0, archivo.size, opciones) ?: return@withLock guardada?.imagen
        val imagen = bitmap.asImageBitmap()
        // Solo guardamos el PNG si todavía hace falta para recuperar más detalle en una pantalla más grande.
        portadasEnMemoria.put(direccion, PortadaEnMemoria(imagen, bitmap.allocationByteCount, muestra, archivo.takeIf { muestra > 1 }))
        imagen
    }
}

private fun descargarPortada(direccion: String): ByteArray? = try {
    val conexion = URL(direccion).openConnection() as? HttpURLConnection
    conexion?.run {
        connectTimeout = 5000
        readTimeout = 8000
        try {
            if (responseCode == HttpURLConnection.HTTP_OK) inputStream.use { it.readBytes() } else null
        } finally {
            disconnect()
        }
    }
} catch (_: IOException) {
    null
}
