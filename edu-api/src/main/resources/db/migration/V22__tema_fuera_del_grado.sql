-- Cuando el tema del docente no tiene ninguna parte que se enseñe en el grado de la sección (por ejemplo, derivadas en
-- 1.º grado), el proponedor no inventa un juego: deja un aviso para el docente y 2 o 3 temas cercanos del grado, en JSON:
-- { "mensaje": "...", "temas": ["...", "..."] }. Se borra al reintentar la solicitud.
ALTER TABLE solicitudes_propuesta ADD COLUMN fuera_del_grado TEXT;
