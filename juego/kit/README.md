# Kit de Kusi

El kit es todo lo que la IA puede usar para armar un juego. La IA usa el kit,
pero no lo cambia: si falta una pieza, la pide en lugar de inventarla.

## Carpetas

| Carpeta | Qué tiene |
| --- | --- |
| `reproductor/` | El código común, hecho con Phaser 4.2.1: el arranque (`main.js`), la carga y revisión del guion (`escenas/EscenaCarga.js`), los personajes animados, la voz y el habla de Kusi, el puente con el panel y la app (`mensajes/puenteGuion.js` y `KusiPuente`), los avisos de partida, los efectos de vida, los sonidos y la interfaz común. |
| `recursos/` | Lo que usa el juego: los dibujos ordenados por tipo (`dibujos/personajes/`, `objetos/`, `mundo/` e `interfaz/`), los sonidos (`sonidos/`) y el guion de ejemplo del laberinto. Vite los sirve desde la raíz del juego, por ejemplo `dibujos/objetos/fresa.png`. |
| [`originales/`](originales/README.md) | Lo que entregaron la herramienta de imágenes y los paquetes de sonidos, con sus pedidos. El juego no los usa: sirven para saber de dónde salió cada pieza y para rehacerla. |
| [`herramientas/`](herramientas/README.md) | Armar la lámina de la guía, preparar las hojas de animación y las plantas, sacar capturas y medir los fps. |
| [`catalogo.json`](catalogo.json) | La lista de piezas con su nombre y su archivo, para que la IA sepa qué existe sin abrir las imágenes. La prueba `pruebas/logica/catalogoKit.test.js` revisa que cada archivo exista. |
| [`estilo/`](estilo/README.md) | La guía de estilo: cómo se ven las piezas, la lista de comprobación de una pieza nueva, las piezas modelo con su lámina y el molde de un personaje. |

## Piezas

| Pieza | Qué tiene |
| --- | --- |
| Personajes | El cuy del niño y el zorro, cada uno en cuatro vistas con sus estados, y Kusi, el guía, que habla, saluda, parpadea, respira y celebra. |
| Objetos | Ocho alimentos: cinco frutas (fresa, plátano, mango, mandarina y piña) y tres verduras (zanahoria, papa y choclo). |
| Mundos | Patio andino visto desde arriba, con pasto y flores que se mueven, dos cubos de adobe, suelo, borde de pasto y portal. |
| Interfaz | Barra de objetivos, globos de diálogo, botones de voz, ayuda, sonido, pausa, salto y cambio de carril, joystick, la mano que enseña y los destellos. |
| Sonidos | Pasos, comer, error, captura, puerta, nivel y alerta del zorro (Kenney, CC0). |

## Cómo se conecta con los juegos

El reproductor arranca, carga el guion y abre el juego. Un guion sin `trabajo` es
de la biblioteca: el laberinto (`familia: laberinto`), que está en
[`../juegos/laberinto/`](../juegos/laberinto/README.md). Un guion con `trabajo`
es un juego del [taller](../taller/README.md): `reproductor/escenas/EscenaCarga.js`
trae su ficha de `taller/trabajos/<trabajo>/juego/juego.js` al abrirlo, con el
registro de `reproductor/datos/registroJuegos.js`. Los detalles están en
[`../taller/entrega.md`](../taller/entrega.md), sección 6.

Las piezas nuevas que dibuja el taller quedan «pendientes» en su trabajo hasta
que el docente las aprueba; solo entonces pueden pasar a la biblioteca de
piezas.

## Diálogos y celebración de Kusi

Usa `hud.decir(frase, { alTerminar })` si el juego necesita actuar cuando
termine una frase. Para decir varias, usa `hud.decirSeguidas(frases, opciones)`.
Cada frase espera el fin de la voz anterior. Cuando falta audio, espera el
tiempo de lectura de su globo, incluso con `fijo: true`. Una respuesta nueva
puede interrumpir el diálogo. En ambos métodos, `alTerminar` se ejecuta una
sola vez y recibe `{ interrumpida }`. Para la voz nativa de Android, el
reproductor estima cuándo termina la frase porque el puente solo confirma
su envío.

```js
hud.decir('Busca dos cartas iguales.', {
  alTerminar: ({ interrumpida }) => { if (!interrumpida) mostrarCartas() },
})

// Al encontrar la última pareja.
hud.celebrar()
hud.decirSeguidas(['¡Encontraste todas las parejas!', 'Sigamos con el próximo reto.'], {
  alTerminar: ({ interrumpida }) => { if (!interrumpida) avanzarReto() },
})
```

`hud.celebrar()` anima a Kusi unos 2,5 segundos y prolonga el gesto si Kusi
sigue hablando. La quinta fila de su lámina contiene las tres poses. Los
cuadros anteriores conservan sus números. El
[original](originales/personajes/kusi-celebra-original.png) se guarda con los
[pedidos del dibujo](originales/personajes/kusi-celebra-pedidos.txt).

## Puntos y monedas

