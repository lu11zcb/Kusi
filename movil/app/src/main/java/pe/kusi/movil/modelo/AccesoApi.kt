
package pe.kusi.movil.modelo

import java.net.CookieManager
import java.net.HttpCookie
import java.net.CookiePolicy
import java.net.HttpURLConnection
import java.net.URI
import org.json.JSONObject

data class Cuenta(
    val id: String,
    val nombre: String,
    val roles: Set<String>,
    val temporal: Boolean
)

class FalloAcceso(val estado: Int, mensaje: String) : Exception(mensaje)

/** Lo que ve el celular que salió de la cuenta porque se abrió en otro. */
const val MENSAJE_OTRO_CELULAR = "Tu cuenta se abrió en otro celular. Si quieres jugar aquí, vuelve a entrar."

/** HU13: dónde se recuerda la sesión en el celular (null = solo en memoria). */
interface AlmacenSesion {
    fun leer(): String?
    fun guardar(valor: String?)
}

/** Las cookies viven en memoria y, si el estudiante lo elige, en el almacén (HU13). */
class AccesoApi(private val django: String, private val edu: String, private val almacen: AlmacenSesion? = null) {

    private val cookies = CookieManager(null, CookiePolicy.ACCEPT_ORIGINAL_SERVER)

    /** Si es false, la sesión se olvida al cerrar la app. */
    var recordar: Boolean = true
        set(valor) { field = valor; persistir() }

    init {
        // Recupera la sesión guardada; Django sigue decidiendo si aún es válida.
        almacen?.leer()?.lines()?.forEach { linea ->
            val separador = linea.indexOf('=')
            if (separador > 0) {
                val cookie = HttpCookie(linea.substring(0, separador), linea.substring(separador + 1))
                cookie.path = "/"
                cookie.version = 0
                cookies.cookieStore.add(URI(django), cookie)
            }
        }
    }

    // Solo se guardan las cookies de Django necesarias para continuar la sesión.
    private fun persistir() {
        val destino = almacen ?: return
        val vigentes = cookies.cookieStore.get(URI(django)).filter { it.name in GUARDADAS && !it.hasExpired() }
        if (!recordar || vigentes.none { it.name == "sessionid" }) destino.guardar(null)
        else destino.guardar(vigentes.joinToString("\n") { it.name + "=" + it.value })
    }

    private fun olvidar() {
        cookies.cookieStore.removeAll()
        almacen?.guardar(null)
    }

    @Synchronized private fun solicitar(
        base: String,
        ruta: String,
        datos: JSONObject? = null,
        csrf: String? = null,
        educativo: Boolean = false
    ): JSONObject {
        val uri = URI(base.trimEnd('/') + ruta)
        val conexion = uri.toURL().openConnection() as HttpURLConnection

        conexion.connectTimeout = 5000
        conexion.readTimeout = 10000
        conexion.instanceFollowRedirects = false
        conexion.useCaches = false
        conexion.setRequestProperty("Accept", "application/json")

        cookies.get(uri, emptyMap()).forEach { (clave, valores) ->
            conexion.setRequestProperty(clave, valores.joinToString("; "))
        }

        if (datos != null) {
            conexion.requestMethod = "POST"
            conexion.doOutput = true
            conexion.setRequestProperty("Content-Type", "application/json")
            if (csrf != null) {
                conexion.setRequestProperty(if (educativo) "X-XSRF-TOKEN" else "X-CSRFToken", csrf)
            }
        }

        try {
            if (datos != null) {
                conexion.outputStream.use {
                    it.write(datos.toString().toByteArray(Charsets.UTF_8))
                }
            }

            val estado = conexion.responseCode
            cookies.put(uri, conexion.headerFields.filterKeys { it != null })
            persistir()

            val flujo = if (estado in 200..299) {
                conexion.inputStream
            } else {
                conexion.errorStream
            }

            val texto = flujo?.use {
                String(it.readBytes(), Charsets.UTF_8)
            } ?: "{}"

            if (texto.length > 131072) {
                throw FalloAcceso(502, "La respuesta del servidor no es válida.")
            }

            val resultado = try {
                JSONObject(texto)
            } catch (_: Exception) {
                throw FalloAcceso(502, "La respuesta del servidor no es válida.")
            }

            if (estado !in 200..299) {
                throw FalloAcceso(
                    estado,
                    resultado.optString(
                        "mensaje",
                        "No se pudo completar la operación."
                    )
                )
            }

            return resultado
        } catch (fallo: FalloAcceso) {
            throw fallo
        } catch (_: Exception) {
            throw FalloAcceso(
                0,
                "No se pudo conectar. Comprueba la conexión y vuelve a intentarlo."
            )
        } finally {
            conexion.disconnect()
        }
    }

