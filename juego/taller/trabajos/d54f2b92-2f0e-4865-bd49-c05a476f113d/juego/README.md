# Isla de los Globos Numéricos

Escucha el número y el color en inglés. Camina con el joystick o las flechas y usa Saltar o la barra espaciadora para tocar el globo que pidió Kusi. El globo vuela al marcador y suena una melodía. Completa los pedidos y corre hasta el lado izquierdo del loro para colgar los globos en el arco. Si tocas otro globo, Kusi te da una pista. Puedes repetir el pedido con Escuchar o pedir dos ayudas.

1. **La playa del arco.** Practica el salto y busca tres globos entre dunas.
2. **Las pozas de marea.** Salta sobre las pozas y busca cuatro globos. Las líneas blancas anuncian la brisa.
3. **El muelle.** Usa rocas y barriles para alcanzar los globos altos. Reúne los seis colores del arcoíris y juega tres pedidos de repaso. El primer toque responde cada pedido del repaso.

Salta y cae encima del cangrejo para aplastarlo. Si lo tocas de lado, vuelves a un punto seguro. Si caes en una poza, vuelves a la orilla de la que venías. En ambos casos conservas los globos y los puntos.

El juego usa al protagonista y a Kusi del reproductor. Las piezas de la isla son el fondo, dos láminas del cuento, los globos, la palmera, la roca, el cangrejo, el loro, el barco, el ancla, el barril, el baúl y la ola.

El [guion de ejemplo](guion-ejemplo.json) define el terreno, los globos, los pedidos, las ayudas y el repaso. La lógica de saltos y pedidos se prueba con `node --test juego/pruebas/*.test.js` desde la carpeta del trabajo.

## Cambios de la corrección 1

- Corregí el suavizado de la cámara y las animaciones. El protagonista termina de aterrizar antes de mostrar su alegría.
- Escuchar repite el número y el color del pedido en curso, incluso durante una pista. El cierre recuerda los números y colores que el niño oyó en inglés.
- Dibujé arena detrás del borde redondo de las pozas. En el muelle, los globos jugables tienen al menos 130 px de separación horizontal y los sobrantes suben y se desvanecen antes de festejar.

## Cambios de la corrección 2

- El loro salta y baila a un costado del arco para dejar visibles los globos en las dos celebraciones del muelle.
- Los globos del repaso se reparten a ambos lados del arco y conservan al menos 130 px de separación horizontal entre centros.

## Cambios de la tarea 5

- Amplié la playa a 5100 px, las pozas a 6400 px y el muelle a 7700 px. La cámara y el paisaje siguen el ancho del nivel. Hay subidas de arena y roca, y los niveles 2 y 3 tienen pozas que se cruzan de un salto.
- Repartí 9, 12 y 15 globos respectivamente, con globos solos y grupos de dos o tres a distintas alturas. Las copas quedan retiradas y cada globo lleva un cordel corto.
- El validador exige 160 px entre globos, espacio para correr entre grupos y saltos libres en los tramos de los cangrejos. El repaso tiene sus propias posiciones, alejadas de los globos del arco.

## Cambios de la tarea 6

- Los globos vuelan al marcador. Al terminar los pedidos, Kusi indica que sigas hasta el loro en la última pantalla. La celebración empieza cuando llegas por su izquierda con los pies en suelo firme. Los globos vuelan al arco desde el marcador.
- El loro tiene animaciones de espera y de celebración. Con `?vida=0` muestra el cuadro central de espera. El repaso del muelle reúne sus diez globos en la última pantalla y termina con otra celebración junto al loro.
- Los barriles, las rocas, el ancla, el baúl y el barco conservan su proporción. El barco se mece junto al horizonte. Las rocas pisables tienen un borde plano y sombra. Las rocas de adorno quedan detrás del camino, entre conchas y estrellas.

## Cambios de la tarea 7

- Al pisar al cangrejo desde arriba, este se aplasta y desaparece por el resto del nivel. El protagonista da un rebote corto. Kusi avisa al empezar la primera persecución de cada nivel.
- Un choque lateral hace que el protagonista salte del susto y caiga fuera de la pantalla. Reaparece en terreno firme, a 250 px o más del tramo del cangrejo. Al caer en una poza, se hunde entre gotas y una burbuja y reaparece en la orilla anterior.
- Tras reaparecer, el protagonista parpadea durante un segundo de protección. Con `?vida=0` la reaparición es inmediata y conserva ese segundo de protección.

## Cambios de la tarea 8

- Al comienzo de cada nivel, Kusi presenta los números y luego los colores nuevos. Cada palabra tiene su globo de práctica y una felicitación antes de pasar a la siguiente. Si pasan ocho segundos de práctica, Kusi repite la presentación. Después da la consigna y aparecen los globos de los pedidos y los cangrejos.
- Cada pedido dice qué globo buscar. La primera ayuda repite el pedido y lo traduce. La segunda ilumina el globo que coincide con el número y el color.
- Mientras Kusi responde a un toque, el protagonista puede seguir moviéndose. Los globos vuelven a aceptar toques al terminar la respuesta. Kusi celebra junto al loro y al despedirse.

## Cambios de la tarea 10

- Moví seis globos de los niveles 2 y 3 para dejar libres los saltos sobre las pozas y conservar los grupos y las opciones de cada pedido.
- El validador revisa los cruces de pozas y huecos en los pedidos y el repaso. Reserva dos radios de toque en cada orilla, considera el movimiento por la brisa y señala el globo y el cruce que debe quedar libre.

## Cambios de la tarea 11

- El repaso del muelle tiene seis globos a distintas alturas, algunos solos y otros en parejas. Cada uno de los tres pedidos tiene al menos dos distractores que comparten su número o color.
- El validador exige la misma separación mínima de 160 px en la ronda y el repaso y comprueba que los globos queden fuera de las franjas de interfaz y de los saltos sobre pozas y cangrejos.
- Los globos del repaso aceptan toques después de que Kusi termina de decir el primer pedido. Para contar un toque hay que iniciar un salto nuevo, con efectos o con `?vida=0`.
