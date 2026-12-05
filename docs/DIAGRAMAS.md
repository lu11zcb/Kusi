# Diagramas de Kusi

## Arquitectura

```mermaid
flowchart LR
    A["Administrador y docente<br/>Panel React"] -->|"HTTPS"| P["Entrada del panel y API"]
    M["Estudiante<br/>Android · Kotlin · Jetpack Compose"] -->|"HTTPS"| P
    A -->|"Vista previa · iframe y postMessage"| J["Reproductor Phaser"]
    M -->|"WebView y KusiPuente"| J
    P -->|"/api/educacion/ y demás /api/"| D["Django<br/>Identidad, permisos y cursos"]
    P -->|"/api/edu/"| S["Spring Boot<br/>Propuestas, juegos y resultados"]
    D <-->|"Contratos internos y claves compartidas"| S
    subgraph B["PostgreSQL · una base"]
        BA["Esquema admin"]
        BE["Esquema edu"]
    end
    D --> BA
    S --> BE
    T["Trabajador del taller · Node.js"] -->|"Buzón /interno/taller/"| S
    T -->|"Código y recursos de cada trabajo"| J
```

La app y el panel envían los avisos de partida a Spring. El reproductor se
comunica con su anfitrión mediante el puente de Android o mensajes entre ventanas.
En el despliegue de la demo, el panel y el reproductor tienen orígenes HTTPS
separados. Los servicios internos y PostgreSQL quedan en la Mac.

## Modelo entidad–relación

![Modelo entidad–relación de Kusi](diagramas/mer-kusi.png)

El diagrama resume las entidades del recorrido desde la organización escolar
hasta el seguimiento de partidas. Los nombres de las cajas corresponden a
tablas. Las líneas continuas indican claves foráneas. Las líneas discontinuas
indican referencias por UUID entre dominios. Django posee los usuarios y cursos.
Spring consulta el contrato interno de Django para verificar esas referencias
cuando la operación lo requiere.

Las vistas Mermaid amplían el modelo de dominio y muestran las cardinalidades.
En esas vistas, una línea continua indica que la clave de la entidad padre
forma parte de la clave primaria de la hija. Las referencias lógicas entre
esquemas están rotuladas con el campo UUID. Se omiten tablas de infraestructura
de Django y Flyway, como las de sesiones y migraciones.

### Identidad, organización y publicación

```mermaid
erDiagram
    CUENTAS_USUARIO ||..o{ CUENTAS_USUARIO_GROUPS : "tiene"
    AUTH_GROUP ||..o{ CUENTAS_USUARIO_GROUPS : "agrupa"
    CUENTAS_USUARIO ||..o{ CUENTAS_CAMBIOUSUARIO : "registra cambios como administrador"
    CUENTAS_USUARIO ||..o{ CUENTAS_CAMBIOUSUARIO : "es la cuenta modificada"
    CUENTAS_USUARIO ||..o{ VINCULOS_ESTUDIANTE : "UUID estudiante_id"
    CUENTAS_USUARIO ||..o{ ASIGNACIONES_DOCENTE : "UUID docente_id"
    CUENTAS_CURSO ||..o{ ASIGNACIONES_DOCENTE : "UUID curso_id"
    CUENTAS_USUARIO ||..o{ SOLICITUDES_PROPUESTA : "UUID docente_id"
    CUENTAS_CURSO ||..o{ SOLICITUDES_PROPUESTA : "UUID curso_id"
    SECCIONES ||..o{ VINCULOS_ESTUDIANTE : "matricula"
    SECCIONES ||..o{ ASIGNACIONES_DOCENTE : "organiza"
    SECCIONES o|..o{ SOLICITUDES_PROPUESTA : "contextualiza"
    SOLICITUDES_PROPUESTA ||..o{ PROPUESTAS : "versiona"
    PROPUESTAS ||..o{ GENERACIONES : "origina"
    SOLICITUDES_PROPUESTA ||..o{ GENERACIONES : "conserva historial"
    GENERACIONES ||..o{ ETAPAS_GENERACION : "registra etapas"
    GENERACIONES o|..o{ TRABAJOS_TALLER : "crea o corrige"
    SOLICITUDES_PROPUESTA o|..o{ TRABAJOS_TALLER : "encarga propuesta"
    TRABAJOS_TALLER ||..o{ PIEZAS_TALLER : "produce"
    GENERACIONES ||--o{ DESTINATARIOS_ACTIVIDAD : "se asigna"
    CUENTAS_USUARIO ||..o{ DESTINATARIOS_ACTIVIDAD : "UUID estudiante_id"
```

