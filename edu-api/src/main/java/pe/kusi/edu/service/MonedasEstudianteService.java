package pe.kusi.edu.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class MonedasEstudianteService {
    static final String PREMIO_PRIMERA_AVENTURA = "mochila_menta";
    private record Prenda(String id, String nombre, int precio) {}
    private record Premios(int terminadas, int puntosConvertidos) {}

    // Se conservan las compras cuando una prenda también se puede ganar con un logro.
    // Cada id es el nombre de la prenda en la app («Mi cuy»), en minúsculas, para que la app sepa cuál desbloquear.
    // Precios acordados: accesorios (lentes y mochila) 20, cabeza 40 y ropa 60.
    private static final List<Prenda> PRENDAS = List.of(
            new Prenda("lentes_estrellas", "Lentes estrella", 20), new Prenda("mochila_menta", "Mochila menta", 20),
            new Prenda("gorra", "Gorra exploradora", 40), new Prenda("chaleco", "Chaleco coral", 60));

    private final JdbcTemplate jdbc;
    private final TransactionTemplate transaccion;
    private final ObjectMapper json;

    public MonedasEstudianteService(JdbcTemplate jdbc, TransactionTemplate transaccion, ObjectMapper json) {
        this.jdbc = jdbc;
        this.transaccion = transaccion;
        this.json = json;
    }

    public long saldo(UUID estudiante) {
        return jdbc.queryForObject("select coalesce(sum(cantidad), 0) from edu.movimientos_monedas where estudiante_id = ?",
                Long.class, estudiante);
    }

    public List<Map<String, Object>> tienda(UUID estudiante) {
        Set<String> compradas = compradas(estudiante);
        boolean primeraAventura = primeraAventura(estudiante);
        return PRENDAS.stream().map(prenda -> Map.<String, Object>of("id", prenda.id(), "nombre", prenda.nombre(),
                "precio", prenda.precio(), "comprada", compradas.contains(prenda.id()),
                "desbloqueada", primeraAventura && prenda.id().equals(PREMIO_PRIMERA_AVENTURA))).toList();
    }

    public boolean primeraAventura(UUID estudiante) {
        if (Boolean.TRUE.equals(jdbc.queryForObject(
                "select exists (select 1 from edu.movimientos_monedas where estudiante_id = ? and turno = 0)",
                Boolean.class, estudiante))) return true;
        // Las actividades completadas antes de las monedas también cuentan. El
        // aviso de cierre del juego de ejemplo no tiene un juego asignado.
        return jdbc.queryForList("select a.contenido from edu.avisos_partida a join edu.partidas p on p.id = a.partida_id "
                        + "where p.usuario_id = ? and p.prueba_docente = false and a.tipo = 'fin'",
                String.class, estudiante).stream().anyMatch(contenido -> {
                    try { return json.readTree(contenido).path("juego_id").isTextual(); }
                    catch (JsonProcessingException invalido) { return false; }
                });
    }

    public Map<String, Object> comprar(UUID estudiante, String id) {
        Prenda prenda = PRENDAS.stream().filter(disponible -> disponible.id().equals(id)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró esta prenda en la tienda."));
        return transaccion.execute(estado -> {
            bloquearCuenta(estudiante);
            int compradas = jdbc.queryForObject("select count(*) from edu.movimientos_monedas where estudiante_id = ? and prenda_id = ?",
                    Integer.class, estudiante, prenda.id());
            if (compradas > 0 || (prenda.id().equals(PREMIO_PRIMERA_AVENTURA) && primeraAventura(estudiante)))
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya tienes esta prenda.");
            long saldoActual = saldo(estudiante);
            if (saldoActual < prenda.precio()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Todavía no tienes suficientes monedas.");
            jdbc.update("insert into edu.movimientos_monedas(estudiante_id, prenda_id, cantidad) values (?, ?, ?)",
                    estudiante, prenda.id(), -prenda.precio());
            return Map.of("prenda_id", prenda.id(), "saldo", saldoActual - prenda.precio());
        });
    }

    /** Los ids de las prendas que el estudiante ya compró. */
    Set<String> compradas(UUID estudiante) {
        return new HashSet<>(jdbc.queryForList("select prenda_id from edu.movimientos_monedas "
                + "where estudiante_id = ? and prenda_id is not null", String.class, estudiante));
    }

    /** Si la prenda está en la tienda: entonces solo se la puede poner quien la compró. */
    static boolean seVende(String id) {
        return PRENDAS.stream().anyMatch(prenda -> prenda.id().equals(id));
    }

    /** Se llama al confirmar el fin, con la partida y la actividad ya bloqueadas. */
    void premiarFin(UUID estudiante, UUID actividad, String partida, int puntos) {
        bloquearCuenta(estudiante);
        Premios premios = jdbc.queryForObject("select count(*), coalesce(sum(puntos_convertidos), 0) "
                        + "from edu.movimientos_monedas where estudiante_id = ? and actividad_id = ?",
                (fila, indice) -> new Premios(fila.getInt(1), fila.getInt(2)), estudiante, actividad);
        int turno = premios.terminadas();
        if (turno > 3) return;
        // El mejor acumulado puede venir de varios intentos. Cada punto se convierte una sola vez.
        int nuevos = Math.max(0, puntos - premios.puntosConvertidos());
        int cantidad = nuevos + (turno == 0 ? 5 : 2);
        jdbc.update("insert into edu.movimientos_monedas(estudiante_id, actividad_id, partida_id, turno, puntos_convertidos, cantidad) "
                + "values (?, ?, ?, ?, ?, ?)", estudiante, actividad, partida, turno, nuevos, cantidad);
    }

    int ganadasEnPartida(UUID estudiante, String partida) {
        return jdbc.queryForObject("select coalesce(sum(cantidad), 0) from edu.movimientos_monedas "
                + "where estudiante_id = ? and partida_id = ?", Integer.class, estudiante, partida);
    }

    private void bloquearCuenta(UUID estudiante) {
        // Una compra debe comprobar el saldo y descontarlo bajo el mismo bloqueo,
        // incluso si otra solicitud acaba de crear la cuenta o de ganar monedas.
        jdbc.update("insert into edu.cuentas_monedas(estudiante_id) values (?) on conflict do nothing", estudiante);
        jdbc.query("select estudiante_id from edu.cuentas_monedas where estudiante_id = ? for update", fila -> {}, estudiante);
    }
}
