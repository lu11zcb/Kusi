CREATE TABLE preferencias_sonido (
    estudiante_id UUID PRIMARY KEY,
    silenciado BOOLEAN NOT NULL,
    volumen INTEGER NOT NULL CHECK (volumen BETWEEN 0 AND 100)
);
