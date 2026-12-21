# Kusi · producto y alcance vigente

Actualizado el 1 de diciembre de 2026. Autoría de lu11zcb y Jesus529.

Kusi crea juegos educativos con IA para 1.º y 2.º grado de primaria en Perú. Busca ayudar al docente a preparar actividades interactivas para su clase. El impacto sobre el aprendizaje requiere una evaluación en el aula.

## Usuarios y arquitectura

- El panel de administración gestiona cuentas, secciones, cursos y asignaciones. Usa React y Django, con las operaciones educativas en Spring Boot.
- El docente elige un curso y una sección autorizados, indica el tema y revisa la propuesta. Kusi Sabio responde consultas sobre el avance en sus propias actividades.
- El estudiante entra por DNI en una aplicación nativa de Kotlin y Jetpack Compose organizada en MVVM. La biblioteca muestra las actividades publicadas y asignadas a su cuenta.
- Django y Spring comparten PostgreSQL y separan sus datos en los esquemas `admin` y `edu`.

## IA y juego

La IA propone una actividad a partir del tema y el grado. Cuando el docente aprueba la propuesta, el taller crea el juego con el kit de Kusi. El reproductor Phaser ejecuta el juego y comparte con el panel y la app el avance de la partida.

Spring registra cada solicitud y su propuesta aprobada en el buzón del taller. El juego pasa comprobaciones antes de quedar disponible para la prueba docente. El envío a la sección se realiza desde el panel.

## Incremento actual

La app abre las actividades en una WebView y registra los avisos de partida. El estudiante puede consultar sus logros, ganar monedas al terminar una actividad y comprar accesorios para su cuy en la tienda. El docente puede revisar el progreso y las respuestas de sus secciones.
