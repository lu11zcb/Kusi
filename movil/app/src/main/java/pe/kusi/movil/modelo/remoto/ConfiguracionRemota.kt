package pe.kusi.movil.modelo.remoto

import android.content.Context
import com.google.android.gms.tasks.Tasks
import com.google.firebase.FirebaseApp
import com.google.firebase.remoteconfig.FirebaseRemoteConfig
import com.google.firebase.remoteconfig.FirebaseRemoteConfigSettings
import pe.kusi.movil.modelo.DireccionesRemotas
import java.util.concurrent.TimeUnit

/**
 * Lee en Firebase (Remote Config) las direcciones del servidor. Sin google-services.json (por ejemplo, en una copia
 * del repositorio, que es público y no lo trae) Firebase no arranca y la app usa las direcciones compiladas.
 */
class ConfiguracionRemota(private val contexto: Context) {
    /** Se llama fuera del hilo de la pantalla: espera a Firebase como máximo [ESPERA_SEGUNDOS]. */
    fun leer(): DireccionesRemotas? {
        if (FirebaseApp.getApps(contexto).isEmpty()) return null
        val configuracion = FirebaseRemoteConfig.getInstance()
        // Al volver a abrir la app se pregunta otra vez, para que una dirección nueva llegue en menos de un minuto
        // (Firebase, por defecto, pregunta cada 12 horas). Se espera a que quede puesto antes de preguntar.
        val ajustes = FirebaseRemoteConfigSettings.Builder()
            .setMinimumFetchIntervalInSeconds(INTERVALO_MINIMO_SEGUNDOS).build()
        try {
            Tasks.await(configuracion.setConfigSettingsAsync(ajustes), ESPERA_SEGUNDOS, TimeUnit.SECONDS)
            Tasks.await(configuracion.fetchAndActivate(), ESPERA_SEGUNDOS, TimeUnit.SECONDS)
        } catch (_: Exception) {
            // Sin internet o lento: valen las últimas direcciones que Firebase dejó guardadas en el celular.
        }
        return guardadas()
    }

    fun guardadas(): DireccionesRemotas? {
        if (FirebaseApp.getApps(contexto).isEmpty()) return null
        val configuracion = FirebaseRemoteConfig.getInstance()
        return DireccionesRemotas(configuracion.getString("url_servidor"), configuracion.getString("url_juego"))
    }

    private companion object {
        const val ESPERA_SEGUNDOS = 5L
        const val INTERVALO_MINIMO_SEGUNDOS = 30L
    }
}
