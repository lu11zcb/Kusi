package pe.kusi.edu.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executor;

@Service
public class NotificacionesEstudiante {
    private static final Logger LOG = LoggerFactory.getLogger(NotificacionesEstudiante.class);
    private final JdbcTemplate jdbc;
    private final DjangoInternoClient django;
    private final NotificadorFirebase firebase;
    private final ApplicationEventPublisher eventos;
    private final Executor ejecutor;

    record Envio(UUID juego, List<UUID> nuevos) {}
    private record Destino(UUID estudiante, String token, String sesion, String titulo) {}

    public NotificacionesEstudiante(JdbcTemplate jdbc, DjangoInternoClient django, NotificadorFirebase firebase,
                                    ApplicationEventPublisher eventos, @Qualifier("applicationTaskExecutor") Executor ejecutor) {
        this.jdbc = jdbc;
        this.django = django;
        this.firebase = firebase;
        this.eventos = eventos;
        this.ejecutor = ejecutor;
    }

    @Transactional
    public void registrar(UUID estudiante, String sesion, String token) {
        if (token == null) {
            jdbc.update("delete from edu.tokens_notificacion_estudiante where estudiante_id = ? and sesion = ?", estudiante, sesion);
            // Al entrar en otro teléfono sin permiso, también se retira el
            // registro anterior cuando Django confirma que su sesión terminó.
            for (Destino anterior : jdbc.query("select token, sesion from edu.tokens_notificacion_estudiante where estudiante_id = ?",
                    (fila, indice) -> new Destino(estudiante, fila.getString(1), fila.getString(2), ""), estudiante)) {
                try { django.validarSesion(anterior.sesion()); }
                catch (ResponseStatusException error) {
                    if (sesionRevocada(error)) eliminar(anterior);
                }
            }
            return;
        }
        if (token.isBlank() || token.length() > 1024 || token.chars().anyMatch(Character::isWhitespace))
            throw new IllegalArgumentException("El token de notificaciones no es válido.");
        // Un teléfono compartido deja de recibir los avisos de la cuenta anterior.
        jdbc.update("delete from edu.tokens_notificacion_estudiante where token = ? and estudiante_id <> ?", token, estudiante);
        jdbc.update("insert into edu.tokens_notificacion_estudiante(estudiante_id, token, sesion) values (?, ?, ?) on conflict do nothing",
                estudiante, token, sesion);
        jdbc.update("update edu.tokens_notificacion_estudiante set token = ?, sesion = ? where estudiante_id = ?",
                token, sesion, estudiante);
    }

    void programar(UUID juego, List<UUID> nuevos) {
        eventos.publishEvent(new Envio(juego, nuevos == null ? null : List.copyOf(nuevos)));
    }

    @TransactionalEventListener
    public void despuesDeGuardar(Envio envio) {
        try {
            ejecutor.execute(() -> {
                try { notificar(envio); }
                catch (RuntimeException error) { LOG.warn("No se pudo procesar el aviso de juego ({})", error.getClass().getSimpleName()); }
            });
        } catch (RuntimeException error) {
            LOG.warn("No se pudo programar el aviso de juego.");
        }
    }

    void notificar(Envio envio) {
        if (!firebase.habilitado()) return;
        var destinos = jdbc.query("select t.estudiante_id, t.token, t.sesion, " + TituloJuego.SQL + " from edu.generaciones g "
                + "join edu.solicitudes_propuesta s on s.id = g.solicitud_id "
                + "join edu.destinatarios_actividad d on d.generacion_id = g.id "
                + "join edu.tokens_notificacion_estudiante t on t.estudiante_id = d.estudiante_id "
                + "join edu.secciones sec on sec.id = s.seccion_id "
                + "where g.id = ? and g.publicada = true and s.retirada_en is null and exists (select 1 from edu.vinculos_estudiante v "
                + "where v.estudiante_id = d.estudiante_id and v.seccion_id = sec.id and v.anio_escolar = sec.anio_escolar and v.retirado_en is null)",
                (fila, indice) -> new Destino(fila.getObject(1, UUID.class), fila.getString(2), fila.getString(3), fila.getString(4)), envio.juego());
        for (Destino destino : destinos) {
            if (envio.nuevos() != null && !envio.nuevos().contains(destino.estudiante())) continue;
            // Django invalida la sesión anterior al entrar en otro celular. Se comprueba
            // incluso si el nuevo teléfono rechazó el permiso y todavía no tiene token.
            try {
                if (!destino.estudiante().toString().equals(django.validarSesion(destino.sesion()).get("id").toString())) {
                    eliminar(destino);
                    continue;
                }
                if (!firebase.enviar(destino.token(), envio.juego(), destino.titulo())) eliminar(destino);
            } catch (ResponseStatusException error) {
                if (sesionRevocada(error)) eliminar(destino);
                else LOG.warn("No se pudo confirmar la sesión para el aviso.");
            } catch (RuntimeException error) {
                LOG.warn("No se pudo confirmar la sesión para el aviso.");
            }
        }
    }

    private boolean sesionRevocada(ResponseStatusException error) {
        return error.getStatusCode() == HttpStatus.UNAUTHORIZED || error.getStatusCode() == HttpStatus.FORBIDDEN;
    }

    private void eliminar(Destino destino) {
        // Una respuesta tardía no debe borrar el token que registró un teléfono nuevo.
        jdbc.update("delete from edu.tokens_notificacion_estudiante where estudiante_id = ? and token = ? and sesion = ?",
                destino.estudiante(), destino.token(), destino.sesion());
    }
}
