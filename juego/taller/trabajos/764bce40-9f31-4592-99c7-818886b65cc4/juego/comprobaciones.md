# Comprobaciones de la tarea 1

Se entregaron los datos, las frases, la lógica, el guion de ejemplo, el
validador, la ficha y las pruebas. La ficha incluye las 23 piezas del plan.
El cuento conserva el texto aprobado y el kit lo distribuye en tres páginas.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`.
  Se ejecutó una vez. Pasaron 19 pruebas y una falló porque la prueba medía
  juntas las dos frases del cierre exacto del guion.
- `node --test-name-pattern='las frases grabables' pruebas/contenido.test.js`.
  Pasó la prueba corregida. Ahora mide por separado las dos frases del cierre.
- La búsqueda del nombre excluido del protagonista en esta carpeta no encontró
  coincidencias.

En el nivel 2, los seis pedidos se reparten en tres sonidos, dos cosas que
varían según la semilla y el canto de la ballena. En el repaso, la escena puede
pedir la siguiente tanda después de mostrar la respuesta. Si todas las letras
caen antes del primer corte, recibe la misma tanda.

La escena quedó con el constructor. La integración visual, el audio y la
partida de principio a fin se comprueban con la escena en las próximas tareas.
La compilación y la revisión en navegador quedan a cargo del supervisor.

# Comprobaciones de la tarea 2

Se implementaron el escenario, el coro, el director, el témpano y el vuelo
del protagonista. El nivel 1 presenta A, E e I y sigue con seis notas.
Los cortes acertados quiebran las letras, las otras rebotan y las que
caen al mar se reponen. La escena envía los avisos de partida, ofrece las
dos ayudas y reinicia en el nivel 2 dos segundos después de completar
el primero. El nivel 2 usa por ahora pedidos por sonido con las cinco
vocales. La historia quedó en tres frases, una por lámina.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 23 pruebas.
- La búsqueda del nombre excluido del protagonista no encontró coincidencias.

Quedan a cargo del supervisor la compilación y la revisión en navegador,
incluidos el audio, la consola, el recorrido del nivel 1 y su paso al 2.
El público, Lobito, la ventisca y el concierto se integrarán en sus tareas.

# Corrección de la tarea 2

- En Descubrir, la vocal sube 30 px desde el pico y flota mientras Kusi
  habla. Se puede cortar desde que nace. Si el corte es rápido, su respuesta
  espera a que termine la explicación.
- En Practicar, la tanda se prepara cuando se despeja el aire y han pasado
  300 ms desde que Kusi terminó. El director muestra la vocal y los pingüinos
  sueltan las letras después del pedido, a intervalos de 370 a 450 ms y con
  arcos que se cruzan.
- A la derecha de x = 600, el vuelo queda en y ≤ 470 y el rebote empuja
  hacia la izquierda.

`cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`
se ejecutó una vez. Pasaron las 27 pruebas. La prueba de ritmo simula cortes
rápidos durante las tres explicaciones y al salir las letras de los seis
pedidos. Verifica el orden de las frases y la espera hasta el fin de la voz.
La comprobación del audio y del globo en el navegador, junto con la
compilación, queda a cargo del supervisor.

# Comprobaciones de la tarea 3b

La escena conecta el barco, la estación, la ballena, las focas y los pollitos.
Con `?vida=0` quedan quietos. El resumen de revisión
`window.__vocales_hielo.mundo` incluye el estado de la ballena, los pollitos
y las focas.
El corte usa un radio de 85 px. Al soltar, el personaje sigue hasta el
último punto del gesto, también en un toque breve.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 27 pruebas.
- La búsqueda del nombre excluido del protagonista no encontró coincidencias.

# Comprobaciones de la tarea 3c

La escena incorpora cuatro líneas de espuma animadas, reflejos del sol y
hielo a la deriva en la franja de mar inferior. Sobre el escenario y el arco
aparece un destello suave en un punto al azar cada 2 a 4 segundos. Los copos
del primer plano son suaves y más lentos que la nieve existente. `?vida=0`
apaga todos los efectos nuevos.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 27 pruebas.
- La compilación y la revisión visual quedan a cargo del siguiente rol.

# Comprobaciones de la tarea 4a

Lobito nada en los niveles 2 y 3. Avisa antes del salto y se zambulle si el
protagonista vuela cerca. Si muerde la vocal pedida, reaparece, estornuda y la
relanza desde el hocico. Las notas se conservan en cada mordida.
`window.__vocales_hielo.lobito`
muestra la fase y la posición horizontal. `lobitoSalta()` prepara el aviso
para la próxima letra que pueda alcanzar.

La estación se apoya en un témpano del horizonte a la izquierda. El barco y
la ballena se redujeron y se desplazaron a la izquierda. El protagonista vuela
por delante de las letras.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 28 pruebas.
- La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación y la revisión visual y sonora en el navegador quedan a cargo del siguiente rol.

# Comprobaciones de la tarea 4b

La ventisca del nivel 3 avisa durante 1,5 s y sopla durante 3 s. La nieve y
las rayas de viento anuncian la dirección, el mar se encrespa y el coro
entrecierra los ojos y se inclina. La bandera ondea. Durante la ráfaga las
focas se agachan, el pollito interrumpe su cruce, las letras se desplazan
de lado y el vuelo del protagonista se desvía un poco. Lobito sigue activo.
`window.__vocales_hielo.ventisca` muestra la fase y la dirección, y
`ventiscaYa()` inicia el aviso desde la calma.

Las letras caen entre x 400 y 720. Las alturas y las salidas escalonadas
mantienen 110 px entre letras de una misma tanda en la simulación, incluso
con viento. Si Lobito recupera una letra, termina de relanzarla antes de
reanudar las salidas pendientes.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 30 pruebas.
- La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación y la revisión visual y sonora en el navegador quedan a cargo del siguiente rol.

# Comprobaciones de la tarea 5a

Tras descubrir la O y la U, el nivel 2 presenta tres pedidos por sonido,
dos por cosas del mundo y el canto de la ballena. En los pedidos por cosa,
el globo del director muestra la pieza en un cuadro de hielo. La ballena
sale del mar y canta cuando Kusi pide la U con su frase. Al descubrir una
vocal, la letra sube sobre el pingüino y el pico conserva la postura hasta
que termina la explicación.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 30 pruebas.
- La búsqueda del nombre excluido del protagonista en los archivos de código modificados dio cero coincidencias.
- La compilación y la revisión en el navegador quedan a cargo del siguiente rol.

# Comprobaciones de la tarea 5b

El nivel 3 presenta primero A, E y O juntas y luego I y U juntas. El coro
usa la postura correspondiente del pico y cualquier corte del grupo
permite avanzar. En la práctica se alternan los pedidos de fuerte y débil
con la boca dibujada en el globo. Los dos pedidos finales dejan vacío el
globo del director. Si el niño corta otra vocal, la pista nombra esa vocal
y su postura.

Cada nivel permite dos ayudas y emite un aviso por cada una. En la primera,
Kusi repite el pedido con la postura de la boca y el director vuelve a
cantar. En la segunda, el halo y los destellos duran cuatro segundos desde
que hay una vocal correcta en el aire. Si hace falta esperar otra salida,
la cuenta empieza cuando aparece. El botón dice «Ahora tú solo, sin ayudas.»
en la fase de repaso y no emite un aviso de ayuda. La entrada a esa fase
corresponde a la siguiente tarea.

- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 33 pruebas.
- La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación y la revisión en el navegador quedan a cargo del siguiente rol.

# Comprobaciones de la tarea 5c

- El globo del director muestra una boca abierta con lengua y una boca casi cerrada con una abertura pequeña. Las dos tienen labios rosados y contorno rojizo.
- El repaso lanza las tres opciones juntas después de cada pedido de Kusi. El primer corte rompe el hielo y emite un aviso de la tanda. Si el corte fue de otra letra, Kusi dice cuál era. Si las tres letras caen al mar, vuelven a salir. El repaso transcurre sin globo del director, brillo, Lobito ni ventisca.
- El concierto toca A, E, I, O y U con el pico correspondiente durante 0,6 s por nota. Las auroras ondulan, la ballena salta y salpica, las focas saltan al compás, los pollitos desfilan y el director repite su celebración. El personaje da una vuelta y aterriza feliz. Después de la despedida de Kusi salen el aviso de nivel completado y el de fin.
- El atajo `ganarNivel()` completa las notas del nivel actual y sigue su transición habitual. La ficha de revisión muestra las fases de repaso y concierto.
- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 35 pruebas. La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación, la revisión visual y una partida completa con el dedo quedan a cargo del siguiente rol por indicación del supervisor.

# Comprobaciones de la corrección final

- El guion conserva palabra por palabra la historia aprobada. La prueba comprueba el texto completo y las tres páginas que devuelve `partirHistoria`.
- Las auroras usan cintas verdes y violetas más anchas y largas, bordes luminosos y un brillo que cambia despacio. Aparecen gradualmente durante 1,5 s.
- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez. Pasaron las 35 pruebas. La búsqueda del nombre excluido del protagonista en los archivos modificados dio cero coincidencias.
- La compilación y la revisión visual en el navegador quedan a cargo del siguiente rol.

# Corrección del inicio del corte

El corte se activa cuando el personaje llega a menos de 90 px del primer toque.
Las pruebas cubren una letra en el trayecto desde el témpano, un corte durante
el arrastre y un toque breve sobre una letra.

`cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`
se ejecutó una vez. Pasaron las 37 pruebas.

# Comprobaciones de la tarea 6a

- Al soltar el dedo o el ratón, el personaje lanza una bola de nieve desde su témpano. La bola sigue la letra más cercana al toque dentro de 95 px. Un toque fuera de ese radio deja la bola seguir recto hasta salir o golpear una letra. La ventisca desvía ambas trayectorias.
- La bola rompe la vocal pedida. Con el hielo duro rebota, salpica al caer y se oye la pista habitual. El repaso registra y rompe la primera letra que recibe el golpe. Lobito reacciona cuando la bola pasa cerca durante el aviso o el salto.
- La ficha incluye las ocho piezas solicitadas. Mientras llega el dibujo de la bola, se muestra un círculo blanco con borde celeste. La historia sigue en el guion como texto y conserva sus tres láminas. El guion ya describía la acción como romper el hielo.
- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una vez y pasaron las 42 pruebas. La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación y la revisión en navegador corresponden al siguiente rol, por indicación del supervisor.

# Comprobaciones de la tarea 6b

- El protagonista puede lanzar entre pedidos y mientras Kusi habla, con una pausa de 0,45 s. Un golpe fuera del pedido rebota con un destello pequeño y queda fuera del registro de respuestas. En el repaso se registra el primer golpe y solo se rompe la vocal correcta.
- El acierto cierra la tanda. Las letras sobrantes caen y se hunden en 0,6 s con una salpicadura pequeña.
- El hielo tiembla y muestra grietas blancas durante 0,12 s. Con el crac y la nota del coro salen de seis a ocho trozos dibujados, polvo de nieve y cinco destellos. La vocal libre sube con un halo y se transforma en la nota que vuela al marcador. Con `?vida=0` se conserva la animación de la vocal y la nota.
- El guion conserva el texto del cuento y la ficha sus tres láminas.
- `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js` se ejecutó una sola vez. Pasaron las 42 pruebas. La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación y la revisión en el navegador corresponden al siguiente rol, por indicación del supervisor.

# Comprobaciones de la tarea 6c

- Los tres pingüinos alternan los cuadros de baile a ritmos distintos y dan
  saltitos cada 4 a 7 segundos. Usan la tira de canto para cantar y levantan
  las aletas juntos con cada acierto, incluido el pingüino pequeño volteado.
- Las dos focas usan el dibujo nuevo. Respiran, aplauden al acertar y durante
  el concierto, se turnan para saludar cada 6 a 10 segundos y se agachan con
  la ventisca. La ficha ya solo carga las tiras vigentes de la foca y el director.
- El pollito se agacha en el borde de los escalones, se zambulle en arco y
  salpica. Asoma la cabeza entre ondas y vuelve al hielo de un salto con gotas,
  entre 3 y 5 segundos después de entrar al mar. Desde el borde vuelve a
  deslizarse. El pollito principal sigue su recorrido al empezar el desfile.
- Desde `juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego`
  se ejecutó una sola vez `node --test pruebas/*.test.js`. Pasaron 42 pruebas.
  La nueva prueba detectó una diferencia menor a una billonésima de píxel en
  la comparación de posiciones. Se ajustó su tolerancia y la prueba pasó con
  `node pruebas/pollito.test.js`.
- La búsqueda del nombre excluido del protagonista dio cero coincidencias.
  La comprobación visual y la compilación corresponden al siguiente rol.

# Corrección del golpe de la bola de nieve

La bola dirigida a una letra solo puede golpear esa letra. Cuando el toque
cae en el vacío, la bola golpea la primera letra que encuentra.

`cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`
se ejecutó una sola vez. Pasaron las 44 pruebas, incluidas las de ambos tiros.

# Comprobaciones de la tarea 7a

- Kusi presenta cada vocal con tres frases. La boca se muestra junto a la letra de hielo y pulsa con la voz. Después de «Dilo conmigo» hay dos segundos de silencio con la señal de Escuchar. Se usan las cinco piezas nuevas y, si falta una, se dibuja la boca de respaldo.
- El nivel 3 empieza con las siete frases del secreto y los cinco sonidos. Solo después salen las letras. A, E y O quedan a la izquierda de I y U en la guía de hielo de la esquina inferior derecha.
- Se actualizaron las consignas, ayudas, pedidos, pistas, aciertos, comentarios, repaso y dos frases finales. El cuento conserva la historia en tres frases de texto y la ficha conserva las tres láminas.
- Se ejecutó una vez `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`. Pasaron las 47 pruebas. La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La revisión visual en navegador y la compilación corresponden al siguiente rol.

# Comprobaciones de la tarea 7b

- El tutorial del kit muestra un bloque con un copo de nieve al inicio del nivel 1, una vez por partida. Respeta `?tutorial=0`.
- La bola rompe el bloque sin sumar notas ni enviar `accion`. El primer lanzamiento envía `inicio`. Tras la frase de cierre de Kusi, empieza el descubrimiento de la A.
- Las tres frases se incluyen en `frasesDeKusi()`. La revisión de la escena informa la fase `tutorial` mientras dura la práctica.
- Se ejecutó una vez `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`. Pasaron las 47 pruebas.
- La revisión en navegador y la compilación corresponden al siguiente rol.

# Comprobaciones de la corrección 7c

- Las bocas quedan centradas en el hielo y las letras van debajo, en Fredoka de 44 px con contorno blanco de 6 px.
- El secreto muestra una sola fila en el cielo, con A, E y O a la izquierda e I y U a la derecha. La guía de la esquina sube y sus letras quedan en unos 28 px.
- El tutorial indica dónde tocar. La primera ayuda de cada cosa dice el sonido inicial, y la de la ballena pregunta qué letra suena como «uuu». Las pruebas comprueban que las frases se incluyen en `frasesDeKusi()` y tienen como máximo 60 caracteres.
- Se ejecutó una vez `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`. Pasaron las 48 pruebas.
- La revisión visual y la compilación corresponden al siguiente rol.

# Comprobaciones de la tarea 8a

- El toque elige primero el bloque visible según su tamaño, giro y orden de dibujo. Si ningún bloque cubre el toque con su margen, se conserva la búsqueda por cercanía.
- La bola que sale al vacío llega al toque y cae al mar con escarcha, sin golpear letras ni registrar una respuesta. Las salidas del repaso se escalonan cada 500 ms. La prueba de separación cubre los tres niveles y el repaso, con los dos sentidos del viento en el nivel 3.
- Se ejecutó una vez `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`. Pasaron 50 de 51 pruebas. La prueba de viento exigía igualdad exacta en la altura mientras la bola corregía su rumbo hacia el toque. La diferencia observada fue de 0,002 px y se ajustó la tolerancia a 0,01 px. Una comprobación aislada con Node confirmó el ajuste, el desvío lateral y la llegada al toque con viento.
- La revisión visual y la compilación corresponden al siguiente rol.

# Comprobaciones de la tarea 8b

- Cada letra sale del pico del pingüino que canta su vocal. Los dos adultos usan voces medias en notas distintas y el pollito usa la voz aguda.
- En los pedidos por sonido, el director canta con voz grave durante un segundo antes de la frase de Kusi. Escuchar vuelve a reproducir esa secuencia.
- Al romper la vocal correcta, la nota regresa al pingüino que la lanzó. El pingüino la canta y celebra. Las notas que cuentan siguen hasta el marcador.
- El concierto usa el canto del kit para la melodía de cinco vocales y cierra con un acorde del coro y el director. El reloj de voz separa el canto de la narración. El botón Sonido corta el canto en curso y el pitido anterior se retiró.
- Se ejecutó una vez `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`. Pasaron las 52 pruebas. La búsqueda del nombre excluido del protagonista y del pitido anterior dio cero coincidencias.
- La compilación y la comprobación del audio y la animación en navegador corresponden al siguiente rol.

# Comprobaciones de la tarea 8c

- La ficha habilita el permiso de micrófono en el primer toque. Descubrir y El secreto esperan a que Kusi termine y llaman una vez por invitación a la escucha local del kit. El icono dibujado de micrófono sustituye a la oreja cuando hay permiso. Con permiso denegado, sin micrófono o con `?microfono=0`, la lección conserva la pausa de dos segundos sin icono.
- Kusi confirma la vocal o el grupo si el resultado es seguro, agradece cuando oye otra voz y sigue en silencio si no detecta voz. Las frases se incluyen en `frasesDeKusi()`. La escucha no genera avisos de partida.
- El secreto solicita cuatro segundos, pero `kit/reproductor/interfaz/microfono.js` limita la captura a 2,5 segundos. Su API tampoco entrega el nivel de voz durante la captura, por lo que las ondas del icono son estáticas. La duración efectiva y la animación reactiva requieren esos dos cambios en el kit.
- Se ejecutó una vez `cd juego/taller/trabajos/764bce40-9f31-4592-99c7-818886b65cc4/juego && node --test pruebas/*.test.js`. Pasaron las 55 pruebas. La búsqueda del nombre excluido del protagonista dio cero coincidencias.
- La compilación y las comprobaciones de micrófono en navegador corresponden al siguiente rol.
