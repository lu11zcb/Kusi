# Comprobaciones

## Tarea 10 — bloqueo hasta alejarse

- `logica/carga.js` añade una actualización sin mutaciones que libera `esperaAlejarse` solo a más de 100 px. `cambiarCarga` rechaza los objetos bloqueados y conserva el plazo previo de 1500 ms, superior al mínimo de 1 s solicitado.
- La escena marca lo recién soltado y actualiza el bloqueo de todos los objetos sueltos antes de buscar qué recoger. La posición de la flauta en `datos/plaza.js` no se modificó.
- La prueba nueva comprueba espera quieto con y sin carga, el límite exacto de 100 px, alejamiento superior, plazo mínimo y regreso para recoger, sin modificar los datos recibidos.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 26 aprobadas, 0 fallidas.
- No quedaron cambios solicitados pendientes. No se ejecutó compilación ni se abrió navegador, por instrucción del supervisor. Queda pendiente la revisión visual por el otro rol.

- `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 12 pruebas aprobadas, en la única ejecución solicitada.
- `node --check escenas/EscenaTrajeInti.js`: sintaxis correcta.
- Una prueba adicional de Lana se escribió después de ejecutar las pruebas: queda pendiente ejecutarla en la siguiente revisión. Un error de ruta impidió guardarla antes de esa ejecución.
- No se ejecutó la compilación ni se abrió el navegador, según el encargo. Queda pendiente comprobar visualmente la escena y sus sonidos.

## Tarea 4b1 — plaza viva

- Las llamadas `actualizarVidaInti(this)` en `update` y `vidaDeLana(this, moviendo)` en `moverLana` ya estaban conectadas; se conservaron sin duplicarlas ni modificar la 4a.
- Se añadió `escenas/plazaViva.js`: tres cuerdas curvas con banderines cada 34 px, colores de fiesta, borde café, sombra de tela y ondulación desfasada. Durante el aviso y la ráfaga se tensan y ondean rápido hacia el viento. Están al norte de Inti y debajo de la interfaz.
- La pileta tiene gotas en arco desde el platillo hasta el estanque y anillos que se expanden. Los objetos se reutilizan en cada cuadro.
- Se añadió una melodía pentatónica suave con ritmo alternado. Usa el contexto de audio existente, respeta Sonido y se inicia cuando el reproductor desbloquea el audio con un gesto. Al cerrar se detienen las notas.
- `?vida=0` conserva las cuerdas, las banderas, las gotas y los anillos dibujados, pero estáticos, y apaga esta música.
- La escena solo recibió la importación y las llamadas de creación y actualización del módulo.
- Única ejecución en esta tarea: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 13 aprobadas, 0 fallidas.
- No se ejecutó `npm run build` ni se abrió un navegador, según el encargo. Queda pendiente la revisión visual y auditiva por el rol autorizado; las pruebas de lógica no verifican el renderizado ni el audio. No quedaron cambios de código solicitados pendientes.

## Tarea 4b2 — ambiente y audio de fiesta

- Se amplió `escenas/plazaViva.js` conservando banderines y pileta: seis mariposas con alas articuladas entre las flores, tres pájaros con sombra, tres sombras de nube con alfa 0,10 y doce hojas reutilizadas que aumentan durante el aviso del viento. Los árboles también se mecen entre ráfagas. Con vida apagada se conserva el decorado estático.
- `logica/decoracionPlaza.js` distribuye plantas pequeñas del kit con `repartirYColocar`/`darVida`, fuera de los escondites, objetos grandes, Inti, baúl y corredores hacia los escondites. Se conservaron las pistas brillantes y las sombras y flote de prendas sueltas.
- `escenas/musicaFiesta.js` agenda flauta senoidal con vibrato y bombo triangular con el reloj del contexto de audio: melodía pentatónica, compases de dos tiempos y pares 0,75/0,25. Arranca al tocar o mover, baja durante las frases del HUD y la voz del navegador, respeta silencio y vidaActiva, acelera y sube en el final. Se añadieron puf y tin y limpieza al cerrar la escena.
- Se redujo el ambiente común a seis puntos y el confeti final a ocho. Las hojas se reutilizan en lugar de crearse durante cada ráfaga. Al finalizar se ocultan hojas y puntos de ambiente para dejar espacio al confeti.
- Única ejecución solicitada: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 14 aprobadas y 1 fallida. Pasaron la nueva prueba pentatónica/compás y las trece anteriores. La nueva comprobación de densidad detectó menos de 14 plantas en una ventana de la plaza.
- Se corrigió después el reparto: separación de 40 px y plantas de 26–32 px, conservando las exclusiones. No se repitieron las pruebas por la instrucción de ejecutarlas una sola vez. Queda pendiente validar esta corrección de densidad y comprobar imagen, rendimiento y sonido con el rol autorizado. No se ejecutó build ni se abrió ningún navegador.
- Búsqueda de la palabra prohibida y de setTintFill: solo coincidieron las dos expresiones de validación preexistentes; no hay nuevas menciones ni se usa setTintFill.

## Tarea 5 — fiesta final y ventaja de Lana

- Se añadió `escenas/fiestaFinal.js`, con estrellas de radio 40 fijadas a pantalla, aparición cada 300 ms con sonido y rebote, duración de 2500 ms por estrella y cartel central de nivel durante 1500 ms. La escena recibe importación, llamadas y condiciones pequeñas para pausar viento y Lana durante la transición.
- La última entrega del nivel 3 inicia la fiesta tras llegar la ropa: el contenedor vestido de Inti repite tres saltos, vaivén de ±8° y giro horizontal completo. Lana se acerca por el lado izquierdo libre, luce un moño rojo y amarillo con cintas y da dos saltos. Caen 40 papelitos reutilizados fijos a pantalla; ondean más los banderines y se activa la música final existente.
- Kusi dice `cierre.mensaje` y después las tres frases de repaso cada 5500 ms. Se espera un intervalo final y a que la síntesis web termine antes de emitir `fin`, protegido por el control de aviso único existente. El HUD no proporciona devolución de fin de voz nativa: allí se conserva el intervalo de lectura.
- El viento queda calmado y Lana deja de perseguir; el protagonista sigue caminando. Con vida apagada se conservan Inti vestido, Lana con listón, confeti estático, frases y aviso final sin baile ni desplazamiento de Lana. La entrada directa al nivel 3 usa los mismos módulos y datos, sin depender de niveles previos.
- Lana sin ropa mantiene 320 px en nivel 2 y 260 px en nivel 3; retrocede al 20 % de la velocidad del protagonista cuando este se acerca. Se ajustó su prueba y se añadió cobertura de aproximación, retroceso y separación en ambos niveles.
- Única ejecución de `node --test pruebas/*.test.js`, con directorio de trabajo completo `juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego`: 16 aprobadas, 0 fallidas, incluida la corrección de densidad pendiente de la tarea anterior.
- Comprobación de sintaxis de los dos módulos de escena: correcta. La búsqueda de términos prohibidos solo encuentra las expresiones preexistentes del validador.
- No se ejecutó build ni se abrió un navegador, por instrucción del supervisor. Queda pendiente comprobar visualmente la fiesta, los tiempos percibidos de voz y audio y la entrada de depuración `saltarA(3)`; las pruebas de lógica no verifican Phaser. No quedan cambios solicitados de código pendientes.


## Corrección de tarea 5 — Lana amable y listón al cuello

- Cambios pequeños en `logica/lana.js`: persecución al 50 % en nivel 2 y al 55 % en nivel 3, máximo cuatro segundos mediante las reglas del kit, y seis segundos sin perseguir tras una captura. No se modificó el kit.
- Tras tres capturas en el mismo nivel Lana deja su última prenda en el escondite y permanece en descanso con la «z», sin seguir ni perseguir. Una señal de transición hace que Kusi diga una sola vez «¡Lana se cansó y se echó a dormir!». Crear el siguiente nivel reinicia las capturas y la despierta.
- En `escenas/fiestaFinal.js`, el listón se sitúa 45 px sobre los pies y se reduce al 80 %.
- Se ajustó la prueba de espera y se añadieron pruebas de velocidad y duración por nivel, sueño persistente con y sin carga, aviso único del sueño y despertar al cambiar de nivel.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 18 aprobadas, 0 fallidas.
- No quedaron cambios de código solicitados pendientes. No se ejecutó build ni se abrió un navegador por instrucción del supervisor. Queda pendiente la revisión visual del cuello y la postura, y escuchar el aviso en la partida; corresponde al rol revisor.

## Tarea 6 — escala de Inti y probador por toque

- Inti mide 200 px visibles, con los pies en (960, 930); el baúl mide 90 px y se apoya en (1080, 930). Inti y su ropa comparten profundidad por los pies, sombra de contacto y colisión de base de 70 × 26 px; el baúl también tiene esa colisión. La ropa, el vaho y el refugio usan el tamaño reducido.
- Se añadió `escenas/probador.js`, con cambios de integración en la escena existente: velo fijo a pantalla debajo del HUD, Inti de 560 px visibles, carga a la izquierda, botón redondo Volver y entrada de 200 ms. El dibujo de ropa se comparte entre plaza y probador. Los cortes de la figura permiten separar los brazos en el gesto de recepción.
- El probador abre con carga a menos de 130 px y exige alejarse más de 180 px antes de regresar. Las zonas pendientes tienen borde pulsante y áreas de toque de al menos 64 px. Los toques usan la lógica curricular existente y conservan un aviso por intento en practicar/aplicar; tocar fuera no entrega nada. Se retiraron de la escena la entrega por detención y los brillos de la plaza.
- Acierto: vuelo de 300 ms, sonidos, gesto y cierre a los 900 ms; elección distinta: explicación, sacudida y nuevo intento; cosas sin vestir: frase de agradecimiento y regreso al origen. Volver conserva la carga. Mientras está abierto se detienen el desplazamiento, el viento y Lana; el HUD continúa activo.
- `window.__traje_inti` expone `probador` y `tocarZona(id)`, conservando `saltarA`. Se actualizó el README para describir el toque.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 20 aprobadas, 0 fallidas. Incluye dos pruebas nuevas de reapertura y tamaño/centro del área de toque.
- La sintaxis de los tres módulos de escena modificados se comprobó sin errores. La búsqueda de términos restringidos encuentra solo expresiones del validador y pruebas preexistentes; no se añadió uso de la API de tintado inexistente. Las funciones antiguas de detención permanecen como lógica sin uso en la escena, con sus pruebas existentes.
- No se ejecutó compilación ni se abrió navegador, según el encargo. Queda pendiente para el revisor comprobar visualmente el probador, las colisiones, el gesto, el audio y el orden entre protagonista e Inti. No quedaron cambios de código solicitados pendientes.

## Tarea 7 — suelo, variedad y viento natural

- Se añadió `datos/margenes.js` con la tabla del supervisor y medidas visibles. `escenas/suelo.js` aplica el origen en la base visible, tamaños corregidos, sombras negras de contacto al 32 %, colisiones de base y refugios. Inti conserva 200 px visibles; Lana conserva el anclaje de pies del kit y su sombra de personaje móvil.
- Se sustituyeron los adornos por el molle, el árbol menor volteado y los puestos distintos sin tinte; se retiró el árbol de (1320, 860). Se añadieron dos vasijas y dos costales con `repartirYColocar`, tamaños visibles aleatorios de 70 a 95 px y volteo al azar, evitando rutas, objetos y personajes. La prueba confirma que caben las cuatro piezas fuera de las zonas protegidas.
- Se eliminaron las plantas superpuestas, `puntosDeFlores` y los muros superiores con sus colisiones y refugios. Las mariposas conservan su recorrido sobre el fondo ilustrado. Prendas, cosas sueltas y huellas se ordenan por su posición menos 150 px; la carga sigue encima del protagonista.
- El viento tiene intensidad gradual compartida: aviso hasta 0,45, ráfaga próxima a 1 en 0,4 s y caída próxima a 0 en 1,2 s, conservando la dirección durante la caída. Árboles, molle y arbusto se doblan desde su base con desfases propios; los tres puestos se inflan y los banderines tensan su cuerda y ondean gradualmente. Las hojas conservan su comportamiento. La intensidad también decae al celebrar.
- Se registraron las cinco piezas nuevas y `fondo-cuento-3` en `juego.js`; la historia permanece como texto de tres frases.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 22 aprobadas, 0 fallidas.
- No se ejecutó `npm run build` ni se abrió navegador, por instrucción expresa del supervisor. Queda pendiente para el otro rol la revisión visual del apoyo, las superposiciones, las nuevas piezas, el viento y las tres láminas. No quedaron cambios solicitados de código pendientes.

## Tarea 8 — toques del probador y vaho

- Cambios pequeños en `escenas/probador.js`: velo y zonas de toque con factor de cámara cero; Volver aplica ese factor también a sus partes, incluido el fondo interactivo. Se confirmó en el Phaser instalado que `setScrollFactor(x, y, true)` admite actualizar los hijos directos.
- Las imágenes de base y perilla del joystick se ocultan al abrir y recuperan su visibilidad anterior al cerrar. Se conserva la pausa de movimiento existente mientras está abierto.
- En `escenas/vidaInti.js`, el vaho nace en las coordenadas 0,50 / 0,30 de la imagen, transformadas con la figura para acompañar respiración y saludo. Son círculos blancos de radio 2–4 px y opacidad 0,35, con salida escalonada, ascenso lateral corto y desvanecimiento. Temblor de hasta 2 px y salto de saludo de 6 px, proporcionales a los 200 px actuales; se conserva la inclinación suave.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 22 aprobadas, 0 fallidas.
- No se ejecutó `npm run build` ni se abrió navegador, según la instrucción del supervisor. Queda pendiente para el otro rol comprobar los toques con la cámara desplazada, Volver, la visibilidad del joystick y la posición visual del vaho. No quedaron cambios de código solicitados pendientes.


## Tarea 9 — cambiar la carga, fase del viento y consigna del probador

- Se reemplazó el intercambio limitado de cosa por prenda por el intercambio de cualquier carga con cualquier objeto suelto. `logica/carga.js` decide qué se deja y qué se toma, sin modificar los datos. La prenda dejada aparece en el lugar de la nueva, con salto corto y sombra; manzana y flauta vuelven a su origen. Lo dejado no se puede recoger durante 1500 ms. Se conserva una sola carga.
- Árboles, arbusto y toldos acumulan su fase con los segundos de cada cuadro. Los banderines acumulan por separado la fase del giro y la del ancho. La intensidad ya no multiplica el tiempo total del juego en sus oscilaciones; el probador pausa también estas fases y se conserva vida apagada.
- La llamada a Kusi estaba al final de la construcción del probador y descubrir solo la hacía una vez. Ahora se hace al empezar cada apertura, antes de construir los elementos; el pedido o la consigna se muestran con el globo fijo del HUD. La capa del probador sigue a profundidad 3500, debajo del HUD (4000). No se pudo confirmar visualmente la causa del síntoma ni su resultado sin navegador.
- Sintaxis de las tres escenas modificadas: correcta. La búsqueda de la palabra restringida encuentra solo las dos expresiones de validación preexistentes.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 24 aprobadas, 1 fallida. Pasaron las 22 pruebas anteriores y las dos nuevas del intercambio y del bloqueo temporal. La tercera prueba nueva omitía el pedido al preparar el vuelo y falló por ese dato ausente, antes de probar el intercambio.
- Se corrigió la preparación de esa prueba añadiendo el pedido por función de cabeza. No se repitieron las pruebas, cumpliendo la instrucción de una sola ejecución. Queda pendiente que el revisor confirme esa prueba corregida y juegue el intercambio, el viento y los globos de las tres fases. No se ejecutó `npm run build` ni se abrió navegador. Los cambios de código solicitados están escritos; la validación visual y la confirmación de la prueba corregida quedan para el siguiente rol.


## Tarea 11 — salida, Inti, Lana y prendas visibles

- Volver queda fuera de la capa, a profundidad 3600, con factor de cámara cero también en sus partes. El velo ya no recibe toques. Cada toque renueva el cierre de seguridad a los 20 s; al cerrar se destruyen botón y temporizadores.
- Inti usa su propio globo de 24 px, ancho máximo 260 px, junto a su cabeza en la plaza o el probador; dura 2,5 s y se desvanece. Sus frases están en FRASES.inti. Rechaza manzana y flauta, agradece alternando tres frases y habla de frío cada 10–14 s si faltan prendas y el protagonista está cerca.
- Kusi presenta a Lana al entrar en pantalla en el nivel 1. A menos de 120 px da dos saltitos, mueve la cabeza con la manga y trota alejándose, sin capturar. Se conserva el paso de nivel existente.
- Pistas de 70 px al costado, flechas doradas y chispas en escondites; anillo y flecha para ropa suelta; indicadores con dibujo y dirección fuera de pantalla, en una franja libre de HUD y joystick. Las caídas superiores se apartan de la interfaz. Manzana y flauta no tienen señales.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 27 aprobadas, 1 fallida. La prueba de frases esperaba grupos con cadenas y encontró listas dentro del grupo nuevo de Inti. Se corrigió el grupo a cadenas y se adaptaron sus consumidores, conservando el contrato anterior. No se repitió la ejecución por instrucción expresa.
- Pendiente: confirmar esa corrección con las pruebas y revisar visualmente el juego completo, Volver, las señales y las animaciones. No se compiló ni se abrió navegador, según el encargo. Todos los cambios solicitados están escritos.

## Tarea 13a — una vuelta para vestir a Inti

- Cada nivel pasa a terminado con sus dos prendas puestas; con una sola sigue en descubrir. Se eliminaron las vueltas de práctica y aplicación, sus pedidos, estados, vuelos de ropa y pruebas asociadas. El viento conserva sus avisos, empuje y refugios; Lana conserva la captura de la carga.
- Cada intento en una zona del probador emite accion, incluidos los desaciertos, la manzana y la flauta, con el reto «Nivel N · Vestir a Inti», respuesta y correcto. Ayuda comparte el mismo reto. Se conservan reto_completado y fin.
- Se añadieron las frases exactas de encontrar y dondeVa para las seis prendas. Al acertar Kusi explica parte y función, mientras Inti agradece en su globo. Se actualizaron las primeras ayudas de los tres niveles y la descripción del juego.
- El paso de nivel se agenda al terminar el vuelo de colocación de 300 ms, independientemente del temporizador de cierre del probador, para que cerrar no pueda cancelar el avance.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 28 aprobadas, 0 fallidas. Incluye las tres transiciones con una y dos prendas, avisos acertados y equivocados, estado intacto al equivocarse, cosas que no son ropa y frases de hasta 90 caracteres.
- La búsqueda de los nombres retirados no encontró llamadas en escenas, lógica ni pruebas. La búsqueda del término restringido encontró únicamente validaciones preexistentes y la coincidencia parcial «cuyo» de un comentario preexistente.
- No quedaron cambios solicitados de código pendientes. No se ejecutó build ni se abrió navegador, por instrucción del supervisor. Queda pendiente la revisión visual y auditiva por el otro rol.


## Tarea 13b — ropa puesta, globo y última prenda

- Se sustituyó la colocación antigua por las fracciones, giros y volteos indicados; se agregaron los seis márgenes y ORDEN_ROPA. Plaza y probador comparten el dibujo por centro visible, con la cara debajo de la ropa.
- El globo usa letra de 28 px y tamaño según el texto. En la plaza se centra sobre el pelo o el sombrero; en el probador queda junto a la mejilla. Conserva su lugar de nacimiento y, si se cierra su probador, se desvanece en 200 ms. Manzana y flauta cierran primero el probador y después muestran la frase en la plaza.
- La última prenda espera 900 ms antes de cerrar y terminar el nivel, con temporizador independiente de p.cierre. Cerrar el probador actualiza siempre la ropa de la plaza.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 29 aprobadas, 0 fallidas. Incluye colocación y margen para cada prenda, cantidad de imágenes por par y las seis entradas del orden de ropa.
- No quedan cambios de código solicitados pendientes. No se ejecutó build ni se abrió navegador, según el encargo. Queda pendiente para el otro rol verificar visualmente ropa, globos y celebración con la última prenda puesta.
## Tarea 13c — respetar el globo de Inti

- Cambio puntual en `escenas/globoInti.js`: mientras existe un globo de Inti en escena, la actualización aplaza la frase de frío cuatro segundos y sale. Cada llamada a `hablarInti` programa la siguiente frase de frío dentro de 10 a 14 segundos.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 29 aprobadas, 0 fallidas.
- No quedan cambios solicitados pendientes. No se ejecutó build ni se abrió navegador por instrucción del supervisor. Queda pendiente para el otro rol comprobar visualmente la frase al entregar la flauta y cerrar el probador.

## Tarea 13d — capas de ropa para el cuerpo de Inti

- Se registraron las seis piezas puesta-<prenda>, conservando las prendas sueltas. Cada prenda puesta usa una imagen en (0, 0), el mismo tamaño cuadrado que Inti y el orden de ORDEN_ROPA. La plaza conserva la base de la figura; ambas llamadas del probador usan base 0.96.
- Se retiraron COLOCACION y los seis márgenes de prendas. Se actualizó la prueba para comprobar las seis prendas en ORDEN_ROPA y sus capas en piezas de la ficha.
- Al recibir ropa en el probador se conserva el saltito y se retira la apertura de los brazos.
- Única ejecución: `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`: 29 aprobadas, 0 fallidas.
- No quedan cambios solicitados pendientes. Por instrucción del supervisor no se ejecutó build ni se abrió navegador; queda para otro rol la revisión visual del calce de las capas.

## Tarea 13e — movimiento al ponerse la ropa

- La prenda suelta viaja, se encoge al 60 % de su escala y se desvanece en 250 ms. La capa nueva entra a los 120 ms y llega en 320 ms con el desplazamiento y la curva de su prenda. Las capas anteriores conservan su lugar durante la entrada.
- Al llegar la capa salen ocho chispas doradas durante 400 ms, se desvanece el borde de la prenda en 200 ms e Inti sonríe y da su saltito. Con la capa de vida apagada, la ropa aparece de inmediato. El probador cierra a los 900 ms y la última prenda termina el nivel en ese mismo momento.
- Única ejecución de `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron 30 pruebas, incluida la comprobación de los seis desplazamientos y curvas de `PONERSE`. La búsqueda del término restringido encontró únicamente las dos validaciones preexistentes.
- Queda para el revisor ver la animación en el juego. La compilación y el navegador se omitieron por instrucción del supervisor.

## Tarea 13f — frases de Kusi para grabar

- `frases.js` exporta `frasesDeKusi()` con los textos fijos, las respuestas para cada prenda en las demás zonas y las pistas de Lana para cada escondite. Incluye las frases de respaldo. Las frases del guion las reúne el taller y las de Inti se muestran en su globo.
- Se revisaron las llamadas con `grep -Rn 'decir(' escenas logica`. La búsqueda del término restringido en los dos archivos nuevos no tuvo coincidencias.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 34 pruebas, incluidas las cuatro nuevas.
- La grabación de voz y la comprobación en navegador quedan a cargo del taller. La compilación queda a cargo del rol de revisión.

## Tarea 13g — concordancia de las prendas

- `FRASES.otraParte` usa «van» con las mangas, los guantes y las botas y «va» con el sombrero, el poncho y el pantalón. El resto de `FRASES` ya tenía la concordancia correcta.
- La prueba nueva comprueba el texto completo para las mangas en la cabeza y el sombrero en el tronco.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 35 pruebas.
- La compilación y la comprobación en navegador quedan a cargo del rol de revisión, según el encargo.

## Tarea 13h — entrada del poncho

- El poncho baja desde −45 px. La capa nueva de cada prenda pasa de alfa 0 a 1 en los primeros 90 ms de su movimiento de 320 ms.
- Se actualizó la prueba de `PONERSE`. Pasaron las 35 pruebas en la única ejecución de `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`.
- La compilación y la revisión visual en el navegador quedan a cargo del revisor, según el encargo.

## Tarea 13i — regalos, fuente y saltos

- La manzana y la flauta tienen una sola zona de toque sobre Inti. Él come la manzana en tres mordiscos y toca cuatro notas con la flauta. La manzana reaparece al comenzar el próximo nivel y la flauta regresa a su sitio al cerrar el probador. Las cuatro frases de Kusi están en el catálogo de voz. Los regalos quedan fuera de la evaluación.
- El platillo, el chorro, las cortinas y las ondas usan fracciones de la imagen de la pileta. El agua se dibuja justo encima de la pieza y queda quieta con la capa de vida apagada.
- Inti y Lana se agachan, se estiran al subir y amortiguan la caída en las celebraciones. Inti conserva la orientación durante la fiesta final.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 37 pruebas. La búsqueda de la palabra restringida encontró dos validaciones preexistentes.
- Quedan para el rol de revisión la compilación y la comprobación visual y auditiva en el juego. La grabación de las frases nuevas corresponde al taller.

## Tarea 13j — los regalos a la altura de la boca

- Los dos regalos toman como referencia la boca en (0,5; 0,355). La manzana llega a (0,5; 0,375) a la mitad de su tamaño anterior y se encoge en tres mordiscos con migas hacia abajo.
- La zampoña conserva la fila de tubos horizontal, con el borde visible de arriba a la altura de los labios y un ancho visible de 0,22 de la figura. Se desplaza suavemente de lado a lado mientras suena. Las notas de 34 px, rojas, amarillas y azules, llevan un borde café de 4 px y se desvanecen al subir hacia los lados.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 37 pruebas. La búsqueda de la palabra restringida solo encontró dos validaciones y una coincidencia parcial en un comentario, todas preexistentes.
- La compilación y la revisión visual en el navegador quedan a cargo del revisor, según el encargo.

## Tarea 13k — el baile de Inti

- La ficha incluye `inti-baila`. La fiesta registra los tres cuadros de 768 × 768 una vez por textura y muestra la secuencia 0, 1, 2, 1 cada 340 ms. Inti salta 18 px en los cuadros 0 y 2 y se agacha en el 1. Con `?vida=0` queda quieto en el cuadro 1. La sombra sigue apoyada en el suelo.
- El baile usa el origen, el tamaño de base y la profundidad del contenedor vestido. El cierre de la fiesta, el salto de nivel de revisión y el reinicio restauran el contenedor y retiran la imagen del baile.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 37 pruebas. La búsqueda del término restringido en los archivos de código modificados quedó sin coincidencias.
- La compilación y la comprobación visual y auditiva del baile en el navegador quedan a cargo del rol de revisión, según el encargo.

## Tarea 13l — soltar la carga y recuperar la prenda que se lleva el viento

- «Soltar» aparece con el dibujo de la carga junto al borde inferior derecho. La ropa cae a los pies con un salto, sombra y señal, y se puede recoger después de alejarse. La manzana y la flauta vuelven a su origen. El botón se oculta en el probador y en las transiciones.
- Una ráfaga puede llevarse una prenda puesta del nivel actual una vez por nivel incompleto. La prenda gira, aterriza en la plaza apartada del HUD y vuelve a estar disponible. Kusi pide que la recuperes e Inti dice «¡Brrr!» en su globo. Se registraron las frases en `frasesDeKusi()`. La ráfaga queda fuera del conteo de acciones y estrellas.
- El marcador muestra el poncho y una cifra como «1/2». La transición empieza al colocar la última prenda y conserva la animación de vestirla y la celebración.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 40 pruebas.
- La compilación y la revisión visual y auditiva en el navegador quedan a cargo del rol de revisión, según el encargo.

## Tarea 13m — dibujos de Inti con la ropa puesta

- Se registraron los siete dibujos de Inti vestido. La plaza y el probador eligen el dibujo que ya incorpora más prendas puestas y completan la combinación con las capas de respaldo. El sombrero se dibuja sobre la cara. La plaza vuelve a calcular el dibujo cuando el viento se lleva una prenda.
- El probador corta las cinco partes del dibujo vigente. Al llegar la prenda con su movimiento de `PONERSE`, prepara los cortes del nuevo dibujo y hace un fundido de 120 ms para retirar las capas que ese dibujo incorpora. Con `?vida=0` el cambio es inmediato. El frío se sigue viendo en la cara y el temblor.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 43 pruebas, incluidas las tres del dibujo por estado. La búsqueda del término restringido solo encontró las dos validaciones preexistentes.
- La compilación y la revisión visual del fundido, los recortes y la pérdida de prendas quedan a cargo del rol de revisión, según el encargo.

## Tarea 13n — Inti mueve los brazos

- La plaza y el probador comparten los cortes de Inti. Los codos y las manos se midieron en los PNG. El dibujo y las capas de respaldo se recortan de nuevo al cambiar la ropa y conservan el mismo anclaje para los pies. El sombrero sigue encima de la cara.
- Con la capa de vida, el frío reúne el temblor con seis roces de los antebrazos cada tres segundos. Una mano lleva la manzana a la boca para tres mordiscos. Las dos manos sostienen la flauta mientras se mueve de lado a lado. Inti levanta los brazos al recibir una prenda y al celebrar. Los gestos vuelven suavemente al reposo.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron 47 pruebas, incluidas cuatro nuevas sobre los cortes y los gestos. La búsqueda del término restringido encontró las dos validaciones preexistentes.
- La revisión visual de las uniones, el alcance y el agarre en el juego queda pendiente para el rol de revisión. La compilación y el navegador se reservaron para ese rol por instrucción del supervisor.

## Tarea 13o — celebración y atajos de revisión

- La última prenda activa `enTransicion` y emite `reto_completado` en el mismo toque. A los 900 ms se cierra el probador y luego empiezan las estrellas y la celebración. El anuncio del siguiente nivel llega después de las estrellas.
- `window.__traje_inti.darAInti(id)` carga la manzana, la flauta o una prenda, coloca al protagonista junto a Inti y abre el probador. `sentirFrio()` inicia el gesto de frotarse los brazos en la plaza o en el probador cuando Inti está disponible y la capa de vida está activa.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron 47 pruebas. La búsqueda del término restringido encontró dos comprobaciones preexistentes y una coincidencia parcial en un comentario.
- La compilación y la comprobación visual de la celebración y de los atajos quedan a cargo del rol de revisión, según el encargo.

## Tarea 13p — Kusi habla en primera persona

- La primera ayuda de los tres niveles dice «Escúchame: te digo para qué sirve la parte donde va.». La búsqueda en `logica/`, `escenas/`, `frases.js` y el guion solo encontró esas tres menciones en frases habladas.
- Se añadió una prueba que comprueba la ausencia de «Kusi» en cada frase de `frasesDeKusi()` y en el guion completo.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 48 pruebas.
- La compilación y la comprobación en el navegador quedan a cargo del rol de revisión.

## Tarea 13q — Lana, la ráfaga y el globo de Inti

- Lana empieza con la boca vacía en los tres niveles. La canasta guarda las mangas desde el inicio y el catálogo de voz recoge la nueva presentación de Lana y los avisos de la ráfaga.
- Al caer la prenda, Lana la señala con «!» y corre al 60 % de la velocidad del protagonista. Si el niño llega primero o empata, recoge la prenda y Lana da un saltito antes de volver a pasear. Si gana Lana, la lleva en la boca hasta un escondite lejano y Kusi da la pista. Esa recogida queda fuera del conteo de estrellas. Si Lana ya lleva otra prenda, termina de esconderla antes de correr por la que soltó el viento.
- El globo del probador tiene el borde derecho en x = 560 y el centro en y = 330. La propiedad de Phaser `scaleX` refleja el dibujo de la colita y el texto conserva su orientación. Inti da un saltito al recibir la prenda.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 51 pruebas. La búsqueda del término restringido solo encontró las dos validaciones preexistentes.
- Quedan pendientes la compilación, la comprobación visual y auditiva en el navegador y la grabación de las frases nuevas.

## Tarea 13r — Gestos dibujados de Inti

- Las doce tiras se cargan como piezas de dos cuadros de 768 × 768. Se retiraron los antebrazos recortados, sus medidas y sus pruebas. En la plaza y el probador el cuerpo vuelve a ser una imagen. El sombrero sigue encima y la cara del gesto viene en la tira.
- Con la capa de vida, el frío combina cuatro cuadros de 250 ms con el temblor cada tres segundos mientras falten prendas. La manzana desaparece al llegar a la boca y se alternan tres mordidas con tres cuadros de masticar, con migas y un corazón. La flauta desaparece al llegar a Inti, alterna cuadros con las cuatro notas y regresa a su lugar al cerrar el probador. Si falta la tira para la ropa puesta, Inti tiembla o da un saltito. `sentirFrio()` y `darAInti(id)` se conservan para la revisión.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 49 pruebas, incluidas las dos de selección de tiras. La búsqueda del término restringido encontró las dos validaciones preexistentes y coincidencias parciales.
- La compilación y la comprobación visual y auditiva en el juego quedan a cargo del rol de revisión, según el encargo.

## Tarea 13s — El viento, los turnos de voz y Soltar

- El aviso del viento y la segunda ayuda del nivel 1 hablan de recuperar la ropa. El catálogo toma el aviso actualizado de `FRASES`. La búsqueda con `grep` en el guion y los textos de Kusi quedó sin coincidencias con las referencias a cubrirse del viento.
- La presentación, el descanso y la pista de Lana, los avisos del viento y las frases posteriores a «¡Inti está más abrigado!» esperan con la opción del HUD. Las respuestas al niño, las consignas y las ayudas conservan la prioridad inmediata.
- El botón Soltar del kit muestra la carga. El probador y las transiciones impiden soltar.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 49 pruebas. La búsqueda del término restringido encontró solo las dos validaciones preexistentes.
- Quedan para revisión la compilación y la comprobación visual y auditiva en el navegador.

## Tarea 13t — Kusi habla menos y más corto

- Kusi nombra cada prenda al encontrarla y explica la función de la parte del cuerpo al acertar. El probador usa el tipo de voz `pregunta` para prendas y regalos. Los avisos de Lana y el viento usan `comentario`. La manzana y la flauta conservan el globo de Inti.
- Cada nivel empieza con la consigna del guion y termina con «¡Inti está más abrigado!». La fiesta empieza después de las estrellas para dar su turno al cierre y a un solo repaso de piernas y pies. La historia conserva las tres láminas con una frase corta por página.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 50 pruebas, incluida la de 60 caracteres y ausencia de duplicados entre el catálogo y el guion. La búsqueda del término restringido encontró las dos validaciones preexistentes.
- La compilación y la comprobación visual y auditiva en el navegador quedan a cargo del rol de revisión. Queda pendiente grabar las frases nuevas.

## Tarea 13u — Soltar a los pies y borde dorado

- Al pulsar «Soltar» o al cambiar de carga, las prendas, la manzana y la flauta caen a los pies con su sombra y el salto de la capa de vida. Si el dibujo no cabe por un obstáculo o un borde de la plaza, cae en el punto libre más cercano. Hay que alejarse más de 100 px antes de volver a recogerlo. Al cambiar de carga se conserva la espera de 1,5 s.
- Las cosas sueltas tienen un borde de 4 px hecho con la transparencia de su dibujo. Su brillo oscila entre el 60 % y el 100 % cada 1,4 s. Con `?vida=0` queda fijo al 80 %. El borde desaparece al tomar la carga y vuelve al soltarla.
- Se ejecutó una sola vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 53 pruebas. El guion conserva la historia como texto y la ficha incluye sus tres láminas.
- La compilación y la comprobación visual en el navegador quedan pendientes para el rol de revisión, según el encargo.

## Tarea 13v — Halo y destellos en las prendas

- Las cosas que se pueden recoger y las prendas que asoman de un escondite tienen un contorno dorado con un halo difuso de unos 14 px. El halo late cada 1,2 s y tres destellos se turnan a intervalos de 0,5 a 0,9 s. El efecto se oculta al recoger la pieza y vuelve al soltarla. Con `?vida=0` queda fijo y sin destellos alrededor de la pieza.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 53 pruebas. El guion conserva la historia como texto y la ficha incluye las tres láminas.
- Quedan pendientes la compilación y la comprobación visual del brillo en el navegador, a cargo del rol de revisión.

## Tarea 13w — Repaso antes del baile

- Después del cierre del nivel 3 se abre el acercamiento con el traje completo. Las diez zonas brillan igual mientras Kusi presenta las tres preguntas en orden aleatorio. Un acierto ilumina la parte tocada y hace saltar a Inti. Tras un fallo se puede reintentar. Con dos fallos se ilumina una zona válida y Kusi la nombra antes de continuar.
- Los avisos `accion` al docente salen del primer toque de cada pregunta del repaso. Los reintentos y las colocaciones del probador quedan como práctica. Se conservan `reto_completado` al cerrar cada nivel y `fin` después del baile.
- `window.__traje_inti.irAlRepaso()` abre el repaso con el traje completo. `window.__traje_inti.repaso` expone `{ pregunta, zonas }` cuando se puede responder. El guion conserva la historia como cadena de tres frases y la ficha incluye las tres láminas.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 56 pruebas. La búsqueda del término restringido encontró las dos validaciones preexistentes y una coincidencia parcial en un comentario.
- La compilación y la comprobación visual y auditiva en el navegador quedan a cargo del rol de revisión, según el encargo. Las frases nuevas están en el catálogo para su grabación.

## Tarea 14 — Tutorial de la primera prenda

- La mano del kit guía el joystick hacia la derecha, el brillo del escondite (y luego el sombrero en el suelo), la vuelta a Inti y el toque en la cabeza. El tutorial del nivel 1 se muestra una vez por partida y se puede omitir con `?tutorial=0`.
- El viento espera hasta que termine el tutorial y Lana sigue en patrulla. La explicación de la cabeza conserva su turno de voz antes de la despedida del tutorial. Las cinco frases están en el catálogo de Kusi.
- Se ejecutó una vez `cd juego/taller/trabajos/32982efd-9127-45a8-b857-dd6e1cd9a260/juego && node --test pruebas/*.test.js`. Pasaron las 56 pruebas. La búsqueda del término restringido solo encontró coincidencias preexistentes.
- La compilación y la comprobación visual y auditiva en el navegador quedan a cargo del rol de revisión, según el encargo.