El reproductor escucha los avisos de partida que ya emiten el laberinto y los
juegos del taller. La estrella del HUD muestra los puntos de esta partida.
Cada `reto_completado` suma su parte de 20, repartida redondeando el acumulado
de cada nivel y restando el anterior. Cada `accion` con `correcto: false`
descuenta un punto de ese nivel, hasta la mitad redondeada hacia arriba. Pedir
ayuda conserva el puntaje. Con `?vida=0` el número cambia sin vuelo, brillo ni
sonido de puntos.

Con `fin` se muestra la tarjeta y Kusi dice cuántas monedas se ganaron. Si el
anfitrión omite `paquete.progreso`, la tarjeta cuenta la partida como la primera
y muestra los puntos más cinco monedas. Para indicar una práctica, puede
mandar, por ejemplo, `progreso: { mejoresPuntosPorNivel: [4, 6, 7], practicasUsadas: 0 }`.
La lista empieza en el nivel 1 y guarda los mejores puntos **previos** de cada
nivel. Cero significa que esta es la primera práctica después de la primera
partida. La práctica da dos monedas más las mejoras hasta el máximo de 20
puntos acumulados. El premio se agota después de tres prácticas. Spring
confirma los puntos y el saldo con los avisos que recibe del anfitrión.

La vista previa del panel (`?paquete=mensaje` dentro de un iframe) y
`?prueba_docente` muestran el puntaje con el aviso de que no se guarda. En
Android, el aviso que hace cerrar el juego se entrega al tocar «Continuar» o
después de unos segundos con la tarjeta en pantalla.

## Pausar y salir

El botón **Pausa** queda arriba, a la izquierda de Ayuda. Lo añade `crearHud`.
Al tocarlo, se detienen las escenas, los controles y los sonidos, se calla la
voz y aparece una tarjeta con **Seguir** y **Salir**. **Seguir** cierra la
tarjeta y reanuda la partida. La orden `pausar` del anfitrión congela el juego
con el mismo mecanismo y deja a la app mostrar su propia pantalla. La orden
`reanudar` vuelve al juego.

En ambos casos el reproductor avisa `{ tipo: 'pausado', partida, orden, nivel }`
para que el anfitrión guarde el avance confirmado. Al reanudar avisa
`{ tipo: 'reanudado' }`. **Salir** deja el mensaje «¡Hasta pronto!» y envía
`{ tipo: 'salir' }` una sola vez por `window.parent.postMessage` y
`KusiPuente.emitir`. El anfitrión debe guardar el avance de la pausa, esperar la
confirmación y cerrar el juego. En un navegador con el juego abierto por su
cuenta, **Salir** recarga la página en la portada.

## Control de salto

Los juegos de plataformas pueden pedir el botón **Saltar** con
`crearControles(this, { saltar: true })`. Aparece abajo a la derecha y su zona
de toque tiene 62 px de radio. Si falla la carga del dibujo, se muestra el
círculo con la flecha y el salto sigue disponible.

## Control de carriles

Usa `crearControles(this, { carriles: true })` para poner **Subir** abajo a la
izquierda y **Bajar** abajo a la derecha, con 62 px de radio de toque. Este
modo usa solo esos dos botones, con una flecha dibujada de respaldo si falta
su imagen.

En `update`, lee `const { y } = this.controles.leer()` una vez por cuadro.
Cada toque devuelve un pulso de `-1` para subir o de `1` para bajar.
Si no hay pulsos pendientes, devuelve `0`. Las flechas arriba y abajo y las
teclas W y S funcionan igual. Mantener el botón o la tecla no repite.
El juego aplica el pulso al número de carril y respeta los límites del camino.

En el tutorial, usa `gesto: 'tocar'` y
`objetivo: () => this.controles.estado().subir` para señalar Subir.
Para Bajar, usa `estado().bajar`. Cada zona tiene `{ x, y, radio }`.

## Tutorial jugable

Usa `crearTutorial` antes del primer reto para enseñar el gesto que el niño va a
hacer. Cada paso apunta a un objetivo, Kusi dice la frase y la repite cada seis
segundos de juego, y el niño practica con los controles reales. Mientras practica,
el juego puede dejar en pausa los retos y mantener activos sus controles.

```js
import { crearTutorial } from '#kit/reproductor/interfaz/tutorial.js'

// Dentro de create, con el HUD, los controles y la campana en pantalla.
const centro = () => this.controles.estado().joystick
this.tutorial = crearTutorial(this, this.hud, {
  partida: this.datos.partida,
  pasos: [
    {
      frase: 'Mueve el joystick para caminar.',
      gesto: 'joystick',
      objetivo: centro,
      hacia: () => ({ x: centro().x + 60, y: centro().y }),
      hecho: () => this.yaCamino,
    },
    {
      frase: 'Toca la campana.',
      gesto: 'tocar',
      objetivo: () => ({ x: this.campana.x, y: this.campana.y }),
      hecho: () => this.yaTocoCampana,
    },
  ],
  alTerminar: () => this.empezarReto(),
})
```

