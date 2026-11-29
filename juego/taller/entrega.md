# Qué entrega cada juego nuevo

## 1. La carpeta de trabajo

El trabajador crea una carpeta por trabajo en `juego/taller/trabajos/<trabajo>/`.
Es una carpeta de esta Mac y **no se sube a GitHub**: los juegos que crea el
taller los guarda Kusi, cada uno con su propuesta, su procedencia y su
revisión.

```text
<trabajo>/
  trabajo.json        lo que llegó del buzón: la propuesta aprobada, sin datos de niños
  plan.md             el plan del supervisor
  juego/              el juego (sección 2)
  piezas/             las piezas nuevas, pendientes (sección 7)
  revision/           los informes y las capturas del revisor
  evidencia.json      tiempo, intentos y costo estimado (sección 8)
```

## 2. El juego

Sigue la misma forma que [el laberinto](../juegos/laberinto/README.md):

```text
juego/
  juego.js                  la ficha del juego (sección 3)
  README.md                  qué es, cómo se juega, sus reglas y qué piezas usa
  escenas/Escena<Nombre>.js la escena de Phaser
  logica/                   las reglas del juego, sin Phaser
  datos/validar<Nombre>.js  revisa que un guion se pueda jugar
  guion-ejemplo.json        un guion completo de ejemplo (sección 4)
  pruebas/                  pruebas de la lógica y del validador (node --test)
```

Si las necesita, agrega `interfaz/`, `efectos/` o `dibujos/`, como el
laberinto.

| Archivo | Qué exige el revisor |
| --- | --- |
| `juego.js` | Está completo y su familia no se repite en la biblioteca. |
| `README.md` | Explica el juego en español sencillo, sus reglas, sus niveles y sus piezas. |
| `escenas/` | Usa el protagonista del reproductor, Kusi con su voz, Escuchar, Ayuda, el botón de sonido y los avisos. |
| `logica/` | Son funciones sin Phaser, que se pueden probar solas, como `reglasLaberinto.js`. |
| `datos/validar<Nombre>.js` | Devuelve `{ valido, errores }`: acepta el guion de ejemplo y rechaza un guion roto diciendo por qué. |
| `guion-ejemplo.json` | Pasa su validador y se puede terminar. |
| `pruebas/` | Pasan con `node --test`. |

## 3. La ficha `juego.js`

La ficha le dice al reproductor cómo abrir el juego (el registro está en la
sección 6).

```js
// Ficha del juego: lo que el reproductor necesita para abrirlo.
import { EscenaMemoria } from './escenas/EscenaMemoria.js'
import { validarMemoria } from './datos/validarMemoria.js'

export default {
  // La misma familia que trae el guion. Minúsculas, sin tildes y con guion bajo,
  // de 3 a 41 caracteres. «laberinto» ya es de la biblioteca.
  familia: 'memoria',
  nombre: 'La memoria de Kusi',
  // La clase de Phaser del juego.
  escena: EscenaMemoria,
  // Recibe el guion y devuelve { valido, errores }.
  validar: validarMemoria,
  // Los dibujos que el juego carga además de lo común (protagonista, zorro, Kusi,
  // patio, interfaz y sonidos). Son alimentos del catálogo o piezas de este trabajo.
  piezas: ['fresa', 'olla-de-barro'],
  // La música de fondo, que pone el reproductor sola: «tranquila», «alegre», «agua» o
  // «aventura». Si falta, suena «tranquila». La fiesta al celebrar también viene sola.
  musica: 'tranquila',
}
```

- **La música la pone el reproductor:** al abrir el juego suena la música de
  fondo del ánimo de `musica` (ver `kit/reproductor/logica/musica.js`), baja
  cuando Kusi habla, se calla con el botón Sonido y `hud.celebrar()` hace sonar
  la fiesta un momento. El juego no crea su propia música de fondo ni otra
  melodía que suene todo el rato (nunca dos músicas a la vez); sí puede tener
  efectos cortos.

- **La clave de la escena la pone el reproductor:** `taller:<trabajo>`, aunque
  la escena ponga otra en su constructor. Así dos juegos con la misma familia no
  se pisan. Para pasar de nivel, la escena usa `this.scene.restart(datos)`; nunca
  `this.scene.start` con su familia.
- **La escena recibe** `{ paquete, partida, trabajo, indiceNivel }`: el guion,
  la partida para los avisos, el id del trabajo y el nivel en que empieza (0 o
  el de `?nivel=N`).
- **Las piezas:** cada id es un alimento del catálogo (`dibujos/objetos/<id>.png`)
  o una pieza de este trabajo (`piezas/<id>.png`). En Phaser, la clave de la
  textura es el id. Si una pieza no llega, el reproductor pone una figura simple
  con esa clave y lo avisa en la consola: el juego no se cae.
