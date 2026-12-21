package pe.kusi.movil

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import pe.kusi.movil.modelo.NotificacionAventura

class NotificacionAventuraTest {
    @Test fun armaTextoYUsaElIdDelTrabajoParaLaPortada() {
        val aviso = NotificacionAventura.leer(mapOf(
            "juego_id" to "12345678-1234-1234-1234-123456789abc", "titulo" to "El bosque",
        ))
        assertNotNull(aviso)
        requireNotNull(aviso)
        assertEquals("¡Una aventura nueva!", aviso.titulo)
        assertEquals("Tu profe te dejó «El bosque». ¡Vamos a jugar!", aviso.texto)
        assertEquals("https://juego.example/taller/trabajos/abcdef12-1234-1234-1234-123456789abc/portada.png",
            aviso.portada("https://juego.example", """{"trabajo":"abcdef12-1234-1234-1234-123456789abc"}"""))
        assertNull(aviso.portada("https://juego.example", """{"familia":"laberinto"}"""))
        assertEquals(R.drawable.kusi_celebracion_v2, aviso.ilustracion)
        assertNull(NotificacionAventura.leer(mapOf("juego_id" to "../mal", "titulo" to "El bosque")))
    }
}
