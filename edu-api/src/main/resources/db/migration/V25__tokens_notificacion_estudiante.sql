-- Cada estudiante recibe avisos solo en el dispositivo de su sesión vigente.
CREATE TABLE tokens_notificacion_estudiante (
    estudiante_id UUID PRIMARY KEY,
    token VARCHAR(1024) NOT NULL UNIQUE,
    sesion VARCHAR(64) NOT NULL
);
