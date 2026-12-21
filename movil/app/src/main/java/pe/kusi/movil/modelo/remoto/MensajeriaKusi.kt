package pe.kusi.movil.modelo.remoto

import android.app.NotificationManager
import android.content.Context
import androidx.core.app.NotificationManagerCompat
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import pe.kusi.movil.BuildConfig
import pe.kusi.movil.modelo.DireccionesServidor
import pe.kusi.movil.modelo.FalloAcceso
import pe.kusi.movil.modelo.KusiRepositorio
import pe.kusi.movil.modelo.local.AlmacenPreferencias
import java.util.concurrent.TimeUnit

internal object MensajeriaKusi {
    // Conserva la sesión en memoria mientras la app vive, incluso sin «Recordarme».
    @Volatile private var repositorioVigente: KusiRepositorio? = null

    private fun preferencias(contexto: Context) =
        contexto.getSharedPreferences("kusi_notificaciones", Context.MODE_PRIVATE)

    fun permitido(contexto: Context) = NotificationManagerCompat.from(contexto).areNotificationsEnabled()

    fun activo(contexto: Context) = permitido(contexto) && preferencias(contexto).getBoolean("activo", false)

    fun tieneSesionLocal(contexto: Context) =
        repositorioVigente != null || AlmacenPreferencias(contexto).leer() != null

    fun repositorio(contexto: Context): KusiRepositorio = repositorioVigente ?: KusiRepositorio(
        DireccionesServidor(BuildConfig.DJANGO_URL, BuildConfig.EDU_URL, BuildConfig.JUEGO_URL),
        AlmacenPreferencias(contexto),
        contexto.getSharedPreferences("kusi_mi_cuy", Context.MODE_PRIVATE),
        ConfiguracionRemota(contexto)::guardadas,
    ).apply { actualizarDirecciones() }

    fun sincronizar(contexto: Context, repositorio: KusiRepositorio) {
        if (FirebaseApp.getApps(contexto).isEmpty()) return
        repositorioVigente = repositorio
        val permitido = permitido(contexto)
        preferencias(contexto).edit().putBoolean("activo", permitido).apply()
        val firebase = FirebaseMessaging.getInstance()
        firebase.isAutoInitEnabled = permitido
        if (permitido) {
            val token = Tasks.await(firebase.token, 5, TimeUnit.SECONDS)
            repositorio.registrarNotificaciones(token)
        } else {
            repositorio.registrarNotificaciones(null)
        }
    }

    fun actualizarToken(contexto: Context, token: String) {
        if (!activo(contexto) || !tieneSesionLocal(contexto)) return
        try { repositorio(contexto).registrarNotificaciones(token) }
        catch (fallo: FalloAcceso) { if (fallo.estado == 401) desactivarLocal(contexto) }
        catch (_: Exception) { /* Se confirma de nuevo al volver a abrir la app. */ }
    }

    fun desactivarLocal(contexto: Context) {
        preferencias(contexto).edit().remove("activo").apply()
        repositorioVigente = null
        contexto.getSystemService(NotificationManager::class.java).cancelAll()
        if (FirebaseApp.getApps(contexto).isEmpty()) return
        FirebaseMessaging.getInstance().apply {
            isAutoInitEnabled = false
            deleteToken()
        }
    }
}