- **El kit se importa con `#kit/`**, que apunta a `juego/kit/` (el campo
  `imports` de `juego/package.json`). Funciona igual en Vite y en `node --test`:
  `import { ANCHO } from '#kit/reproductor/medidas.js'`.

## 4. El guion

Es un guion `kusi-paquete/0` con la familia del juego. Tiene los mismos campos
comunes que el guion del laberinto, y cada juego agrega los suyos dentro de
cada reto.

| Campo | Qué es |
| --- | --- |
| `formato` | siempre `kusi-paquete/0` |
| `familia` | la familia del juego |
| `trabajo` | el id del trabajo. El guion de ejemplo puede no traerlo; el trabajador lo agrega al entregar y Spring comprueba que sea el suyo. |
| `titulo`, `curso`, `meta` e `historia` | lo que el docente ve del juego. La `historia` es obligatoria y es **un texto** (nunca una lista) de 1 a 3 frases cortas, de unos 110 caracteres cada una; las láminas `fondo-cuento-<n>` van en `piezas` de la ficha: el reproductor la cuenta al empezar como un cuento de páginas ([reglas.md](reglas.md), 13.1). |
| `orientacion` | siempre `horizontal` |
| `consigna` | la consigna general |
| `retos` | de 1 a 5 niveles. Cada uno tiene `id`, `consigna`, exactamente 2 `ayudas` y los campos propios del juego. |
| `cierre` | `{ mensaje }`: lo que dice Kusi al terminar |

La consigna y cada ayuda tienen 90 caracteres como máximo. Los objetos se
nombran con su id del catálogo (`platano`, `pina`).

### La voz de Kusi

Cuando el juego tiene frases adicionales, `juego/frases.js` exporta `frasesDeKusi()`.
Devuelve una lista con todas esas frases, incluidas las variantes que el juego construye
al contar objetos, dar pistas o responder a lo que hace el niño. El grabador añade por
su cuenta las páginas del cuento, las consignas, las ayudas y el cierre del guion.

```bash
node taller/grabar_voz.mjs --carpeta taller/trabajos/<id> [--voz "<nombre>"]
```

El comando se ejecuta desde `juego/` en la Mac. Guarda el índice y los audios en `voz/`
del trabajo. Los archivos de la misma voz se reutilizan al repetir el comando.

Si aún falta `voz/voz.json`, el servidor del taller responde con un índice vacío
(`{"voz":null,"frases":{}}`) y el juego usa la voz de respaldo. En cuanto se graba
la voz, la misma ruta sirve el índice publicado por el grabador.

## 5. Los avisos de la partida

El juego avisa lo que pasa con `avisarPartida(partida, tipo, datos)`, de
`#kit/reproductor/logica/partida.js`, usando la `partida` que le da el reproductor.
El panel, la app y Spring
**solo aceptan estos avisos**:

| Aviso | Cuándo | Campos |
| --- | --- | --- |
| `listo` | el primer nivel está en pantalla | `familia`, `nivel` |
| `inicio` | el niño hace su primera acción | `nivel` |
| `accion` | cada acción que cuenta (acertar o equivocarse) | `nivel`, `objeto` y `correcto`, o lo propio del juego |
| `ayuda` | el niño pide una ayuda | `nivel` y `ayuda` (1 o 2) |
| `reto_completado` | termina un nivel | `nivel` |
| `fin` | termina el último nivel (la app cierra el juego) | `niveles` |
| `fallo` | el guion no se pudo abrir (lo avisa el reproductor) | `motivo` |

`nivel` va de 1 a 5 y cada aviso ocupa como máximo 8192 caracteres. Los avisos
no llevan datos personales.

Si el juego no manda `listo` al terminar su `create()`, lo manda el reproductor.
El juego tampoco necesita atender el puente: el reproductor se encarga de un
guion nuevo (vuelve a la carga) y del reinicio (otra partida desde el nivel 1).

## 6. Cómo se registra un juego

El registro está en `kit/reproductor/datos/registroJuegos.js` (sin Phaser, con
sus pruebas en `pruebas/logica/registroJuegos.test.js`) y lo usa
`kit/reproductor/escenas/EscenaCarga.js`:

1. **Un guion sin `trabajo` es de la biblioteca**: hoy, el laberinto, como
   siempre.
2. **Un guion con `trabajo` es del taller.** El id tiene que ser un UUID; si no,
   no se arma ninguna ruta y no se pide ningún archivo.
3. La carga trae `taller/trabajos/<trabajo>/juego/juego.js` **cuando se abre el
   juego**, no al arrancar Vite: un trabajo que terminó hace un minuto se abre
   sin reiniciar nada.
4. Revisa la ficha (completa y de la misma familia que el guion) y el guion con
   su `validar`. Carga lo común y las `piezas`, y abre la escena con su clave
   `taller:<trabajo>` (sección 3).
5. Si algo falla (no hay ficha, la ficha está incompleta, el guion no pasa o la
   escena se cae al empezar), el niño ve la salida amable de siempre y la
   página recibe un solo aviso `fallo` con el motivo.
