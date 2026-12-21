CREATE TABLE retos_amistosos (
    id UUID PRIMARY KEY,
    docente_id UUID NOT NULL,
    seccion_id UUID NOT NULL REFERENCES secciones(id),
    titulo VARCHAR(100) NOT NULL,
    creado_en TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (docente_id, seccion_id, titulo)
);

CREATE TABLE actividades_reto_amistoso (
    reto_id UUID NOT NULL REFERENCES retos_amistosos(id) ON DELETE CASCADE,
    actividad_id UUID NOT NULL REFERENCES solicitudes_propuesta(id) ON DELETE CASCADE,
    PRIMARY KEY (reto_id, actividad_id)
);

CREATE TABLE participantes_reto_amistoso (
    reto_id UUID NOT NULL REFERENCES retos_amistosos(id) ON DELETE CASCADE,
    estudiante_id UUID NOT NULL,
    PRIMARY KEY (reto_id, estudiante_id)
);
