package pe.kusi.movil.modelo

import pe.kusi.movil.R

data class NotificacionAventura(val id: String, val tituloJuego: String) {
    val titulo = "¡Una aventura nueva!"
    val texto = "Tu profe te dejó «" + tituloJuego + "». ¡Vamos a jugar!"
    val ilustracion = R.drawable.kusi_celebracion_v2

    fun portada(urlJuego: String, paquete: String?) = portadaDelJuego(urlJuego, paquete)

    companion object {
        const val EXTRA_JUEGO = "pe.kusi.movil.JUEGO_NOTIFICADO"
        private val uuid = Regex("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
        fun idValido(id: String?) = id?.takeIf(uuid::matches)
        fun leer(datos: Map<String, String>): NotificacionAventura? {
            val id = idValido(datos["juego_id"]) ?: return null
            val titulo = datos["titulo"]?.takeIf { it.isNotBlank() } ?: return null
            return NotificacionAventura(id, titulo)
        }
    }
}
