package pe.kusi.edu.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class PreferenciasSonidoService {
    private final JdbcTemplate jdbc;

    public PreferenciasSonidoService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> leer(UUID estudiante) {
        return jdbc.query("select silenciado, volumen from edu.preferencias_sonido where estudiante_id = ?",
                (fila, indice) -> Map.<String, Object>of("silenciado", fila.getBoolean(1), "volumen", fila.getInt(2)),
                estudiante).stream().findFirst().orElse(Map.of("silenciado", false, "volumen", 50));
    }

    @Transactional
    public Map<String, Object> guardar(UUID estudiante, JsonNode datos) {
        JsonNode volumen = datos.path("volumen"), silenciado = datos.path("silenciado");
        if (!datos.isObject() || datos.size() != 2 || !silenciado.isBoolean() || !volumen.isIntegralNumber()
                || !volumen.canConvertToInt() || volumen.intValue() < 0 || volumen.intValue() > 100) {
            throw new IllegalArgumentException("Indica si el sonido está silenciado y un volumen de 0 a 100.");
        }
        jdbc.update("insert into edu.preferencias_sonido(estudiante_id, silenciado, volumen) values (?, ?, ?) on conflict do nothing",
                estudiante, silenciado.booleanValue(), volumen.intValue());
        jdbc.update("update edu.preferencias_sonido set silenciado = ?, volumen = ? where estudiante_id = ?",
                silenciado.booleanValue(), volumen.intValue(), estudiante);
        return Map.of("silenciado", silenciado.booleanValue(), "volumen", volumen.intValue());
    }
}
