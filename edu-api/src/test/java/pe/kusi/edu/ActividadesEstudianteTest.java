package pe.kusi.edu;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pe.kusi.edu.model.*;
import pe.kusi.edu.repository.*;
import pe.kusi.edu.service.*;
import java.util.*;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import static org.hamcrest.Matchers.contains;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:kusi_actividades;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1", "spring.config.import="})
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ActividadesEstudianteTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate jdbc;
    @Autowired SeccionRepository secciones;
    @Autowired AsignacionDocenteRepository asignaciones;
    @Autowired VinculoEstudianteRepository vinculos;
    @Autowired SolicitudPropuestaRepository solicitudes;
    @Autowired PropuestaRepository propuestas;
    @Autowired GeneracionRepository generaciones;
    @Autowired PartidasService partidas;
    @Autowired ActividadesEstudianteService actividades;
    @MockitoBean DjangoInternoClient django;
    @MockitoBean NotificadorFirebase firebase;
    @Autowired GeneracionesService servicioGeneraciones;
    UUID docente, estudiante, otro, curso, actividad;
    Seccion seccion;
    Generacion juego;
    static final String CSRF = "csrf-sintetico-avance";
    private static final String ESTUDIANTE = "/api/edu/estudiante/";
    private static final String AVISOS = "/api/edu/partidas/avisos/";

    @BeforeEach void preparar() {
        docente = UUID.randomUUID(); estudiante = UUID.randomUUID(); otro = UUID.randomUUID(); curso = UUID.randomUUID();
        seccion = secciones.saveAndFlush(new Seccion("Sección " + UUID.randomUUID(), 1, 2026));
        asignaciones.saveAndFlush(new AsignacionDocente(docente, curso, seccion, 2026, docente));
        vinculos.saveAndFlush(new VinculoEstudiante(estudiante, seccion, 2026, docente));
        actividad = UUID.randomUUID();
        solicitudes.saveAndFlush(new SolicitudPropuesta(actividad, docente, curso, seccion.getId(), "Animales", null, "refuerzo", null));
        Propuesta propuesta = propuestas.saveAndFlush(new Propuesta(actividad, 1, "docente", null, null, "Reconocer", "docente", "Animales", "[]", "[]", "[]", "[]", null, null, null));
        juego = enviar(new Generacion(actividad, propuesta.getId(), 1), 3);
        when(django.validarSesion("estudiante")).thenReturn(Map.of("id", estudiante.toString(), "roles", List.of("estudiante")));
        when(django.validarSesion("otro")).thenReturn(Map.of("id", otro.toString(), "roles", List.of("estudiante")));
        when(django.validarSesion("docente")).thenReturn(Map.of("id", docente.toString(), "roles", List.of("docente")));
        when(django.validarSesion("ajeno")).thenReturn(Map.of("id", UUID.randomUUID().toString(), "roles", List.of("docente")));
        when(django.validarSesion("admin")).thenReturn(Map.of("id", docente.toString(), "roles", List.of("administrador", "docente")));
        when(django.validarCuenta(estudiante, "estudiante")).thenReturn(Map.of("nombre", "Estudiante de prueba"));
        when(django.validarCuenta(otro, "estudiante")).thenReturn(Map.of("nombre", "Estudiante posterior"));
    }

    @Test void alEnviarSeNotificaSoloAlEstudianteDeLaSeccionConSesionVigente() throws Exception {
        Seccion ajena = secciones.saveAndFlush(new Seccion("Otra " + UUID.randomUUID(), 1, 2026));
        vinculos.saveAndFlush(new VinculoEstudiante(otro, ajena, 2026, docente));
        enviar(ESTUDIANTE + "notificaciones/", "estudiante", json.createObjectNode().put("token", "token-de-la-seccion"))
                .andExpect(status().isOk());
        enviar(ESTUDIANTE + "notificaciones/", "otro", json.createObjectNode().put("token", "token-de-otra-seccion"))
                .andExpect(status().isOk());
        when(firebase.habilitado()).thenReturn(true);
        Generacion nueva = new Generacion(actividad, juego.getPropuestaId(), 2);
        nueva.guardarPaquete(juego.getPaquete());
        nueva.registrarEstado("lista", null);
        UUID id = generaciones.saveAndFlush(nueva).getId();
        when(firebase.enviar("token-de-la-seccion", id, "Animales")).thenReturn(true);
        servicioGeneraciones.publicar(docente, id);
        verify(firebase, timeout(3000)).enviar("token-de-la-seccion", id, "Animales");
        verify(firebase, never()).enviar(eq("token-de-otra-seccion"), any(), anyString());
        leer(ESTUDIANTE + "juegos/" + id + "/", "estudiante").andExpect(status().isOk());
        leer(ESTUDIANTE + "juegos/" + id + "/", "otro").andExpect(status().isNotFound());
    }

    @Test void otroCelularPuedeRetirarElTokenDeLaSesionRevocada() throws Exception {
        String ruta = ESTUDIANTE + "notificaciones/";
        enviar(ruta, "estudiante", json.createObjectNode().put("token", "token-anterior")).andExpect(status().isOk());
        when(django.validarSesion("estudiante")).thenThrow(new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.UNAUTHORIZED));
        when(django.validarSesion("sesion-nueva")).thenReturn(Map.of("id", estudiante.toString(), "roles", List.of("estudiante")));
        enviar(ruta, "sesion-nueva", json.createObjectNode().putNull("token")).andExpect(status().isOk());
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.tokens_notificacion_estudiante where estudiante_id = ?",
                Integer.class, estudiante));
        enviar(ruta, "sesion-nueva", json.createObjectNode().put("token", "token-nuevo")).andExpect(status().isOk());
        enviar(ruta, "estudiante", json.createObjectNode().putNull("token")).andExpect(status().isUnauthorized());
        assertEquals("token-nuevo", jdbc.queryForObject("select token from edu.tokens_notificacion_estudiante where estudiante_id = ?",
                String.class, estudiante));
        enviar(ruta, "sesion-nueva", json.createObjectNode().putNull("token")).andExpect(status().isOk());
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.tokens_notificacion_estudiante where estudiante_id = ?",
                Integer.class, estudiante));
    }

    private Generacion enviar(Generacion generacion, int retos) {
        ObjectNode paquete = json.createObjectNode().put("formato", "kusi-paquete/0").put("familia", "animales");
        var lista = paquete.putArray("retos");
        for (int nivel = 1; nivel <= retos; nivel++) lista.addObject().put("id", nivel).put("consigna", "Busca el animal.");
        generacion.guardarPaquete(paquete.toString()); generacion.registrarEstado("lista", null); generacion.publicar();
        Generacion guardada = generaciones.saveAndFlush(generacion);
        actividades.materializar(guardada.getId());
        return guardada;
    }

    private ObjectNode aviso(Generacion generacion, String partida, int orden, String tipo, int nivel) {
        return json.createObjectNode().put("partida", partida).put("orden", orden).put("tipo", tipo).put("nivel", nivel)
                .put("momento", "2026-11-10T17:00:00Z").put("juego_id", generacion.getId().toString());
    }
    private org.springframework.test.web.servlet.ResultActions leer(String ruta, String sesion) throws Exception {
        return mvc.perform(get(ruta).cookie(new Cookie("sessionid", sesion)));
    }
    private org.springframework.test.web.servlet.ResultActions enviar(String ruta, String sesion, ObjectNode cuerpo) throws Exception {
        return mvc.perform(post(ruta).cookie(new Cookie("sessionid", sesion), new Cookie("kusi_edu_csrf", CSRF))
                .header("X-XSRF-TOKEN", CSRF).contentType("application/json").content(cuerpo.toString()));
    }
    private String ruta(Generacion generacion) { return "/api/edu/estudiante/juegos/" + generacion.getId() + "/avance/"; }
    private ObjectNode checkpoint(String partida, int orden, int nivel) { return json.createObjectNode().put("partida", partida).put("orden", orden).put("nivel", nivel); }
    private int puntos(Map<String, Object> resultado) { return (Integer) ((Map<?, ?>) resultado.get("resumen")).get("puntos"); }
    private int monedas(Map<String, Object> resultado) { return (Integer) ((Map<?, ?>) resultado.get("resumen")).get("monedas_ganadas"); }

    private ObjectNode completarRetos(String partida, int... erroresPorReto) {
        int orden = 1;
        for (int nivel = 1; nivel <= erroresPorReto.length; nivel++) {
            for (int i = 0; i < erroresPorReto[nivel - 1]; i++) {
                partidas.guardar(estudiante, false, aviso(juego, partida, orden++, "accion", nivel).put("correcto", false));
            }
            partidas.guardar(estudiante, false, aviso(juego, partida, orden++, "reto_completado", nivel));
        }
        return aviso(juego, partida, orden, "fin", erroresPorReto.length);
    }

    private void comprobarFin(ObjectNode fin, int puntos, int monedas, boolean duplicado) throws Exception {
        enviar(AVISOS, "estudiante", json.createObjectNode().set("aviso", fin)).andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicado").value(duplicado))
                .andExpect(jsonPath("$.resumen.puntos").value(puntos))
                .andExpect(jsonPath("$.resumen.monedas_ganadas").value(monedas));
    }

    @Test void repetirUnaActividadAMediasConservaElEstadoCompletada() throws Exception {
        String primera = UUID.randomUUID().toString();
        comprobarFin(completarRetos(primera, 0, 0, 0), 20, 25, false);
        String repetida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, repetida, 1, "inicio", 1));
        partidas.guardar(estudiante, false, aviso(juego, repetida, 2, "reto_completado", 1));
        String resultados = "/api/edu/resultados/actividades/" + actividad + "/estudiantes/";
        leer(resultados, "docente").andExpect(status().isOk())
                .andExpect(jsonPath("$.estudiantes[0].estado").value("completada"))
                .andExpect(jsonPath("$.estudiantes[0].partidas").value(2));
    }

    @Test void sonidoPersistePorCuentaYRechazaOtrasFunciones() throws Exception {
        String ruta = ESTUDIANTE + "sonido/";
        leer(ruta, "estudiante").andExpect(status().isOk()).andExpect(jsonPath("$.volumen").value(50));
        enviar(ruta, "estudiante", json.createObjectNode().put("silenciado", true).put("volumen", 33))
                .andExpect(status().isOk()).andExpect(jsonPath("$.silenciado").value(true));
        leer(ruta, "estudiante").andExpect(status().isOk()).andExpect(jsonPath("$.volumen").value(33));
        leer(ruta, "otro").andExpect(status().isOk()).andExpect(jsonPath("$.silenciado").value(false));
        leer(ruta, "docente").andExpect(status().isForbidden());
        enviar(ruta, "estudiante", json.createObjectNode().put("silenciado", false).put("volumen", 101))
                .andExpect(status().isBadRequest());
    }

    @Test void retoAmistosoConActividadesYParticipantesDeLaSeccion() throws Exception {
        String ruta = "/api/edu/resultados/secciones/" + seccion.getId() + "/retos/";
        ObjectNode pedido = json.createObjectNode().put("titulo", "Reto de animales");
        pedido.putArray("actividades").add(actividad.toString());
        pedido.putArray("participantes").add(otro.toString());
        enviar(ruta, "docente", pedido).andExpect(status().isNotFound());
        pedido.putArray("participantes").add(estudiante.toString());
        enviar(ruta, "docente", pedido).andExpect(status().isOk());
        enviar(ruta, "docente", pedido).andExpect(status().isOk());
        partidas.guardar(estudiante, false, aviso(juego, UUID.randomUUID().toString(), 1, "reto_completado", 1));
        leer(ruta, "docente").andExpect(status().isOk())
                .andExpect(jsonPath("$.retos.length()").value(1))
                .andExpect(jsonPath("$.retos[0].clasificacion[0].alias").value("Estudiante d."))
                .andExpect(jsonPath("$.retos[0].clasificacion[0].puntos").value(7))
                .andExpect(jsonPath("$.retos[0].clasificacion[0].respuestas").doesNotExist())
                .andExpect(jsonPath("$.retos[0].clasificacion[0].ayudas").doesNotExist());
        leer(ruta, "ajeno").andExpect(status().isNotFound());
        leer(ruta, "admin").andExpect(status().isForbidden());
        leer(ruta, "estudiante").andExpect(status().isForbidden());
    }

    @Test void logrosCuentaRetosUnicosPorAlumnoYCurso() throws Exception {
        String ruta = "/api/edu/estudiante/logros/";
        when(django.nombreCurso(curso)).thenReturn("Ciencia y Tecnología");
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "reto_completado", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "reto_completado", 2));
        Generacion nueva = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 3);
        partidas.guardar(estudiante, false, aviso(nueva, UUID.randomUUID().toString(), 1, "reto_completado", 1));

        leer(ruta, "estudiante").andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.puntos").value(13)).andExpect(jsonPath("$.retos").value(2))
                .andExpect(jsonPath("$.cursos.length()").value(1))
                .andExpect(jsonPath("$.cursos[0].nombre").value("Ciencia y Tecnología"))
                .andExpect(jsonPath("$.cursos[0].puntos").value(13)).andExpect(jsonPath("$.cursos[0].retos").value(2));
        leer(ruta, "otro").andExpect(status().isOk()).andExpect(jsonPath("$.puntos").value(0))
                .andExpect(jsonPath("$.retos").value(0)).andExpect(jsonPath("$.cursos").isEmpty());
        leer(ruta, "docente").andExpect(status().isForbidden());
    }

    @Test void primeraAventuraSoloTrasElFinYDesbloqueaUnaPrendaSinCompra() throws Exception {
        when(django.nombreCurso(curso)).thenReturn("Ciencia y Tecnología");
        String partida = UUID.randomUUID().toString();
        ObjectNode fin = completarRetos(partida, 0, 0, 0);
        String logros = ESTUDIANTE + "logros/";
        String mochila = "$.prendas[?(@.id == 'mochila_menta')]";
        leer(logros, "estudiante").andExpect(jsonPath("$.primera_aventura").value(false));
        leer(ESTUDIANTE + "tienda/", "estudiante").andExpect(jsonPath(mochila + ".desbloqueada", contains(false)));
        comprobarFin(fin, 20, 25, false);
        comprobarFin(fin, 20, 25, true);
        leer(logros, "estudiante").andExpect(jsonPath("$.primera_aventura").value(true));
        leer(ESTUDIANTE + "tienda/", "estudiante").andExpect(jsonPath(mochila + ".desbloqueada", contains(true)))
                .andExpect(jsonPath(mochila + ".comprada", contains(false)));
        enviar(ESTUDIANTE + "apariencia/", "estudiante", json.createObjectNode().put("pelaje", 0)
                .set("accesorios", json.createArrayNode().add("MOCHILA_MENTA"))).andExpect(status().isOk());
        leer(logros, "otro").andExpect(jsonPath("$.primera_aventura").value(false));
    }

    @Test void pausaConfirmadaConservaVersionRetoYOrdenAlExistirUnEnvioNuevo() throws Exception {
        String partida = UUID.randomUUID().toString();
        leer(ruta(juego), "estudiante").andExpect(status().isOk()).andExpect(jsonPath("$.avance").isEmpty());
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "listo", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "inicio", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 3, "reto_completado", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 3, 2)).andExpect(status().isOk())
                .andExpect(jsonPath("$.guardado").value(true)).andExpect(jsonPath("$.avance.nivel").value(2))
                .andExpect(jsonPath("$.avance.partida.orden").value(3)).andExpect(jsonPath("$.avance.partida.avisados[2]").value("reto_completado:1"));
        Generacion nueva = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 3);
        leer(ruta(nueva), "estudiante").andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.avance.juego_id").value(juego.getId().toString())).andExpect(jsonPath("$.avance.nivel").value(2));
        leer("/api/edu/estudiante/juegos/", "estudiante").andExpect(jsonPath("$.juegos.length()").value(1))
                .andExpect(jsonPath("$.juegos[0].id").value(juego.getId().toString()));
        partidas.guardar(estudiante, false, aviso(juego, partida, 4, "accion", 2).put("objeto", "llama"));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 4, 2)).andExpect(status().isOk());
        partidas.guardar(estudiante, false, aviso(juego, partida, 5, "fin", 3));
        leer(ruta(juego), "estudiante").andExpect(jsonPath("$.avance").isEmpty());
        leer("/api/edu/estudiante/juegos/", "estudiante").andExpect(jsonPath("$.juegos[0].id").value(nueva.getId().toString()));
    }

    @Test void noConfirmaAvisosFaltantesAtrasadosRetosInventadosNiPartidasAjenas() throws Exception {
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "listo", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 3, "accion", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 3, 1)).andExpect(status().isConflict());
        enviar(ruta(juego), "estudiante", checkpoint(partida, 1, 1)).andExpect(status().isConflict());
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "inicio", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 3, 2)).andExpect(status().isConflict());
        enviar(ruta(juego), "estudiante", checkpoint(partida, 3, 4)).andExpect(status().isBadRequest());
        enviar(ruta(juego), "estudiante", checkpoint(partida, 3, 1)).andExpect(status().isOk());
        enviar(ruta(juego), "otro", checkpoint(partida, 3, 1)).andExpect(status().isNotFound());
        leer(ruta(juego), "otro").andExpect(status().isNotFound());
        leer(ruta(juego), "admin").andExpect(status().isForbidden());
        mvc.perform(post(ruta(juego)).cookie(new Cookie("sessionid", "estudiante")).contentType("application/json")
                .content(checkpoint(partida, 3, 1).toString())).andExpect(status().isForbidden());
        Generacion borrador = generaciones.saveAndFlush(new Generacion(actividad, juego.getPropuestaId(), 2));
        leer(ruta(borrador), "estudiante").andExpect(status().isNotFound());
    }

    @Test void reconciliaAvisosPosterioresALaPausaSinReutilizarOrdenNiCambiarVersion() throws Exception {
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "listo", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "inicio", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 3, "reto_completado", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 3, 2)).andExpect(status().isOk());
        partidas.guardar(estudiante, false, aviso(juego, partida, 4, "accion", 2).put("objeto", "llama"));
        partidas.guardar(estudiante, false, aviso(juego, partida, 5, "ayuda", 2).put("ayuda", 1));
        Generacion nueva = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 3);
        leer(ruta(nueva), "estudiante").andExpect(status().isOk())
                .andExpect(jsonPath("$.avance.juego_id").value(juego.getId().toString()))
                .andExpect(jsonPath("$.avance.nivel").value(2)).andExpect(jsonPath("$.avance.partida.orden").value(5));
        partidas.guardar(estudiante, false, aviso(juego, partida, 6, "reto_completado", 2));
        leer(ruta(juego), "estudiante").andExpect(status().isOk())
                .andExpect(jsonPath("$.avance.nivel").value(3)).andExpect(jsonPath("$.avance.partida.orden").value(6));
        partidas.guardar(estudiante, false, aviso(juego, partida, 7, "fallo", 3));
        leer(ruta(juego), "estudiante").andExpect(status().isOk()).andExpect(jsonPath("$.avance").isEmpty());
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.avances_actividad where estudiante_id = ? and actividad_id = ?",
                Integer.class, estudiante, actividad));
    }

    @Test void noDevuelveSemillaConHuecosEntreAvisosPosterioresALaPausa() throws Exception {
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "listo", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 1, 1)).andExpect(status().isOk());
        partidas.guardar(estudiante, false, aviso(juego, partida, 3, "accion", 1));
        leer(ruta(juego), "estudiante").andExpect(status().isConflict());
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "inicio", 1));
        leer(ruta(juego), "estudiante").andExpect(status().isOk()).andExpect(jsonPath("$.avance.partida.orden").value(3));
    }

    @Test void otraPartidaNoReemplazaElAvanceConfirmadoHastaQueLaAnteriorTermine() throws Exception {
        String primera = UUID.randomUUID().toString(), segunda = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, primera, 1, "listo", 1));
        partidas.guardar(estudiante, false, aviso(juego, primera, 2, "reto_completado", 1));
        partidas.guardar(estudiante, false, aviso(juego, primera, 3, "reto_completado", 2));
        enviar(ruta(juego), "estudiante", checkpoint(primera, 3, 3)).andExpect(status().isOk());
        partidas.guardar(estudiante, false, aviso(juego, segunda, 1, "listo", 1));
        enviar(ruta(juego), "estudiante", checkpoint(segunda, 1, 1)).andExpect(status().isConflict());
        leer(ruta(juego), "estudiante").andExpect(jsonPath("$.avance.partida.id").value(primera))
                .andExpect(jsonPath("$.avance.nivel").value(3));
        partidas.guardar(estudiante, false, aviso(juego, primera, 4, "fallo", 3));
        enviar(ruta(juego), "estudiante", checkpoint(segunda, 1, 1)).andExpect(status().isOk());
        leer(ruta(juego), "estudiante").andExpect(jsonPath("$.avance.partida.id").value(segunda));
    }

    @Test void puntosRepartidosRedondeadosAyudasSinDescuentoYRepeticionesSinPremio() {
        String partida = UUID.randomUUID().toString();
        ObjectNode primero = aviso(juego, partida, 1, "reto_completado", 1);
        assertEquals(7, puntos(partidas.guardar(estudiante, false, primero)));
        assertEquals(7, puntos(partidas.guardar(estudiante, false, primero)));
        assertEquals(7, puntos(partidas.guardar(estudiante, false, aviso(juego, partida, 2, "ayuda", 2).put("ayuda", 2))));
        assertEquals(13, puntos(partidas.guardar(estudiante, false, aviso(juego, partida, 3, "reto_completado", 2))));
        assertEquals(20, puntos(partidas.guardar(estudiante, false, aviso(juego, partida, 4, "reto_completado", 3))));
        assertEquals(20, puntos(partidas.guardar(estudiante, false, aviso(juego, UUID.randomUUID().toString(), 1, "reto_completado", 1))));
        Generacion nueva = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 5);
        String repetida = UUID.randomUUID().toString();
        assertEquals(20, puntos(partidas.guardar(estudiante, false, aviso(nueva, repetida, 1, "reto_completado", 4))));
        assertEquals(20, puntos(partidas.guardar(estudiante, false, aviso(nueva, repetida, 2, "reto_completado", 5))));
        assertEquals(20, jdbc.queryForObject("select sum(puntos) from edu.puntos_reto where actividad_id = ? and estudiante_id = ?", Integer.class, actividad, estudiante));
        assertEquals(5, jdbc.queryForObject("select count(*) from edu.puntos_reto where actividad_id = ? and estudiante_id = ?", Integer.class, actividad, estudiante));
        assertThrows(IllegalArgumentException.class, () -> partidas.guardar(estudiante, false, aviso(juego, UUID.randomUUID().toString(), 1, "reto_completado", 4)));
    }

    @Test void dosPartidasSimultaneasNoDuplicanLosPuntosDelMismoReto() throws Exception {
        var salida = new CountDownLatch(1);
        try (var hilos = Executors.newFixedThreadPool(2)) {
            java.util.concurrent.Callable<Map<String, Object>> jugar = () -> {
                salida.await();
                return partidas.guardar(estudiante, false, aviso(juego, UUID.randomUUID().toString(), 1, "reto_completado", 1));
            };
            var primera = hilos.submit(jugar); var segunda = hilos.submit(jugar); salida.countDown();
            assertEquals(7, puntos(primera.get(5, TimeUnit.SECONDS)));
            assertEquals(7, puntos(segunda.get(5, TimeUnit.SECONDS)));
        }
        assertEquals(1, jdbc.queryForObject("select count(*) from edu.puntos_reto where actividad_id = ? and estudiante_id = ?", Integer.class, actividad, estudiante));
    }

    @Test void descuentaSoloAccionesIncorrectasDelRetoYConservaSuMejorPuntaje() {
        String partida = UUID.randomUUID().toString();
        ObjectNode error = aviso(juego, partida, 1, "accion", 1).put("correcto", false);
        partidas.guardar(estudiante, false, error);
        assertEquals(true, partidas.guardar(estudiante, false, error).get("duplicado"));
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "accion", 1).put("correcto", "false"));
        partidas.guardar(estudiante, false, aviso(juego, partida, 3, "accion", 1).put("correcto", true));
        partidas.guardar(estudiante, false, aviso(juego, partida, 4, "ayuda", 1).put("ayuda", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 5, "incidencia", 1).put("detalle", "El sonido se cortó"));
        assertEquals(6, puntos(partidas.guardar(estudiante, false, aviso(juego, partida, 6, "reto_completado", 1))));
        assertEquals(12, puntos(partidas.guardar(estudiante, false, aviso(juego, partida, 7, "reto_completado", 2))));
        completarRetos(UUID.randomUUID().toString(), 8);
        assertEquals(12, puntos(partidas.guardar(estudiante, false, aviso(juego, partida, 8, "reto_completado", 1))));
        ObjectNode fin = completarRetos(UUID.randomUUID().toString(), 0, 0, 0);
        assertEquals(20, puntos(partidas.guardar(estudiante, false, fin)));
    }

    @Test void esperaLosErroresAnterioresAntesDeCalcularElReto() {
        String partida = UUID.randomUUID().toString();
        ObjectNode reto = aviso(juego, partida, 2, "reto_completado", 1);
        var error = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> partidas.guardar(estudiante, false, reto));
        assertEquals(409, error.getStatusCode().value());
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "accion", 1).put("correcto", false));
        assertEquals(6, puntos(partidas.guardar(estudiante, false, reto)));
    }

    @Test void conviertePuntosSoloAlTerminarYPremiaHastaTresPracticas() throws Exception {
        String partida = UUID.randomUUID().toString();
        ObjectNode fin = completarRetos(partida, 5, 0, 0);
        String resumen = "/api/edu/partidas/" + partida + "/";
        leer(resumen, "estudiante").andExpect(jsonPath("$.resumen.puntos").value(17))
                .andExpect(jsonPath("$.resumen.monedas_ganadas").value(0));
        leer(ESTUDIANTE + "monedas/", "estudiante").andExpect(jsonPath("$.saldo").value(0));
        comprobarFin(fin, 17, 22, false);
        comprobarFin(fin, 17, 22, true);
        comprobarFin(fin.deepCopy().put("orden", fin.path("orden").asInt() + 1), 17, 22, false);
        leer(resumen, "estudiante").andExpect(jsonPath("$.resumen.monedas_ganadas").value(22));
        leer(resumen, "otro").andExpect(status().isNotFound());

        comprobarFin(completarRetos(UUID.randomUUID().toString(), 2, 0, 0), 18, 3, false);
        comprobarFin(completarRetos(UUID.randomUUID().toString(), 5, 0, 0), 18, 2, false);
        comprobarFin(completarRetos(UUID.randomUUID().toString(), 1, 0, 0), 19, 3, false);
        comprobarFin(completarRetos(UUID.randomUUID().toString(), 0, 0, 0), 20, 0, false);
        leer(ESTUDIANTE + "monedas/", "estudiante").andExpect(jsonPath("$.saldo").value(30));
        assertEquals(4, jdbc.queryForObject("select count(*) from edu.movimientos_monedas where actividad_id = ?", Integer.class, actividad));
    }

    @Test void dosFinesSimultaneosConviertenCadaPuntoUnaVez() throws Exception {
        ObjectNode primero = completarRetos(UUID.randomUUID().toString(), 0, 0, 0);
        ObjectNode segundo = completarRetos(UUID.randomUUID().toString(), 0, 0, 0);
        var salida = new CountDownLatch(1);
        try (var hilos = Executors.newFixedThreadPool(2)) {
            var uno = hilos.submit(() -> { salida.await(); return monedas(partidas.guardar(estudiante, false, primero)); });
            var dos = hilos.submit(() -> { salida.await(); return monedas(partidas.guardar(estudiante, false, segundo)); });
            salida.countDown();
            assertEquals(Set.of(25, 2), Set.of(uno.get(5, TimeUnit.SECONDS), dos.get(5, TimeUnit.SECONDS)));
        }
    }

    @Test void tiendaCompraConSaldoPropioYRechazaDuplicadosYPrendasFueraDelCatalogo() throws Exception {
        String compras = ESTUDIANTE + "tienda/compras/";
        ObjectNode lentes = json.createObjectNode().put("prenda_id", "lentes_estrellas");
        enviar(compras, "estudiante", lentes).andExpect(status().isConflict());
        comprobarFin(completarRetos(UUID.randomUUID().toString(), 0, 0, 0), 20, 25, false);
        leer(ESTUDIANTE + "tienda/", "estudiante").andExpect(status().isOk())
                .andExpect(jsonPath("$.prendas.length()").value(4))
                .andExpect(jsonPath("$.prendas[*].precio", contains(20, 20, 40, 60)))
                .andExpect(jsonPath("$.prendas[0].comprada").value(false));
        enviar(compras, "otro", lentes).andExpect(status().isConflict());
        enviar(compras, "otro", lentes.deepCopy().put("estudiante_id", estudiante.toString())).andExpect(status().isBadRequest());
        enviar(compras, "docente", lentes).andExpect(status().isForbidden());
        leer(ESTUDIANTE + "monedas/", "docente").andExpect(status().isForbidden());
        enviar(compras, "estudiante", json.createObjectNode().put("prenda_id", "logro")).andExpect(status().isNotFound());
        enviar(compras, "estudiante", lentes).andExpect(status().isOk())
                .andExpect(jsonPath("$.prenda_id").value("lentes_estrellas")).andExpect(jsonPath("$.saldo").value(5));
        enviar(compras, "estudiante", lentes).andExpect(status().isConflict());
        leer(ESTUDIANTE + "tienda/", "estudiante").andExpect(jsonPath("$.prendas[0].comprada").value(true));
        leer(ESTUDIANTE + "tienda/", "otro").andExpect(jsonPath("$.prendas[0].comprada").value(false));
        leer(ESTUDIANTE + "monedas/", "estudiante").andExpect(jsonPath("$.saldo").value(5));
    }

    // Un compañero de la sección que recibió el juego del setup y completa algunos retos.
    private UUID companeroConRetos(String nombre, int retos) {
        UUID companero = UUID.randomUUID();
        vinculos.saveAndFlush(new VinculoEstudiante(companero, seccion, 2026, docente));
        jdbc.update("insert into edu.destinatarios_actividad(generacion_id, estudiante_id, asignado_por) values (?, ?, ?)",
                juego.getId(), companero, docente);
        when(django.validarCuenta(companero, "estudiante")).thenReturn(Map.of("nombre", nombre));
        String partida = UUID.randomUUID().toString();
        for (int nivel = 1; nivel <= retos; nivel++) partidas.guardar(companero, false, aviso(juego, partida, nivel, "reto_completado", nivel));
        return companero;
    }

    @Test void trofeosMuestranElPodioYLaMetaDelSalonConDatosReales() throws Exception {
        when(django.validarCuenta(estudiante, "estudiante")).thenReturn(Map.of("nombre", "Luis Cucho Bravo"));
        when(django.nombreCurso(curso)).thenReturn("Ciencia y Tecnología");
        UUID ana = companeroConRetos("Ana Lucía Pérez García", 3);
        companeroConRetos("Rosa Quispe", 0);
        UUID retirado = companeroConRetos("Pedro Mamani Luna", 3);
        jdbc.update("update edu.vinculos_estudiante set retirado_en = current_timestamp where estudiante_id = ?", retirado);
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "reto_completado", 1));
        partidas.guardar(estudiante, false, aviso(juego, partida, 2, "reto_completado", 2));
        when(django.validarSesion("ana")).thenReturn(Map.of("id", ana.toString(), "roles", List.of("estudiante")));
        enviar(ESTUDIANTE + "apariencia/", "ana", json.createObjectNode().put("pelaje", 2)
                .set("accesorios", json.createArrayNode().add("SOMBRERO").add("POLO"))).andExpect(status().isOk());

        // Ana (20) y yo (13) en el podio; Rosa no tiene puntos y Pedro ya no está en la sección.
        leer(ESTUDIANTE + "logros/", "estudiante").andExpect(status().isOk())
                .andExpect(jsonPath("$.puntos").value(13))
                .andExpect(jsonPath("$.ranking.podio.length()").value(2))
                .andExpect(jsonPath("$.ranking.podio[0].nombre_corto").value("Ana Pérez"))
                .andExpect(jsonPath("$.ranking.podio[0].puntos").value(20))
                .andExpect(jsonPath("$.ranking.podio[0].es_mi_puesto").value(false))
                .andExpect(jsonPath("$.ranking.podio[0].pelaje").value(2))
                .andExpect(jsonPath("$.ranking.podio[0].accesorios", contains("SOMBRERO", "POLO")))
                .andExpect(jsonPath("$.ranking.podio[1].nombre_corto").value("Luis Cucho"))
                .andExpect(jsonPath("$.ranking.podio[1].es_mi_puesto").value(true))
                .andExpect(jsonPath("$.ranking.podio[1].accesorios").isEmpty())
                .andExpect(jsonPath("$.ranking.mis_puntos").value(13))
                // Tres compañeros vigentes recibieron una actividad de 20 puntos: el objetivo es 60.
                .andExpect(jsonPath("$.meta_salon.objetivo").value(60))
                .andExpect(jsonPath("$.meta_salon.puntos_del_salon").value(33));
        // Quien no tiene sección este año no ve el salón de nadie.
        leer(ESTUDIANTE + "logros/", "otro").andExpect(status().isOk())
                .andExpect(jsonPath("$.ranking").doesNotExist()).andExpect(jsonPath("$.meta_salon").doesNotExist());
        assertEquals("Ana Pérez", SalonEstudianteService.nombreYApellido(" Ana  Pérez "));
        assertEquals("María Pérez", SalonEstudianteService.nombreYApellido("María de los Ángeles Pérez García"));
    }

    @Test void elCuySoloLlevaPrendasQueExistenYLasDeLaTiendaSiSeCompraron() throws Exception {
        String ruta = ESTUDIANTE + "apariencia/";
        java.util.function.Function<String[], ObjectNode> cuy = prendas -> {
            ObjectNode cuerpo = json.createObjectNode().put("pelaje", 1);
            var lista = cuerpo.putArray("accesorios");
            for (String prenda : prendas) lista.add(prenda);
            return cuerpo;
        };
        enviar(ruta, "estudiante", cuy.apply(new String[]{"GORRO", "LENTES_SOL", "BUFANDA", "MOCHILA"})).andExpect(status().isOk());
        assertEquals("GORRO,LENTES_SOL,BUFANDA,MOCHILA", jdbc.queryForObject(
                "select accesorios from edu.apariencias_estudiante where estudiante_id = ?", String.class, estudiante));
        enviar(ruta, "estudiante", cuy.apply(new String[]{"LENTES_ESTRELLAS"})).andExpect(status().isBadRequest());
        enviar(ruta, "estudiante", cuy.apply(new String[]{"SOMBRERO", "GORRO"})).andExpect(status().isBadRequest());
        enviar(ruta, "estudiante", cuy.apply(new String[]{"CORONA"})).andExpect(status().isBadRequest());
        enviar(ruta, "estudiante", cuy.apply(new String[]{}).put("pelaje", 4)).andExpect(status().isBadRequest());
        enviar(ruta, "estudiante", cuy.apply(new String[]{}).put("estudiante_id", otro.toString())).andExpect(status().isBadRequest());
        enviar(ruta, "docente", cuy.apply(new String[]{})).andExpect(status().isForbidden());

        comprobarFin(completarRetos(UUID.randomUUID().toString(), 0, 0, 0), 20, 25, false);
        enviar(ESTUDIANTE + "tienda/compras/", "estudiante", json.createObjectNode().put("prenda_id", "lentes_estrellas"))
                .andExpect(status().isOk());
        enviar(ruta, "estudiante", cuy.apply(new String[]{"LENTES_ESTRELLAS"})).andExpect(status().isOk());
        assertEquals(1, jdbc.queryForObject("select count(*) from edu.apariencias_estudiante where estudiante_id = ?", Integer.class, estudiante));
        assertEquals("LENTES_ESTRELLAS", jdbc.queryForObject(
                "select accesorios from edu.apariencias_estudiante where estudiante_id = ?", String.class, estudiante));
    }

    @Test void comprasSimultaneasNoPuedenGastarElMismoSaldo() throws Exception {
        comprobarFin(completarRetos(UUID.randomUUID().toString(), 0, 0, 0), 20, 25, false);
        String compras = ESTUDIANTE + "tienda/compras/";
        var salida = new CountDownLatch(1);
        try (var hilos = Executors.newFixedThreadPool(2)) {
            var una = hilos.submit(() -> {
                salida.await();
                return enviar(compras, "estudiante", json.createObjectNode().put("prenda_id", "lentes_estrellas"))
                        .andReturn().getResponse().getStatus();
            });
            var otra = hilos.submit(() -> {
                salida.await();
                return enviar(compras, "estudiante", json.createObjectNode().put("prenda_id", "mochila_menta"))
                        .andReturn().getResponse().getStatus();
            });
            salida.countDown();
            assertEquals(Set.of(200, 409), Set.of(una.get(5, TimeUnit.SECONDS), otra.get(5, TimeUnit.SECONDS)));
        }
        leer(ESTUDIANTE + "monedas/", "estudiante").andExpect(jsonPath("$.saldo").value(5));
    }

    @Test void pruebasDocentesYPartidasAntiguasSinJuegoNoGananPuntos() {
        assertEquals(0, puntos(partidas.guardar(docente, true, aviso(juego, UUID.randomUUID().toString(), 1, "reto_completado", 1))));
        ObjectNode antiguo = aviso(juego, UUID.randomUUID().toString(), 1, "reto_completado", 1); antiguo.remove("juego_id");
        assertEquals(0, puntos(partidas.guardar(estudiante, false, antiguo)));
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.puntos_reto where actividad_id = ?", Integer.class, actividad));
    }

    @Test void estudiantePosteriorSoloRecibeActividadTrasAsignacionExplicitaYConservaAvisoNuevo() throws Exception {
        vinculos.saveAndFlush(new VinculoEstudiante(otro, seccion, 2026, docente));
        String rutaAsignacion = "/api/edu/resultados/actividades/" + actividad + "/asignaciones/";
        leer("/api/edu/estudiante/juegos/", "otro").andExpect(jsonPath("$.juegos.length()").value(0));
        leer(ruta(juego), "otro").andExpect(status().isNotFound());
        assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> partidas.guardar(otro, false, aviso(juego, UUID.randomUUID().toString(), 1, "inicio", 1)));
        leer(rutaAsignacion, "docente").andExpect(status().isOk()).andExpect(jsonPath("$.estudiantes[1].asignado").value(false));
        ObjectNode asignacion = json.createObjectNode(); asignacion.putArray("estudiantes").add(otro.toString());
        enviar(rutaAsignacion, "docente", asignacion).andExpect(status().isOk()).andExpect(jsonPath("$.guardado").value(true));
        leer("/api/edu/estudiante/juegos/", "otro").andExpect(jsonPath("$.juegos[0].nuevo").value(true));
        enviar("/api/edu/estudiante/juegos/" + juego.getId() + "/visto/", "otro", json.createObjectNode()).andExpect(status().isOk());
        enviar(rutaAsignacion, "docente", asignacion).andExpect(status().isOk());
        leer("/api/edu/estudiante/juegos/", "otro").andExpect(jsonPath("$.juegos[0].nuevo").value(false));
        assertEquals(1, jdbc.queryForObject("select count(*) from edu.destinatarios_actividad where generacion_id = ? and estudiante_id = ?", Integer.class, juego.getId(), otro));
        leer("/api/edu/resultados/actividades/" + actividad + "/estudiantes/", "docente").andExpect(jsonPath("$.estudiantes.length()").value(2));
    }

    @Test void asignacionesNieganAdministradorDocenteAjenoYOtraSeccionSinReasignarAlReenviar() throws Exception {
        vinculos.saveAndFlush(new VinculoEstudiante(otro, seccion, 2026, docente));
        actividades.materializar(juego.getId());
        assertFalse(actividades.permitido(otro, juego.getId()));
        String rutaAsignacion = "/api/edu/resultados/actividades/" + actividad + "/asignaciones/";
        ObjectNode asignacion = json.createObjectNode(); asignacion.putArray("estudiantes").add(otro.toString());
        leer(rutaAsignacion, "admin").andExpect(status().isForbidden());
        enviar(rutaAsignacion, "admin", asignacion).andExpect(status().isForbidden());
        leer(rutaAsignacion, "ajeno").andExpect(status().isNotFound());
        enviar(rutaAsignacion, "ajeno", asignacion).andExpect(status().isNotFound());
        asignacion.withArray("estudiantes").add(UUID.randomUUID().toString());
        enviar(rutaAsignacion, "docente", asignacion).andExpect(status().isNotFound());
        assertFalse(actividades.permitido(otro, juego.getId()));
        jdbc.update("delete from edu.asignaciones_docente where docente_id = ?", docente);
        leer(rutaAsignacion, "docente").andExpect(status().isNotFound());
    }

    @Test void lasCorreccionesNoAsignanAutomaticamenteALosPosterioresPeroHeredanLaAsignacionExplicita() throws Exception {
        vinculos.saveAndFlush(new VinculoEstudiante(otro, seccion, 2026, docente));
        Generacion corregida = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 3);
        assertFalse(actividades.permitido(otro, juego.getId()));
        assertFalse(actividades.permitido(otro, corregida.getId()));
        leer("/api/edu/estudiante/juegos/", "otro").andExpect(jsonPath("$.juegos.length()").value(0));
        ObjectNode asignacion = json.createObjectNode(); asignacion.putArray("estudiantes").add(otro.toString());
        enviar("/api/edu/resultados/actividades/" + actividad + "/asignaciones/", "docente", asignacion)
                .andExpect(status().isOk());
        assertFalse(actividades.permitido(otro, juego.getId()));
        assertTrue(actividades.permitido(otro, corregida.getId()));
        Generacion siguiente = enviar(new Generacion(actividad, juego.getPropuestaId(), 3), 3);
        assertTrue(actividades.permitido(otro, siguiente.getId()));
        leer("/api/edu/estudiante/juegos/", "otro").andExpect(jsonPath("$.juegos.length()").value(1))
                .andExpect(jsonPath("$.juegos[0].id").value(siguiente.getId().toString()))
                .andExpect(jsonPath("$.juegos[0].nuevo").value(true));
    }

    @Test void hu10RetirarEstudianteImpideAbrirRetomarYRecibirSinPerderHistorial() throws Exception {
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "reto_completado", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 1, 2)).andExpect(status().isOk());
        UUID vinculo = vinculos.findAllByEstudianteId(estudiante).get(0).getId();
        String retiro = "/interno/vinculos-estudiantes/" + vinculo + "/retirar/";
        when(django.validarAdministrador("admin")).thenReturn(Map.of("id", docente.toString()));
        mvc.perform(post(retiro).header("X-Clave-Interna", "incorrecta").header("X-Sesion-Kusi", "admin"))
                .andExpect(status().isForbidden());
        for (int i = 0; i < 2; i++) mvc.perform(post(retiro).header("X-Clave-Interna", "clave-solo-para-pruebas-aisladas")
                .header("X-Sesion-Kusi", "admin")).andExpect(status().isCreated()).andExpect(jsonPath("$.vinculo.retirado").value(true));
        leer("/api/edu/estudiante/juegos/", "estudiante").andExpect(jsonPath("$.juegos.length()").value(0));
        leer(ruta(juego), "estudiante").andExpect(status().isNotFound());
        enviar(ruta(juego), "estudiante", checkpoint(partida, 1, 2)).andExpect(status().isNotFound());
        assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> partidas.guardar(estudiante, false, aviso(juego, partida, 2, "inicio", 2)));
        Generacion nueva = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 3);
        assertFalse(actividades.permitido(estudiante, nueva.getId()));
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.destinatarios_actividad where generacion_id = ?", Integer.class, nueva.getId()));
        assertEquals(1, jdbc.queryForObject("select count(*) from edu.avances_actividad where partida_id = ?", Integer.class, partida));
        assertEquals(7, jdbc.queryForObject("select sum(puntos) from edu.puntos_reto where partida_id = ?", Integer.class, partida));
        leer("/api/edu/resultados/actividades/" + actividad + "/estudiantes/" + estudiante + "/", "docente")
                .andExpect(status().isOk()).andExpect(jsonPath("$.partidas.length()").value(1));
    }

    @Test void hu45RetiroAbarcaTodasLasVersionesConservaResultadosYNoSePuedeRepublicar() throws Exception {
        String partida = UUID.randomUUID().toString();
        partidas.guardar(estudiante, false, aviso(juego, partida, 1, "reto_completado", 1));
        enviar(ruta(juego), "estudiante", checkpoint(partida, 1, 2)).andExpect(status().isOk());
        Generacion nueva = enviar(new Generacion(actividad, juego.getPropuestaId(), 2), 3);
        String retiro = "/api/edu/resultados/actividades/" + actividad + "/retirar/";
        enviar(retiro, "ajeno", json.createObjectNode()).andExpect(status().isNotFound());
        enviar(retiro, "estudiante", json.createObjectNode()).andExpect(status().isForbidden());
        enviar(retiro, "admin", json.createObjectNode()).andExpect(status().isForbidden());
        mvc.perform(post(retiro).cookie(new Cookie("sessionid", "docente"))).andExpect(status().isForbidden());
        for (int i = 0; i < 2; i++) enviar(retiro, "docente", json.createObjectNode()).andExpect(status().isOk());
        leer("/api/edu/estudiante/juegos/", "estudiante").andExpect(jsonPath("$.juegos.length()").value(0));
        leer(ruta(juego), "estudiante").andExpect(status().isNotFound());
        leer(ruta(nueva), "estudiante").andExpect(status().isNotFound());
        assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> partidas.guardar(estudiante, false, aviso(juego, partida, 2, "inicio", 2)));
        assertThrows(org.springframework.web.server.ResponseStatusException.class, () -> actividades.comprobarPublicacion(actividad));
        leer("/api/edu/resultados/actividades/" + actividad + "/estudiantes/" + estudiante + "/", "docente")
                .andExpect(status().isOk()).andExpect(jsonPath("$.partidas.length()").value(1));
        assertEquals(1, jdbc.queryForObject("select count(*) from edu.avances_actividad where partida_id = ?", Integer.class, partida));
        assertEquals(7, jdbc.queryForObject("select sum(puntos) from edu.puntos_reto where partida_id = ?", Integer.class, partida));
    }

    @Test void hu60IncidenciaValidadaIdempotenteSinRespuestaIncorrectaNiPuntos() throws Exception {
        String partida = UUID.randomUUID().toString();
        ObjectNode incidencia = aviso(juego, partida, 1, "incidencia", 1).put("detalle", "Un toque no respondió");
        assertEquals(0, puntos(partidas.guardar(estudiante, false, incidencia)));
        assertEquals(true, partidas.guardar(estudiante, false, incidencia).get("duplicado"));
        assertThrows(IllegalArgumentException.class, () -> partidas.guardar(estudiante, false, incidencia.deepCopy().put("correcto", false)));
        assertThrows(IllegalArgumentException.class, () -> partidas.guardar(estudiante, false, incidencia.deepCopy().put("detalle", " ")));
        assertThrows(IllegalArgumentException.class, () -> partidas.guardar(estudiante, false, incidencia.deepCopy().put("detalle", "x".repeat(501))));
        leer("/api/edu/resultados/actividades/" + actividad + "/estudiantes/" + estudiante + "/", "docente")
                .andExpect(jsonPath("$.partidas[0].incidencias.length()").value(1))
                .andExpect(jsonPath("$.partidas[0].incidencias[0].detalle").value("Un toque no respondió"))
                .andExpect(jsonPath("$.partidas[0].retos.length()").value(0))
                .andExpect(jsonPath("$.partidas[0].estado").value("sin_iniciar"));
    }

    @Test void hu40PruebaDocenteCompletaNoApareceEnResultadosNiGeneraPuntos() throws Exception {
        String partida = UUID.randomUUID().toString();
        partidas.guardar(docente, true, aviso(juego, partida, 1, "inicio", 1));
        partidas.guardar(docente, true, aviso(juego, partida, 2, "accion", 1).put("respuesta", "llama").put("correcto", true));
        partidas.guardar(docente, true, aviso(juego, partida, 3, "reto_completado", 1));
        Map<String, Object> fin = partidas.guardar(docente, true, aviso(juego, partida, 4, "fin", 3));
        assertEquals(0, puntos(fin));
        assertEquals(0, monedas(fin));
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.movimientos_monedas where partida_id = ?", Integer.class, partida));
        assertEquals(0, jdbc.queryForObject("select count(*) from edu.puntos_reto where partida_id = ?", Integer.class, partida));
        leer("/api/edu/resultados/actividades/" + actividad + "/estudiantes/", "docente")
                .andExpect(jsonPath("$.estudiantes.length()").value(1)).andExpect(jsonPath("$.estudiantes[0].partidas").value(0))
                .andExpect(jsonPath("$.estudiantes[0].estado").value("sin_iniciar"));
        leer("/api/edu/resultados/actividades/" + actividad + "/estudiantes/" + estudiante + "/", "docente")
                .andExpect(jsonPath("$.partidas.length()").value(0));
    }
}