    private fun cuenta(datos: JSONObject): Cuenta? {
        val usuario = datos.optJSONObject("usuario") ?: return null
        val rolesJson = usuario.optJSONArray("roles") ?: return null

        val roles = (0 until rolesJson.length())
            .map { rolesJson.getString(it) }
            .toSet()

        return Cuenta(
            id = usuario.optString("id").takeIf { it.isNotBlank() }
                ?: return null,
            nombre = usuario.optString("nombre").takeIf { it.isNotBlank() }
                ?: return null,
            roles = roles,
            temporal = usuario.optBoolean("debe_cambiar_contrasena", false)
        )
    }

    private fun enviar(ruta: String, datos: JSONObject): JSONObject {
        val csrf = solicitar(django, "/api/acceso/sesion/")
            .optString("csrf_token")
            .takeIf { it.isNotBlank() }
            ?: throw FalloAcceso(403, "No se pudo validar la solicitud.")

        return solicitar(django, ruta, datos, csrf)
    }

    /** Si la sesión guardada caducó, se borra del celular. Si la cuenta se abrió en otro celular, se dice. */
    fun sesion(): Cuenta? {
        val datos = solicitar(django, "/api/acceso/sesion/")
        val actual = cuenta(datos)
        if (actual == null) {
            olvidar()
            if (datos.optString("motivo") == "otro_celular") throw FalloAcceso(401, MENSAJE_OTRO_CELULAR)
        }
        return actual
    }

    /**
     * HU12: el estudiante ingresa con su DNI y la contraseña que le dio su docente.
     * Si la cuenta ya está abierta en otro celular, Django responde 409 y la app pregunta; con [usarAqui],
     * el niño entra aquí y el otro celular sale de la cuenta.
     */
    fun ingresar(dni: String, contrasena: String, usarAqui: Boolean = false): Cuenta =
        cuenta(
            enviar(
                "/api/acceso/ingreso/",
                JSONObject()
                    .put("dni", dni.trim())
                    .put("contrasena", contrasena)
                    .apply { if (usarAqui) put("usar_aqui", true) }
            )
        ) ?: throw FalloAcceso(401, "No se pudo iniciar sesión.")

    fun cambiar(
        actual: String,
        nueva: String,
        confirmacion: String
    ): Cuenta =
        cuenta(
            enviar(
                "/api/acceso/contrasena/",
                JSONObject()
                    .put("contrasena_actual", actual)
                    .put("nueva_contrasena", nueva)
                    .put("confirmacion", confirmacion)
            )
        ) ?: throw FalloAcceso(401, "Debes volver a ingresar.")

    fun validarEstudiante(): Cuenta =
        cuenta(solicitar(edu, "/api/edu/acceso/estudiante/"))
            ?: throw FalloAcceso(401, "Debes volver a ingresar.")

    fun registrarNotificaciones(token: String?) {
        escribirJuego("/api/edu/estudiante/notificaciones/", JSONObject().put("token", token ?: JSONObject.NULL))
    }