Cada trabajo del taller apunta a **una solicitud o una generación**. La
migración V12 impone esa exclusión. Cada versión de una propuesta se identifica
dentro de su solicitud. Cada destinatario queda asociado a la generación
publicada y al estudiante.

### Partidas, avance, puntos y personalización

```mermaid
erDiagram
    CUENTAS_USUARIO ||..o{ PARTIDAS : "UUID usuario_id"
    PARTIDAS ||--o{ AVISOS_PARTIDA : "recibe"
    PARTIDAS ||..o{ AVANCES_ACTIVIDAD : "registra"
    PARTIDAS ||..o{ PUNTOS_RETO : "otorga"
    SOLICITUDES_PROPUESTA ||--o{ AVANCES_ACTIVIDAD : "actividad_id"
    SOLICITUDES_PROPUESTA ||--o{ PUNTOS_RETO : "actividad_id"
    GENERACIONES ||..o{ AVANCES_ACTIVIDAD : "version jugada"
    GENERACIONES ||..o{ PUNTOS_RETO : "version jugada"
    CUENTAS_USUARIO ||..o{ AVANCES_ACTIVIDAD : "UUID estudiante_id"
    CUENTAS_USUARIO ||..o{ PUNTOS_RETO : "UUID estudiante_id"
    CUENTAS_USUARIO ||..o| CUENTAS_MONEDAS : "UUID estudiante_id"
    CUENTAS_MONEDAS ||..o{ MOVIMIENTOS_MONEDAS : "conserva"
    PARTIDAS o|..o| MOVIMIENTOS_MONEDAS : "premio por partida"
    SOLICITUDES_PROPUESTA o|..o{ MOVIMIENTOS_MONEDAS : "actividad premiada"
    CUENTAS_USUARIO ||..o| APARIENCIAS_ESTUDIANTE : "UUID estudiante_id"
    CUENTAS_USUARIO ||..o{ CONSULTAS_SABIO : "UUID docente_id"
    SOLICITUDES_PROPUESTA o|..o{ CONSULTAS_SABIO : "contexto opcional"
```

Los identificadores compuestos distinguen el orden de cada aviso, el avance por
estudiante y actividad, y los puntos por estudiante, actividad y reto. Las
monedas se calculan a partir de los movimientos registrados. La apariencia
guarda el pelaje y los accesorios del estudiante.

Fuentes del modelo en el código:

- [Modelos de Django](../admin-api/cuentas/models.py) y [migraciones de cuentas](../admin-api/cuentas/migrations/).
- [Migraciones del esquema edu](../edu-api/src/main/resources/db/migration/).
- [Cliente de autenticación y catálogo de Spring](../edu-api/src/main/java/pe/kusi/edu/service/DjangoInternoClient.java).

## Gantt

![Gantt de Kusi con la planificación de septiembre a noviembre de 2026](diagramas/gantt-kusi.png)

Las fechas corresponden a la replanificación y la Tabla 7 del informe. Cada
rango incluye ambos días. El Gantt registra ventanas planificadas de trabajo y
cierre de sprint.

| Tramo | Desde | Hasta | Objetivo |
| --- | --- | --- | --- |
| Primer intento | 22 sep. 2026 | 5 oct. 2026 | Preparar cuatro historias para la revisión inicial. |
| Sprint 1 | 6 oct. 2026 | 13 oct. 2026 | Cuentas, secciones, acceso y propuestas. |
| Sprint 2 | 14 oct. 2026 | 27 oct. 2026 | Generación y recorrido del juego. |
| Sprint 3 | 28 oct. 2026 | 10 nov. 2026 | Revisión, publicación y partidas. |
| Sprint 4 | 11 nov. 2026 | 24 nov. 2026 | Progreso, logros, personaje y cierre. |
