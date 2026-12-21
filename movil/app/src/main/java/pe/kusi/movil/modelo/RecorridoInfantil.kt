package pe.kusi.movil.modelo

import pe.kusi.movil.R

// Contrato de estados visuales del recorrido del Sprint 2.
data class EstadoEntradaKusi(val cuenta: Cuenta?, val ocupado: Boolean = false, val mensaje: String? = null, val validado: Boolean = false, val iniciando: Boolean = false, val claveTemporalDisponible: Boolean = false, val cuentaEnUso: Int = 0)
/** Solo datos para dibujar. La autorización y la carga pertenecen al servicio del alumno. */
data class AventuraInfantil(val id: String, val titulo: String, val curso: String, val meta: String, val consigna: String, val portada: Int = R.drawable.kusi_feria_v2, val paquete: String? = null, val icono: Int = R.drawable.ic_kusi_compass, val nuevo: Boolean = false, val enPausa: Boolean = false, val portadaUrl: String? = null)
data class EstadoBibliotecaInfantil(val aventuras: List<AventuraInfantil> = emptyList(), val cargando: Boolean = false, val error: String? = null)
data class EstadoCierreInfantil(val completados: Int? = null, val total: Int? = null, val guardando: Boolean = false, val error: String? = null, val guardado: Boolean = false, val puntos: Int? = null, val monedas: Int? = null, val sinConexion: Boolean = false)
data class PreferenciaSonido(val silenciado: Boolean = false, val volumen: Int = 50)

/** Una prenda a la venta en la tienda de «Mi cuy», tal como la devuelve Spring. */
data class PrendaTiendaInfantil(val id: String, val nombre: String, val precio: Int, val comprada: Boolean, val desbloqueada: Boolean = false)
/** El saldo y las prendas a la venta. `comprando` es el id de la prenda que se está comprando. */
data class EstadoTiendaInfantil(
    val saldo: Long? = null,
    val prendas: List<PrendaTiendaInfantil> = emptyList(),
    val cargando: Boolean = false,
    val comprando: String? = null,
    val error: String? = null,
)

data class ProgresoCursoInfantil(val nombre: String, val puntos: Long, val retos: Long)
data class ResumenLogrosInfantil(
    val puntos: Long, val retos: Long, val cursos: List<ProgresoCursoInfantil>, val primeraAventura: Boolean = false,
)
data class PuestoSalonInfantil(
    val nombreCorto: String,
    val puntos: Long,
    val esMiPuesto: Boolean = false,
    val pelaje: Int = 0,
    val accesorios: List<String> = emptyList(),
)
/** Podio en el orden del servidor. Una lista vacía representa un salón sin puntos. */
data class RankingSalonInfantil(val podio: List<PuestoSalonInfantil>, val misPuntos: Long)
data class MetaSalonInfantil(val puntosDelSalon: Long, val objetivo: Long)

data class EstadoLogrosInfantil(
    val resumen: ResumenLogrosInfantil? = null,
    val cargando: Boolean = false,
    val error: String? = null,
    val ranking: RankingSalonInfantil? = null,
    val metaSalon: MetaSalonInfantil? = null,
)

/** Los cursos conservan el mismo significado visual que en el panel docente,
 * con las siluetas sólidas ya incluidas para la app. No depende del orden de las tarjetas. */
fun iconoCursoInfantil(nombre: String, clasificacion: Boolean): Int {
    val curso = java.text.Normalizer.normalize(nombre, java.text.Normalizer.Form.NFD)
        .replace(Regex("\\p{M}+"), "").lowercase(java.util.Locale.ROOT)
    return when {
        curso.contains("matematica") -> R.drawable.ic_calculator
        curso.contains("comunicacion") -> R.drawable.ic_chat_circle_text
        curso.contains("personal social") -> R.drawable.ic_users
        curso.contains("ciencia") -> R.drawable.ic_flask
        curso.contains("arte") -> R.drawable.ic_palette
        curso.contains("religiosa") -> R.drawable.ic_hands_praying
        curso.contains("ingles") -> R.drawable.ic_globe_hemisphere_west
        clasificacion -> R.drawable.ic_kusi_basket
        else -> R.drawable.ic_kusi_compass
    }
}