    fun juegoAsignado(id: String): JuegoDisponible {
        val juego = solicitar(edu, rutaJuego(id))
        val paquete = juego.getString("paquete")
        require(juego.getString("id") == id)
        mensajePaqueteJuego(paquete)
        return JuegoDisponible(id, juego.getString("titulo"), paquete)
    }

    /** La sesión de Django viaja también a Spring por el mismo host. */
    fun juegosDePrueba(): List<JuegoDisponible> {
        val lista = solicitar(edu, "/api/edu/estudiante/juegos/").getJSONArray("juegos")
        require(lista.length() <= 5)
        return (0 until lista.length()).map { indice ->
            val juego = lista.getJSONObject(indice)
            val paquete = juego.getString("paquete")
            mensajePaqueteJuego(paquete)
            JuegoDisponible(juego.getString("id"), juego.getString("titulo"), paquete, juego.optBoolean("nuevo"))
        }
    }

    /** Los puntos propios y, si el niño tiene sección, el podio y la meta de su salón (los calcula Spring). */
    fun logrosEstudiante(): EstadoLogrosInfantil {
        val datos = solicitar(edu, "/api/edu/estudiante/logros/")
        val cursos = datos.getJSONArray("cursos")
        val resumen = ResumenLogrosInfantil(
            puntos = datos.getLong("puntos"),
            retos = datos.getLong("retos"),
            primeraAventura = datos.optBoolean("primera_aventura"),
            cursos = List(cursos.length()) { indice ->
                val curso = cursos.getJSONObject(indice)
                ProgresoCursoInfantil(curso.getString("nombre"), curso.getLong("puntos"), curso.getLong("retos"))
            },
        )
        val ranking = datos.optJSONObject("ranking")?.let { salon ->
            val podio = salon.getJSONArray("podio")
            RankingSalonInfantil(List(podio.length()) { indice ->
                val puesto = podio.getJSONObject(indice)
                val accesorios = puesto.optJSONArray("accesorios")
                PuestoSalonInfantil(puesto.getString("nombre_corto"), puesto.getLong("puntos"), puesto.getBoolean("es_mi_puesto"),
                    puesto.optInt("pelaje", 0), List(accesorios?.length() ?: 0) { accesorios!!.getString(it) })
            }, salon.getLong("mis_puntos"))
        }
        val meta = datos.optJSONObject("meta_salon")?.let {
            MetaSalonInfantil(it.getLong("puntos_del_salon"), it.getLong("objetivo"))
        }
        return EstadoLogrosInfantil(resumen, ranking = ranking, metaSalon = meta)
    }

    fun leerSonido(): PreferenciaSonido =
        preferenciaSonido(solicitar(edu, "/api/edu/estudiante/sonido/"))

    fun guardarSonido(sonido: PreferenciaSonido): PreferenciaSonido =
        preferenciaSonido(escribirJuego("/api/edu/estudiante/sonido/",
            JSONObject().put("silenciado", sonido.silenciado).put("volumen", sonido.volumen)))

    private fun preferenciaSonido(datos: JSONObject): PreferenciaSonido {
        val volumen = datos.getInt("volumen")
        require(volumen in 0..100)
        return PreferenciaSonido(datos.getBoolean("silenciado"), volumen)
    }

    /** Guarda el cuy del niño en Spring para que sus compañeros lo vean en el podio. */
    fun guardarApariencia(pelaje: Int, accesorios: List<String>) {
        val respuesta = escribirJuego("/api/edu/estudiante/apariencia/",
            JSONObject().put("pelaje", pelaje).put("accesorios", org.json.JSONArray(accesorios)))
        if (!respuesta.optBoolean("guardado")) throw FalloAcceso(502, "No se pudo guardar tu cuy.")
    }

