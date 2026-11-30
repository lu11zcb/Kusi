package pe.kusi.movil

import android.content.SharedPreferences
import com.sun.net.httpserver.HttpServer
import java.lang.reflect.Proxy
import java.net.InetSocketAddress
import org.junit.Assert.*
import org.junit.Test
import pe.kusi.movil.modelo.AlmacenSesion
import pe.kusi.movil.modelo.DireccionesRemotas
import pe.kusi.movil.modelo.DireccionesServidor
import pe.kusi.movil.modelo.KusiRepositorio

/** Si el túnel cambia de dirección, la app usa la que Luis escribe en Firebase. Servidores SIMULADOS. */
class DireccionesServidorTest {
    private val compiladas = DireccionesServidor("http://10.0.2.2:8000", "http://10.0.2.2:8080", "http://10.0.2.2:5174")

    @Test fun firebase_cambia_el_servidor_de_django_y_spring_y_el_del_juego() {
        val remotas = DireccionesRemotas(" https://panel-nuevo.trycloudflare.com/ ", "https://juego-nuevo.trycloudflare.com")
        assertEquals(
            DireccionesServidor(
                "https://panel-nuevo.trycloudflare.com", "https://panel-nuevo.trycloudflare.com",
                "https://juego-nuevo.trycloudflare.com",
            ),
            compiladas.conRemotas(remotas),
        )
    }

    @Test fun lo_vacio_o_mal_escrito_deja_las_direcciones_compiladas() {
        assertEquals(compiladas, compiladas.conRemotas(null))
        assertEquals(compiladas, compiladas.conRemotas(DireccionesRemotas("", "")))
        assertEquals(compiladas, compiladas.conRemotas(DireccionesRemotas("panel.trycloudflare.com", "ftp://juego.pe")))
        assertEquals(compiladas, compiladas.conRemotas(DireccionesRemotas("https://", "https:// con espacios")))
        // Solo cambia lo que está bien escrito.
        assertEquals(
            compiladas.copy(juego = "https://juego.trycloudflare.com"),
            compiladas.conRemotas(DireccionesRemotas("nada", "https://juego.trycloudflare.com")),
        )
    }

    /** El niño entró con la dirección vieja; con la nueva, Django recibe la misma sesión y no tiene que volver a entrar. */
    @Test fun simulado_la_sesion_recordada_sigue_con_la_direccion_nueva() {
        val cuenta = "{\"id\":\"ficticio\",\"nombre\":\"Estudiante SIMULADO\",\"roles\":[\"estudiante\"],\"debe_cambiar_contrasena\":false}"
        val servidor = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        servidor.createContext("/") { intercambio ->
            val conSesion = intercambio.requestHeaders.getFirst("Cookie")?.contains("sessionid=sesionficticia") == true
            val respuesta = when (intercambio.requestURI.path) {
                "/api/acceso/sesion/" -> {
                    intercambio.responseHeaders.add("Set-Cookie", "csrftoken=ficticio; Path=/")
                    "{\"usuario\":" + (if (conSesion) cuenta else "null") + ",\"csrf_token\":\"token-simulado\"}"
                }
                "/api/acceso/ingreso/" -> {
                    intercambio.responseHeaders.add("Set-Cookie", "sessionid=sesionficticia; Path=/; HttpOnly")
                    "{\"usuario\":$cuenta}"
                }
                else -> error("Ruta SIMULADA no prevista")
            }
            val bytes = respuesta.toByteArray()
            intercambio.sendResponseHeaders(200, bytes.size.toLong()); intercambio.responseBody.use { it.write(bytes) }; intercambio.close()
        }
        servidor.start()
        try {
            val almacen = object : AlmacenSesion {
                var valor: String? = null
                override fun leer() = valor
                override fun guardar(valor: String?) { this.valor = valor }
            }
            // La misma máquina con otro nombre: «localhost» en vez de 127.0.0.1, como un túnel nuevo.
            val puerto = servidor.address.port
            val vieja = "http://127.0.0.1:$puerto"
            val nueva = "http://localhost:$puerto"
            var remotas: DireccionesRemotas? = null
            val repositorio = KusiRepositorio(DireccionesServidor(vieja, vieja, vieja), almacen, preferenciasVacias()) { remotas }

            repositorio.recordar = true
            assertEquals("ficticio", repositorio.ingresar("70000001", "ficticia", false).id)

            // Sin nada en Firebase, nada cambia.
            repositorio.actualizarDirecciones()
            assertEquals(vieja, repositorio.direcciones.django)

            remotas = DireccionesRemotas(nueva, nueva)
            repositorio.actualizarDirecciones()
            assertEquals(DireccionesServidor(nueva, nueva, nueva), repositorio.direcciones)
            assertEquals("ficticio", repositorio.sesion()?.id)
        } finally { servidor.stop(0) }
    }

    // El cuy del vestidor no se usa en estas pruebas.
    private fun preferenciasVacias(): SharedPreferences = Proxy.newProxyInstance(
        javaClass.classLoader, arrayOf(SharedPreferences::class.java),
    ) { _, _, _ -> null } as SharedPreferences
}