6. **Para probar un juego del taller** se abre
   `http://localhost:5174/?juego=<trabajo>`, que carga su `guion-ejemplo.json` y cuenta primero su historia (con `&historia=0` se salta).
   También se le puede mandar un guion con `trabajo` por el puente
   (`?paquete=mensaje`), como hace el panel.

La prueba `pruebas/navegador/juegoDelTaller.spec.js` crea una ficha mínima en una
carpeta temporal con Vite ya encendido, la abre por su id y la borra al final.

Falta que el panel y la app acepten la familia nueva y el campo `trabajo`.

## 6.1 Corregir un juego (`corregir_juego`)

Cuando el docente pide un cambio por el chat sobre un juego del taller, Spring deja
un trabajo `corregir_juego`. Su `trabajo.json` trae, además de la propuesta nueva,
`pedido` (lo que escribió el docente, que es dato y no orden) y `anterior`
(`{ trabajo, version_propuesta, paquete }`).

- El trabajador copia `juego/` y `piezas/` del trabajo anterior a la carpeta del
  trabajo nuevo, y el supervisor modifica **esa copia**. La carpeta anterior no
  se toca: los estudiantes siguen jugando la versión enviada hasta que el docente
  envíe la nueva.
- La versión nueva no hereda la aprobación: vuelve a pasar todas las
  revisiones, y el docente la aprueba y la envía igual que un laberinto.
- Su guion lleva el `trabajo` nuevo.

## 7. Las piezas nuevas

```text
piezas/
  <id>.png                    la pieza preparada (256 × 256 con transparencia, o el fondo)
  origen/<id>-intento-<n>.png lo que entregó la herramienta de imágenes, con fondo blanco
  pedidos.md                  el pedido de cada pieza y de cada corrección, con su resultado
  registro.json               por pieza: tipo, intentos, si pasó, imágenes, tokens y segundos
```

Todo eso lo escribe `taller/dibujar.mjs`, que el supervisor llama una vez por
intento. El trabajador suma `registro.json` a la evidencia (`intentos.piezas` y un
paso `dibujante` por pieza), vuelve a pasar el filtro del código a cada pieza de
`piezas/` antes de entregar y le manda a Spring las piezas nuevas.

El revisor deja además `revision/piezas.json`: `{ "piezas": [{ "id": "olla",
"sha256": "<huella SHA-256 del PNG final>", "veredicto": "aprobado",
"informe": "piezas-intento-1.md" }] }`. El informe debe existir dentro de
`revision/`. Sin aprobación visual de esos mismos bytes, el trabajador pide
corregir y no entrega la pieza. Un PNG corregido necesita otra revisión.
Los intentos se reservan en `piezas/.intentos/`, incluso si no llegó una imagen;
solo las imágenes realmente recibidas se guardan en `origen/`.

- Cada pieza pasa los tres filtros de [revision.md](revision.md).
- Queda **pendiente** hasta que el docente envía el juego a su clase: con eso
  la aprueba, y desde entonces entra en la biblioteca del supervisor
  (`biblioteca.json`, `piezas_aprobadas`). El estado lo guarda Kusi.
- Si no pasa después de 2 correcciones, el plan anota qué pieza del kit o qué
  figura simple la reemplaza.

## 8. La evidencia

Cada trabajo guarda `evidencia.json`. El docente no la ve.

```json
{
  "trabajo": "id del trabajo en el buzón",
  "familia": "memoria",
  "resultado": "listo",
  "motivo": null,
  "inicio": "2026-11-05T15:00:00-05:00",
  "fin": "2026-11-05T15:21:00-05:00",
  "segundos": 1260,
  "intentos": { "juego": 2, "piezas": { "olla-de-barro": 1 } },
  "correcciones": [
    { "rol": "revisor", "para": "programador", "motivo": "La ayuda 2 no se mostraba." }
  ],
  "pasos": [
    {
      "rol": "programador",
      "inicio": "2026-11-05T15:02:00-05:00",
      "fin": "2026-11-05T15:12:00-05:00",
      "tokens_entrada": 0,
      "tokens_salida": 0,
      "imagenes": 0,
      "costo_estimado_usd": 0
    }
  ],
  "costo_estimado_usd": 0,
  "como_se_estimo": "tokens e imágenes de cada paso por el precio de lista del modelo usado, a la fecha del trabajo"
}
```

- `resultado` es `listo` o `falló`, y `motivo` explica por qué falló.
- El costo es una **estimación**: en la demo se usan suscripciones, así que se
  calcula con el precio de lista que tendría con claves de API.
- Los pasos nombran **roles**, no programas.

## 9. Lo que se devuelve a Kusi

- `juego/`: el juego, que es lo único que ve el docente.
- `piezas/`: las piezas nuevas, pendientes de su aprobación.
- `evidencia.json`, `plan.md` y `revision/`: se guardan por dentro.
