package pe.kusi.movil.vista.componentes

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.SoundPool
import android.os.SystemClock
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import pe.kusi.movil.R
import pe.kusi.movil.modelo.PreferenciaSonido

/*
 * Los sonidos de toda la app, para que se sienta viva:
 *
 * - El «toc» suave al tocar un botón o cualquier cosa que se puede tocar. No hay que ponerlo botón por botón:
 *   Modifier.sonidoDeToque() en la raíz (MainActivity) y en cada diálogo escucha los toques que un botón ya
 *   recibió. Dentro del juego se calla, porque el juego tiene sus propios sonidos.
 * - La voz grabada de Kusi: las frases de la bienvenida, grabadas con la misma voz de los juegos
 *   (juego/taller/vozKusi.mjs). Sigue sonando aunque cambie la pantalla, como el «¡Yeee!» al entrar.
 *
 * El «toc» respeta el botón de efectos de la bienvenida (la nota musical); la voz de Kusi siempre se oye.
 */

// ---- Valores ajustables ----

/** El «toc» acompaña, no tapa: más bajo que los efectos de la bienvenida. */
private const val VOLUMEN_TOQUE = 0.32f
/** Dos toques seguidos más rápido que esto suenan una sola vez. */
private const val MS_ENTRE_TOQUES = 70L

/** Las frases grabadas de Kusi (res/raw). El texto es exactamente lo que dice cada audio. */
internal enum class FraseKusi(val recurso: Int, val texto: String) {
    ALLA_VOY(R.raw.kusi_alla_voy, "¡Allá voy!"),
    HOLA(R.raw.kusi_hola, "¡Hola! Soy Kusi. Ven, vamos a la aventura."),
    INVITACION(R.raw.kusi_invitacion, "¡Vamos a jugar! Toca el botón verde."),
    COSQUILLAS(R.raw.kusi_cosquillas_1, "¡Jijiji! ¡Me haces cosquillas!"),
    OTRA_VEZ(R.raw.kusi_cosquillas_2, "¡Jajaja! ¡Otra vez!"),
    YEE(R.raw.kusi_yee, "¡Yeee! ¡Vamos a la aventura!"),
}

/** La preferencia del botón de efectos de la bienvenida (BienvenidaKusi.kt). */
internal const val PREFERENCIAS_EFECTOS = "kusi_mi_cuy"
internal const val CLAVE_EFECTOS = "efectos_bienvenida"

internal object SonidosApp {
    private var contexto: Context? = null
    private var reproductor: SoundPool? = null
    private var toque = 0
    private var toqueCargado = false
    private var ultimoToque = 0L
    /** El juego se abre encima de la app: mientras se juega, los toques no suenan. */
    private var enJuego = false
    private var primerPlano = false
    private var menuVisible = false
    private var vozActiva = false
    private var preferencia = PreferenciaSonido()
    private var musica: MediaPlayer? = null
    val silenciado: Boolean get() = preferencia.silenciado

    fun iniciar(app: Context) {
        if (reproductor != null) return
        contexto = app.applicationContext
        val pool = SoundPool.Builder().setMaxStreams(2).setAudioAttributes(
            AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build(),
        ).build()
        pool.setOnLoadCompleteListener { _, _, resultado -> if (resultado == 0) toqueCargado = true }
        toque = pool.load(app.applicationContext, R.raw.toque, 1)
        reproductor = pool
    }

    fun jugando(activo: Boolean) {
        enJuego = activo
        actualizarMusica()
    }

    fun primerPlano(activo: Boolean) {
        primerPlano = activo
        actualizarMusica()
    }

    fun configurar(sonido: PreferenciaSonido, menu: Boolean, hablando: Boolean) {
        preferencia = sonido
        menuVisible = menu
        vozActiva = hablando
        if (sonido.silenciado) VozGrabadaKusi.callar()
        actualizarMusica()
    }

    private fun actualizarMusica() {
        if (!primerPlano || !menuVisible || enJuego || silenciado || preferencia.volumen == 0) {
            musica?.takeIf { it.isPlaying }?.pause()
            return
        }
        val aplicacion = contexto ?: return
        // Forest Frolic Loop (CC0), del kit. Una pista en el APK también funciona sin red.
        val pista = musica ?: MediaPlayer.create(aplicacion, R.raw.musica_menu)?.also {
            it.isLooping = true
            musica = it
        } ?: return
        val volumen = preferencia.volumen / 100f * if (vozActiva) 0.09f else 0.25f
        pista.setVolume(volumen, volumen)
        if (!pista.isPlaying) pista.start()
    }

    fun liberarMusica() {
        musica?.release()
        musica = null
    }

    /** [siempre] es para los diálogos que se abren encima del juego (la pausa): esos botones sí suenan. */
    fun tocar(siempre: Boolean = false) {
        val pool = reproductor ?: return
        if (!toqueCargado || silenciado || (enJuego && !siempre) || !efectosActivos()) return
        val ahora = SystemClock.uptimeMillis()
        if (ahora - ultimoToque < MS_ENTRE_TOQUES) return
        ultimoToque = ahora
        pool.play(toque, VOLUMEN_TOQUE, VOLUMEN_TOQUE, 1, 0, 1f)
    }

    private fun efectosActivos(): Boolean =
        contexto?.getSharedPreferences(PREFERENCIAS_EFECTOS, Context.MODE_PRIVATE)?.getBoolean(CLAVE_EFECTOS, true) ?: true
}

internal object VozGrabadaKusi {
    /** Mientras suena una frase, Kusi mueve la boca (KusiAnimado lee este estado). */
    var hablando by mutableStateOf(false)
        private set
    private var actual: MediaPlayer? = null

    fun decir(contexto: Context, frase: FraseKusi) {
        callar()
        if (SonidosApp.silenciado) return
        val reproductor = MediaPlayer.create(contexto.applicationContext, frase.recurso) ?: return
        reproductor.setOnCompletionListener { terminado ->
            if (actual === terminado) {
                actual = null
                hablando = false
            }
            terminado.release()
        }
        reproductor.setOnErrorListener { conError, _, _ ->
            if (actual === conError) {
                actual = null
                hablando = false
            }
            conError.release()
            true
        }
        actual = reproductor
        hablando = true
        reproductor.start()
    }

    fun callar() {
        val reproductor = actual ?: return
        actual = null
        hablando = false
        runCatching { reproductor.stop() }
        reproductor.release()
    }
}

/**
 * Suena el «toc» cuando algo de adentro recibió un toque. Un botón (y todo lo que se puede tocar) consume el
 * «soltar» del dedo al recibir el toque: aquí, en la última pasada del evento, se mira si alguien lo consumió.
 * Tocar el fondo o arrastrar para desplazar la lista no suena.
 */
internal fun Modifier.sonidoDeToque(siempre: Boolean = false): Modifier = pointerInput(siempre) {
    awaitEachGesture {
        val abajo = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Final)
        var seMovio = false
        while (true) {
            val evento = awaitPointerEvent(PointerEventPass.Final)
            val cambio = evento.changes.firstOrNull { it.id == abajo.id } ?: return@awaitEachGesture
            if ((cambio.position - abajo.position).getDistance() > viewConfiguration.touchSlop) seMovio = true
            if (!cambio.pressed) {
                if (cambio.isConsumed && !seMovio) SonidosApp.tocar(siempre)
                return@awaitEachGesture
            }
        }
    }
}