    /** El saldo y las prendas a la venta. Spring calcula el saldo con los movimientos de monedas del estudiante. */
    fun tiendaEstudiante(): EstadoTiendaInfantil {
        val saldo = solicitar(edu, "/api/edu/estudiante/monedas/").getLong("saldo")
        val lista = solicitar(edu, "/api/edu/estudiante/tienda/").getJSONArray("prendas")
        return EstadoTiendaInfantil(saldo = saldo, prendas = List(lista.length()) { indice ->
            val prenda = lista.getJSONObject(indice)
            PrendaTiendaInfantil(prenda.getString("id"), prenda.getString("nombre"), prenda.getInt("precio"),
                prenda.getBoolean("comprada"), prenda.optBoolean("desbloqueada"))
        })
    }

    /** Compra una prenda y devuelve el saldo que quedó. Spring la rechaza si no alcanza o si ya es del niño (409). */
    fun comprarPrenda(id: String): Long {
        val respuesta = escribirJuego("/api/edu/estudiante/tienda/compras/", JSONObject().put("prenda_id", id))
        if (respuesta.optString("prenda_id") != id || !respuesta.has("saldo")) throw FalloAcceso(502, "No se pudo confirmar tu compra.")
        return respuesta.getLong("saldo")
    }

    fun consultarAvanceJuego(juegoId: String): AvanceJuego? {
        val datos = solicitar(edu, rutaJuego(juegoId) + "avance/")
        return datos.optJSONObject("avance")?.let(::leerAvanceJuego)
    }

    fun guardarAvanceJuego(juegoId: String, punto: PuntoPausa): AvanceJuego {
        val respuesta = escribirJuego(rutaJuego(juegoId) + "avance/", JSONObject()
            .put("partida", punto.partida).put("orden", punto.orden).put("nivel", punto.nivel))
        val avance = leerAvanceJuego(respuesta.getJSONObject("avance"))
        if (!respuesta.optBoolean("guardado") || avance.juegoId != juegoId || avance.partida.getString("id") != punto.partida ||
            avance.partida.getInt("orden") != punto.orden) throw FalloAcceso(502, "No se pudo confirmar tu avance.")
        return avance
    }

    fun marcarJuegoVisto(juegoId: String) {
        if (!escribirJuego(rutaJuego(juegoId) + "visto/", JSONObject()).optBoolean("guardado"))
            throw FalloAcceso(502, "No se pudo confirmar la actividad abierta.")
    }

    private fun rutaJuego(id: String): String {
        require(id.matches(Regex("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")))
        return "/api/edu/estudiante/juegos/" + id + "/"
    }

    private fun escribirJuego(ruta: String, datos: JSONObject): JSONObject {
        val csrf = solicitar(edu, "/api/edu/acceso/csrf/").optString("csrf_token").takeIf { it.isNotBlank() }
            ?: throw FalloAcceso(403, "No se pudo comprobar la seguridad del avance.")
        return solicitar(edu, ruta, datos, csrf, educativo = true)
    }

    fun guardarAvisoJuego(aviso: JSONObject): JSONObject {
        require(avisoJuegoValido(aviso))
        val csrf = solicitar(edu, "/api/edu/acceso/csrf/").optString("csrf_token").takeIf { it.isNotBlank() }
            ?: throw FalloAcceso(403, "No se pudo comprobar la seguridad del avance.")
        val datos = solicitar(edu, "/api/edu/partidas/avisos/", JSONObject().put("aviso", aviso), csrf, educativo = true)
        val resumen = datos.getJSONObject("resumen")
        if (!datos.optBoolean("guardado") || resumen.optString("partida") != aviso.getString("partida") ||
            resumen.optInt("ayudas_usadas", -1) < 0 || resumen.optInt("niveles_completados", -1) !in 0..5) {
            throw FalloAcceso(502, "No se pudo confirmar el avance guardado.")
        }
        return resumen
    }

    /** Aunque falle la red, el celular olvida la sesión. */
    fun salir() {
        try {
            enviar("/api/acceso/salida/", JSONObject())
        } finally {
            olvidar()
        }
    }

    private companion object {
        val GUARDADAS = setOf("sessionid", "csrftoken")
    }
}
