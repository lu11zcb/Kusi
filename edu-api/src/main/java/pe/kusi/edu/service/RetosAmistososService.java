package pe.kusi.edu.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class RetosAmistososService {
    public record Actividad(UUID id, String titulo) {}
    public record Puesto(String alias, int puntos) {}
    public record Reto(UUID id, String titulo, List<Puesto> clasificacion) {}
    private record Cabecera(UUID id, String titulo) {}

    private final JdbcTemplate jdbc;
    private final DjangoInternoClient django;
    private final ActividadesEstudianteService actividades;

    public RetosAmistososService(JdbcTemplate jdbc, DjangoInternoClient django, ActividadesEstudianteService actividades) {
        this.jdbc = jdbc;
        this.django = django;
        this.actividades = actividades;
    }

    public Map<String, Object> consultar(UUID docente, UUID seccion) {
        comprobarSeccion(docente, seccion);
        List<Cabecera> retos = jdbc.query("select id, titulo from edu.retos_amistosos where docente_id = ? and seccion_id = ? "
                        + "order by creado_en desc, id",
                (fila, indice) -> new Cabecera(fila.getObject(1, UUID.class), fila.getString(2)), docente, seccion);
        Map<UUID, String> alias = new HashMap<>();
        return Map.of("actividades", actividadesElegibles(docente, seccion),
                "participantes", estudiantesVigentes(seccion),
                "retos", retos.stream().map(reto -> new Reto(reto.id(), reto.titulo(), clasificacion(reto.id(), docente, alias))).toList());
    }

    @Transactional
    public UUID crear(UUID docente, UUID seccion, JsonNode datos) {
        comprobarSeccion(docente, seccion);
        String titulo = datos.path("titulo").asText("").strip();
        if (!datos.path("titulo").isTextual() || titulo.isEmpty() || titulo.length() > 100) {
            throw new IllegalArgumentException("Escribe un título de hasta 100 caracteres.");
        }
        Set<UUID> elegidas = leerIds(datos.path("actividades"));
        Set<UUID> participantes = leerIds(datos.path("participantes"));
        if (!actividadesElegibles(docente, seccion).stream().map(Actividad::id).toList().containsAll(elegidas)
                || !estudiantesVigentes(seccion).containsAll(participantes)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Elige actividades y estudiantes de tu sección.");
        }
        actividades.materializarPendientes();
        for (UUID actividad : elegidas) {
            List<UUID> destinatarios = jdbc.query("select distinct d.estudiante_id from edu.destinatarios_actividad d "
                            + "join edu.generaciones g on g.id = d.generacion_id and g.publicada = true where g.solicitud_id = ?",
                    (fila, indice) -> fila.getObject(1, UUID.class), actividad);
            if (!destinatarios.containsAll(participantes)) {
                throw new IllegalArgumentException("Asigna cada actividad del reto a todos los participantes antes de crear el reto.");
            }
        }
        UUID id = UUID.randomUUID();
        int insertadas = jdbc.update("insert into edu.retos_amistosos(id, docente_id, seccion_id, titulo) values (?, ?, ?, ?) on conflict do nothing",
                id, docente, seccion, titulo);
        if (insertadas == 0) {
            // Si se perdió la respuesta de creación, el mismo formulario recupera el reto ya guardado.
            UUID existente = jdbc.queryForObject("select id from edu.retos_amistosos where docente_id = ? and seccion_id = ? and titulo = ?",
                    UUID.class, docente, seccion, titulo);
            if (Set.copyOf(jdbc.queryForList("select actividad_id from edu.actividades_reto_amistoso where reto_id = ?",
                    UUID.class, existente)).equals(elegidas)
                    && Set.copyOf(jdbc.queryForList("select estudiante_id from edu.participantes_reto_amistoso where reto_id = ?",
                    UUID.class, existente)).equals(participantes)) return existente;
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya tienes un reto con ese título en la sección.");
        }
        for (UUID actividad : elegidas) jdbc.update(
                "insert into edu.actividades_reto_amistoso(reto_id, actividad_id) values (?, ?)", id, actividad);
        for (UUID participante : participantes) jdbc.update(
                "insert into edu.participantes_reto_amistoso(reto_id, estudiante_id) values (?, ?)", id, participante);
        return id;
    }

    private void comprobarSeccion(UUID docente, UUID seccion) {
        if (jdbc.queryForList("select 1 from edu.asignaciones_docente a join edu.secciones sec on sec.id = a.seccion_id "
                + "where a.docente_id = ? and sec.id = ? and a.anio_escolar = sec.anio_escolar",
                Integer.class, docente, seccion).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró esta sección entre tus asignaciones.");
        }
    }

    private List<Actividad> actividadesElegibles(UUID docente, UUID seccion) {
        return jdbc.query("select s.id, " + TituloJuego.SQL + ResultadosService.ALCANCE
                        + "and s.seccion_id = ? and s.retirada_en is null order by s.creado_en desc, s.id",
                (fila, indice) -> new Actividad(fila.getObject(1, UUID.class), fila.getString(2)), docente, docente, seccion);
    }

    private List<UUID> estudiantesVigentes(UUID seccion) {
        return jdbc.queryForList("select v.estudiante_id from edu.vinculos_estudiante v join edu.secciones sec on sec.id = v.seccion_id "
                + "where v.seccion_id = ? and v.anio_escolar = sec.anio_escolar and v.retirado_en is null", UUID.class, seccion);
    }

    private List<Puesto> clasificacion(UUID reto, UUID docente, Map<UUID, String> alias) {
        return jdbc.query("""
                select participante.estudiante_id, coalesce(sum(puntos.puntos), 0) as total
                from edu.participantes_reto_amistoso participante
                left join edu.puntos_reto puntos on puntos.estudiante_id = participante.estudiante_id
                  and exists (
                    select 1 from edu.actividades_reto_amistoso elegida
                    join edu.solicitudes_propuesta s on s.id = elegida.actividad_id
                    join edu.secciones sec on sec.id = s.seccion_id
                    join edu.asignaciones_docente a on a.seccion_id = sec.id and a.curso_id = s.curso_id
                      and a.anio_escolar = sec.anio_escolar and a.docente_id = ?
                    where elegida.reto_id = participante.reto_id and elegida.actividad_id = puntos.actividad_id
                  )
                where participante.reto_id = ?
                group by participante.estudiante_id
                order by total desc, participante.estudiante_id
                """, (fila, indice) -> new Puesto(alias.computeIfAbsent(fila.getObject(1, UUID.class), this::alias),
                fila.getInt(2)), docente, reto);
    }

    private String alias(UUID estudiante) {
        try {
            String nombre = String.valueOf(django.validarCuenta(estudiante, "estudiante").getOrDefault("nombre", "Estudiante"));
            String[] partes = SalonEstudianteService.nombreYApellido(nombre).split("\\s+");
            return partes.length < 2 ? partes[0] : partes[0] + " " + partes[1].charAt(0) + ".";
        } catch (RuntimeException cuentaNoDisponible) {
            return "Estudiante";
        }
    }

    private static Set<UUID> leerIds(JsonNode datos) {
        if (!datos.isArray() || datos.isEmpty()) throw new IllegalArgumentException("Elige actividades y participantes.");
        Set<UUID> ids = new LinkedHashSet<>();
        for (JsonNode dato : datos) {
            if (!dato.isTextual() || !ids.add(UUID.fromString(dato.asText()))) {
                throw new IllegalArgumentException("Elige cada actividad o participante una sola vez.");
            }
        }
        return ids;
    }
}