El juego pone `yaCamino` y `yaTocoCampana` en `true` al registrar cada acción.
En `update`, después de procesar los controles, llama a
`this.tutorial.actualizar(delta / 1000)`. `objetivo` y `hacia` devuelven
coordenadas de pantalla, como las de la interfaz fija. Para `arrastrar`, usa
`hacia` para señalar dónde soltar el objeto. Para `joystick`, el tutorial usa
`this.controles` para mover el dibujo de la perilla y acepta `controles` en las
opciones si el juego lo guarda en otro lugar.

Pasa la misma `partida` entre escenas y una nueva al reiniciar el juego. El kit
recuerda en memoria que mostró el tutorial. Si ya se vio o la dirección lleva
`?tutorial=0`, `terminado` vale `true` y `alTerminar` se ejecuta de inmediato.
Con `?vida=0` la mano conserva el movimiento y se apagan el anillo, la estela y
el cambio de tamaño. La escena limpia el tutorial al cerrarse. También puedes
llamar a `destruir()` si necesitas retirarlo antes.

El [ejemplo de exploración](ejemplos/exploracion/EscenaExploracion.js) enseña a
caminar antes de que empiece a patrullar el adversario.

### Señalar lo que Kusi nombra

Cuando Kusi nombra algo que hay que buscar o tocar, además de que brille, una mano
lo señala (reglas del taller, 14.5):

```js
import { señalar } from '#kit/reproductor/interfaz/senalar.js'

this.hud.decir('Este es el muelle red.')
señalar(this, this.muelleRojo)                       // 4 segundos
const señal = señalar(this, boton, { segundos: null }) // hasta señal.quitar()
```

Es la misma mano del tutorial. Si la cosa se ve, el dedo queda debajo y apunta
hacia ella sin taparla; si está fuera de la pantalla, la mano espera en el borde
apuntando hacia allá. Úsala también la primera vez que aparece un botón nuevo.

## Voces que cantan

Usa `crearCanto` para que un personaje sostenga una vocal. Las voces `grave`,
`media` y `aguda` tienen resonancias propias. Puedes elegir una nota o dejar que
la voz use su tono base. Crea el canto en la escena y reprodúcelo cuando el audio
ya esté habilitado, por ejemplo después del toque que inicia la partida.

```js
import { crearCanto } from '#kit/reproductor/efectos/canto.js'

const canto = crearCanto(this)
canto.cantar('a', { voz: 'grave', nota: 'sol3', duracion: 0.9 })
```

En `cantar`, la duración se mide en segundos. En `coro(lista, { tempo })`,
cada entrada usa la duración en pulsos (uno por defecto) y el tempo se mide
en pulsos por minuto (120 por defecto). El canto respeta el botón Sonido y se
apaga al cerrar la escena. Usa `callar()` para interrumpirlo antes.

## Escuchar al niño

Agrega `usaMicrofono: true` a la ficha `juego.js`. El reproductor pide permiso
en el primer toque de la portada, antes del cuento o del nivel. Si la familia
lo rechaza, el equipo carece de micrófono o la dirección lleva `?microfono=0`,
la actividad sigue y la escucha devuelve `oyo: false`.

- El equipo analiza cada cuadro mientras suena. El audio del niño no se graba,
  no se guarda y no se envía a ningún servicio. La escucha usa energía, tono y
  resonancias de voz. Al terminar o al salir de la escena, libera el micrófono.
- El juego nunca castiga por lo que oye. En un aula con ruido, puede confundir
  una vocal. La escucha acompaña el reto y el niño puede continuar en silencio.
- El permiso se solicita una vez al principio. Si la familia dice que no,
  el reproductor recuerda esa decisión durante la sesión.

Llama a `escucharVocal({ segundos: 2.5 })` cuando Kusi termine de hablar, por
ejemplo desde `alTerminar` de `decir`. Si la frase sigue sonando o queda otra en
cola, la escucha espera. Usa `alSinVoz` para que el mismo paso funcione cuando
falla la voz de Kusi, y llama a la escucha una sola vez por consigna.

```js
import { decir } from '#kit/reproductor/logica/voz.js'
import { escucharVocal } from '#kit/reproductor/interfaz/microfono.js'

let yaEscucho = false
async function escuchar() {
  if (yaEscucho) return
  yaEscucho = true
  const { oyo, vocal, seguro } = await escucharVocal()
  if (!oyo) return
  decir(seguro ? '¡Te oí! Eso es ' + vocal.repeat(3) + '.' : '¡Muy bien, te escuché!')
}

decir('Dilo conmigo: ¡aaa!', {
  alTerminar: ({ interrumpida }) => { if (!interrumpida) void escuchar() },
  alSinVoz: escuchar,
})
```

Pasa `alNivel` para mover las ondas con cada lectura. Recibe un número de `0` a
`1` y vuelve a recibir `0` al terminar.

```js
const alNivel = nivel => ondas.setScale(1 + 0.35 * nivel)
await escucharVocal({ segundos: 2.5, alNivel })
```

Si el juego se abre dentro de una página de otro origen, esa página tiene
que delegar el permiso de micrófono al marco para que pueda escuchar.
