package pe.kusi.movil.vista

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import pe.kusi.movil.MainActivity
import pe.kusi.movil.R
import pe.kusi.movil.modelo.FalloAcceso
import pe.kusi.movil.modelo.NotificacionAventura
import pe.kusi.movil.modelo.remoto.MensajeriaKusi
import java.net.HttpURLConnection
import java.net.URI

@Composable
fun PermisoAventuras(sincronizar: () -> Unit) {
    val contexto = LocalContext.current
    val preferencias = remember(contexto) { contexto.getSharedPreferences("kusi_notificaciones", Context.MODE_PRIVATE) }
    var explicar by remember {
        mutableStateOf(Build.VERSION.SDK_INT >= 33 && !MensajeriaKusi.permitido(contexto) &&
            !preferencias.getBoolean("permiso_atendido", false))
    }
    val permiso = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { sincronizar() }
    if (!explicar) return
    fun cerrar() {
        preferencias.edit().putBoolean("permiso_atendido", true).apply()
        explicar = false
    }
    AlertDialog(
        onDismissRequest = ::cerrar,
        title = { Text("¿Te avisamos cuando haya un juego?") },
        text = { Text("Kusi te avisa cuando tu profe te deja una aventura nueva.") },
        confirmButton = { TextButton(onClick = {
            cerrar()
            permiso.launch(Manifest.permission.POST_NOTIFICATIONS)
        }) { Text("Sí, avísame") } },
        dismissButton = { TextButton(onClick = ::cerrar) { Text("Ahora no") } },
    )
}

class ServicioAventuras : FirebaseMessagingService() {
    override fun onNewToken(token: String) = MensajeriaKusi.actualizarToken(this, token)

    @SuppressLint("MissingPermission") // Se comprueba el permiso antes de construir y antes de publicar.
    override fun onMessageReceived(message: RemoteMessage) {
        if (!MensajeriaKusi.activo(this)) return
        val aviso = NotificacionAventura.leer(message.data) ?: return
        val repositorio = MensajeriaKusi.repositorio(this)
        // Con «Recordarme» desactivado, el servidor ya comprobó la sesión
        // al enviar. La imagen de Kusi permite mostrar el aviso sin restaurarla.
        val juego = try { if (MensajeriaKusi.tieneSesionLocal(this)) repositorio.juegoAsignado(aviso.id) else null }
        catch (fallo: FalloAcceso) {
            if (fallo.estado in listOf(401, 403, 404)) return
            null
        } catch (_: Exception) { null }
        val portada = aviso.portada(repositorio.direcciones.juego, juego?.paquete)?.let(::descargarPortada)
            ?: BitmapFactory.decodeResource(resources, aviso.ilustracion, BitmapFactory.Options().apply { inSampleSize = 2 })
        val cara = BitmapFactory.decodeResource(resources, R.drawable.kusi_emblema, BitmapFactory.Options().apply { inSampleSize = 2 })
        val sonido = Uri.parse("android.resource://" + packageName + "/raw/kusi_yee")
        val gestor = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) {
            gestor.createNotificationChannel(NotificationChannel(CANAL, "Aventuras nuevas", NotificationManager.IMPORTANCE_HIGH).apply {
                setSound(sonido, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build())
            })
        }
        val destino = Intent(this, MainActivity::class.java)
            .setAction(NotificacionAventura.EXTRA_JUEGO)
            .setData(Uri.parse("kusi://aventura/" + aviso.id))
            .putExtra(NotificacionAventura.EXTRA_JUEGO, aviso.id)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val tocar = PendingIntent.getActivity(this, 0, destino, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notificacion = NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_aventura_notificacion)
            .setColor(0xFFEB782F.toInt())
            .setLargeIcon(cara)
            .setContentTitle(aviso.titulo)
            .setContentText(aviso.texto)
            .setStyle(NotificationCompat.BigPictureStyle().bigPicture(portada).setSummaryText(aviso.texto))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setSound(sonido)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setAutoCancel(true)
            .setContentIntent(tocar)
            .addAction(0, "Jugar ahora", tocar)
            .build()
        if (MensajeriaKusi.activo(this)) gestor.notify(aviso.id, 1, notificacion)
    }

    private fun descargarPortada(url: String): Bitmap? = try {
        val conexion = URI(url).toURL().openConnection() as HttpURLConnection
        try {
            conexion.instanceFollowRedirects = false
            conexion.connectTimeout = 2000
            conexion.readTimeout = 2000
            if (conexion.responseCode != 200 || conexion.contentType?.startsWith("image/") != true) null
            else conexion.inputStream.use { flujo ->
                val limite = 4 * 1024 * 1024
                val salida = java.io.ByteArrayOutputStream()
                val bloque = ByteArray(8192)
                while (salida.size() <= limite) {
                    val leidos = flujo.read(bloque)
                    if (leidos < 0) break
                    salida.write(bloque, 0, leidos)
                }
                val bytes = salida.toByteArray()
                val tamano = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size, tamano)
                if (bytes.size > limite || tamano.outWidth !in 1..8192 || tamano.outHeight !in 1..8192) null
                else {
                    val opciones = BitmapFactory.Options()
                    while (maxOf(tamano.outWidth, tamano.outHeight) / maxOf(1, opciones.inSampleSize) > 1024)
                        opciones.inSampleSize = maxOf(1, opciones.inSampleSize) * 2
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, opciones)
                }
            }
        } finally { conexion.disconnect() }
    } catch (_: Exception) { null }

    private companion object { const val CANAL = "aventuras_nuevas" }
}
