# Comprobaciones de la tarea 1

- `node --test juego/pruebas/*.test.js` ejecutó 7 pruebas y todas pasaron. Node 24 interpretó la ruta al directorio como un módulo y devolvió `MODULE_NOT_FOUND`. La ruta con el patrón ejecutó la suite una vez.
- `node --check` pasó para los dos módulos de escena y dibujo. La búsqueda del nombre prohibido en `juego/` devolvió cero coincidencias.
- La compilación, la consola y el recorrido en el navegador quedan para el rol revisor, según la instrucción del supervisor.

El muelle presenta en voz los números nuevos y reparte los dígitos del 1 al 10 entre los diez globos de la ronda y los diez del repaso. La ronda conserva distractores con el mismo número o color para los seis pedidos. Los aciertos del repaso también se atan al arco. Con los pedidos normales ya están presentes los seis colores del arcoíris.

# Comprobaciones de la tarea 2

- `node --test pruebas/*.test.js` desde `juego/` se ejecutó una vez. Pasaron las 8 pruebas, incluidas la del salto de práctica, la distancia inicial de los cangrejos y las franjas libres para el HUD y los controles.
- Revisé las capturas originales del supervisor de los niveles 1 y 3. Las capturas nuevas a 1280 × 720 y 800 × 360, la consola y la compilación quedan para el revisor por la restricción del encargo. Aquí no abrí el navegador ni ejecuté la compilación.
- `window.__globosIsla.globos[].colorPintado`, `practica.colorPintado` y `coloresDelArco` muestran el RGB leído de la textura del globo, en el lateral visible junto a la etiqueta. El marcador cuenta los globos de cada nivel e incorpora los tres pedidos adicionales al empezar el repaso.

# Comprobaciones de la corrección 1

- Ejecuté `node --test pruebas/*.test.js` una vez desde la carpeta del juego del trabajo. Pasaron las 9 pruebas, incluidas la separación de 130 px en el muelle y el repaso y la comprobación de que los pedidos se alcanzan con la física del kit.
- Contrasté los suavizados de la escena con el mapa de la versión local de Phaser. La búsqueda del nombre prohibido en la carpeta del juego devolvió cero coincidencias.
- Por instrucción del supervisor, quedan a cargo del revisor la compilación y el recorrido del nivel 3 con efectos hasta el repaso, el arcoíris y el cierre, incluido el aviso `fin` y la comprobación de la consola. Las capturas nuevas del inicio y del arcoíris final también quedan para esa revisión.

# Comprobaciones de la corrección 2

- Ejecuté `node --test pruebas/*.test.js` una vez desde la carpeta del juego del trabajo. Pasaron las 9 pruebas, incluidas la separación mínima de 130 px y la comprobación de que los pedidos del repaso se alcanzan con la física del kit.
- Revisé las dos capturas de la revisión anterior y cotejé las coordenadas nuevas con los límites del arco y los pasos del baile.
- Por instrucción del supervisor, quedan a cargo del revisor la compilación, las capturas nuevas de ambas celebraciones y el recorrido completo del nivel 3 con efectos y con `?vida=0`, incluido el cierre, el aviso `fin` y la comprobación de la consola en busca de `pageerror`.

# Comprobaciones de la tarea 5

- Ejecuté una vez desde esta carpeta: node --test pruebas/*.test.js. Pasaron las 10 pruebas. La ruta apunta a los archivos de la suite para que Node 24 los ejecute.
- Las pruebas aceptan el guion completo, simulan los saltos a los globos y revisan los anchos, las dos rondas del muelle y los tramos libres para esquivar a los cangrejos. El validador rechaza globos encimados, invasiones del tramo y posiciones fuera de las franjas permitidas.
- La búsqueda del nombre prohibido en la carpeta del juego devolvió cero coincidencias.
- La compilación, la revisión visual y el recorrido en el navegador quedan a cargo del revisor por indicación del supervisor.

# Comprobaciones de la tarea 6

- Ejecuté una vez `node --test pruebas/*.test.js` desde esta carpeta. Pasaron las 12 pruebas, incluidas la llegada al lado del loro en los tres niveles, el aterrizaje tras saltar sobre él y la escala pareja de los apoyos.
- El validador acepta el guion completo y comprueba que el repaso quede en la última pantalla. La búsqueda del nombre prohibido en la carpeta del juego devolvió cero coincidencias.
- La compilación, la revisión visual y el recorrido en el navegador quedan a cargo del revisor por indicación del supervisor.

# Comprobaciones de la tarea 7

- Ejecuté `node --test pruebas/*.test.js` una vez desde la carpeta del juego. Pasaron las 16 pruebas, incluidas las de pisotón, choque lateral, salto sin contacto y punto seguro en ambos sentidos de los tres niveles.
- La compilación y la comprobación visual de las animaciones en el navegador quedan a cargo del revisor por indicación del supervisor.

# Comprobaciones de la tarea 8

- Ejecuté `node --test pruebas/*.test.js` una vez desde la carpeta del juego. Pasaron las 18 pruebas, incluidas la secuencia de palabras de los tres niveles, el catálogo de frases y el bloqueo de cinco toques seguidos.
- La búsqueda del nombre prohibido en la carpeta del juego devolvió cero coincidencias.
- La compilación y el recorrido en el navegador quedan a cargo del revisor por indicación del supervisor.

# Comprobaciones de la tarea 10

- Ejecuté `node --test pruebas/*.test.js` una vez desde la carpeta del juego, con el patrón de archivos que usa Node 24 en este trabajo. Pasaron las 19 pruebas. El validador acepta el guion de ejemplo y rechaza globos al alcance de cruces de pozas, huecos sin poza y cruces durante el repaso, incluso si la brisa lleva el globo al margen.
- La búsqueda del nombre prohibido en la carpeta del juego devolvió cero coincidencias. La compilación y el recorrido en el navegador quedan a cargo del revisor por indicación del supervisor.

# Comprobaciones de la tarea 11

- Ejecuté `node --test 'pruebas/*.test.js'` una vez desde la carpeta del juego. Pasaron las 21 pruebas. La suite usa el patrón de archivos de Node 24, rechaza la fila de repaso a 116 px y comprueba el bloqueo de toques mientras Kusi dice el primer pedido, con y sin efectos.
- La búsqueda del nombre prohibido devolvió cero coincidencias. La compilación y el recorrido en el navegador quedan a cargo del revisor por indicación del supervisor.
