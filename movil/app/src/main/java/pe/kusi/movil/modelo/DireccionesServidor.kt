package pe.kusi.movil.modelo

import java.net.URI

/**
 * Dónde están Django (la cuenta), Spring (los juegos y el avance) y el servidor del juego.
 * El APK trae unas compiladas (-PKUSI_DJANGO_URL, -PKUSI_EDU_URL y -PKUSI_JUEGO_URL). Si el túnel cambia de
 * dirección, Luis escribe las nuevas en Firebase (Remote Config) y la app las usa sin instalar un APK nuevo.
 */
data class DireccionesServidor(val django: String, val edu: String, val juego: String) {
    /**
     * Las compiladas con lo que diga Firebase. «url_servidor» es la dirección del túnel del panel: su proxy lleva
     * /api/ a Django y /api/edu/ a Spring, así que vale para los dos. Lo vacío o mal escrito no cambia nada.
     */
    fun conRemotas(remotas: DireccionesRemotas?): DireccionesServidor {
        val servidor = direccionValida(remotas?.servidor)
        val juego = direccionValida(remotas?.juego)
        return DireccionesServidor(servidor ?: django, servidor ?: edu, juego ?: this.juego)
    }
}

/** Lo que Luis escribe en Firebase: «url_servidor» (el túnel del panel) y «url_juego» (el túnel del juego). */
data class DireccionesRemotas(val servidor: String?, val juego: String?)

/** Una dirección http o https con su servidor, sin la barra final; null si está vacía o mal escrita. */
fun direccionValida(texto: String?): String? {
    val limpia = texto?.trim()?.trimEnd('/') ?: return null
    if (limpia.isEmpty()) return null
    val uri = try { URI(limpia) } catch (_: Exception) { return null }
    if (uri.scheme !in setOf("https", "http") || uri.host.isNullOrBlank()) return null
    return limpia
}
