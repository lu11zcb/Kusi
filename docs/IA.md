# La IA en Kusi

Esta guía explica qué hace la IA en Kusi, cómo conectarla y cómo funciona por
dentro. Para el recorrido de uso, lee el [README](../README.md#cómo-se-usa).

Kusi usa la IA de dos formas:

- **La IA directa.** Spring llama a una API de chat compatible con OpenAI.
  Escribe el guion de los laberintos y responde de reserva cuando el taller no
  puede.
- **El taller.** Un trabajador de Node.js (`juego/taller/`) pregunta a Spring
  cada 5 segundos si hay encargos y los reparte entre roles. Cada rol es un
  agente de IA que recibe sus instrucciones de
  [juego/taller/agentes/](../juego/taller/agentes/). El taller escribe las
  propuestas, crea los juegos nuevos y responde a Kusi Sabio.

| Tarea | La hace | Variable o archivo |
| --- | --- | --- |
| Propuesta de juego | Taller, rol `proponedor` | `PROPUESTAS_POR`, `PROPUESTA_RESPALDO_IA` |
| Guion de un laberinto | IA directa | `IA_*` o `GROQ_*` |
| Juego nuevo | Taller: `supervisor`, `programador`, `dibujante` y revisor | `roles.local.json` |
| Kusi Sabio | Taller, rol `sabio`; IA directa de reserva | `roles.local.json`, `IA_*` |
| Voz de Kusi | Modelo de voz local | `juego/taller/voz/` |

## 1. Tres formas de conectar la IA

| Forma | IA directa (`.env`) | Taller (`roles.local.json`) | Conviene para |
| --- | --- | --- | --- |
| **API en la nube** | `GROQ_API_KEY`, o `IA_URL`, `IA_CLAVE` e `IA_MODELO` de cualquier servicio compatible con OpenAI (Groq, OpenAI, OpenRouter, Together y otros). | Cada programa de agente con su clave de API (la variable de entorno que pide ese programa). | Un servidor real con muchos docentes. |
| **Modelo local** | Cualquier modelo abierto (Llama, Qwen, Mistral, Gemma, DeepSeek, Phi…) servido con Ollama, LM Studio, vLLM o llama.cpp, que ofrecen una API compatible con OpenAI (ver abajo). | Un programa de agente que admita modelos locales (por ejemplo, OpenCode con Ollama), configurado en sus argumentos. | Trabajar sin internet o sin costo por uso. |
| **Tu suscripción** | No aplica: Spring necesita una API. | Inicia sesión una vez en el programa de agente en la máquina del taller y el taller lo lanza con esa sesión: Claude Code con una suscripción de Claude, Codex CLI con una de ChatGPT, o un programa como OpenCode con las cuentas que admita. | Una demostración o pruebas propias. |

Se pueden combinar: por ejemplo, Groq para la IA directa y tu suscripción para
el taller, que es como se hizo la demostración. También cada rol del taller
puede usar un programa o un modelo distinto.

**Qué programa de agente sirve para el taller.** Cualquiera que se pueda
lanzar desde la terminal con el pedido como argumento, que pueda leer y
escribir archivos y que escriba su respuesta en la consola: por ejemplo,
**Claude Code**, **Codex CLI** u **OpenCode**. Si el programa entrega un
resumen JSON con su consumo, el taller lo guarda como evidencia del trabajo;
si no, toma su respuesta como texto.

**Sin suscripción.** También se puede usar un modelo gratis, como los que
ofrecen algunos programas de agente (OpenCode, por ejemplo) o algunos
servicios en la nube, o un modelo local. Funciona igual, pero suele ser más
lento, los límites gratis de tokens se acaban rápido (un juego nuevo consume
muchos) y un modelo pequeño se equivoca más. Las reglas y las comprobaciones
del taller compensan parte de eso: lo que sale mal se rechaza y la IA lo
corrige hasta 2 veces.

- **Suscripción:** las suscripciones personales suelen tener límites de uso y
  condiciones para uso propio. Para un servicio con muchos docentes, usa claves
  de API. Si un rol llega a su límite, el taller pausa el trabajo hasta la hora
  que indique el programa, sin gastar un intento.
- **Modelo local:** Kusi no está atado a ningún modelo; elige uno según tu
  computadora. Un modelo debe responder en JSON y seguir instrucciones: si
  falla, las comprobaciones lo rechazan y piden una corrección. Para la IA
  directa sirve un modelo mediano; crear un juego nuevo exige programar, seguir
  reglas largas y revisar capturas, así que los roles del taller necesitan
  modelos más capaces. El dibujante, además, necesita un programa que genere
  imágenes.

## 2. La IA directa

Spring tiene un solo adaptador, `ClienteIa`, configurado con el `.env` de la
raíz:

| Variable | Qué es | Si está vacía |
| --- | --- | --- |
| `IA_CLAVE` | La clave del proveedor | Se usa `GROQ_API_KEY`. |
| `IA_URL` | La dirección del chat: completa (termina en `/chat/completions`) o hasta `/v1` | Se usa `GROQ_URL` o la de Groq. |
| `IA_MODELO` | El modelo | Se usa `GROQ_MODELO` o `openai/gpt-oss-120b`. |
| `IA_ESQUEMA_ESTRICTO` | `true` exige la respuesta con el esquema JSON estricto; `false` pide solo un objeto JSON | Solo se exige con los modelos `gpt-oss` de Groq. |

El modelo se elige con `IA_MODELO`: va el nombre exacto que usa tu proveedor
o tu servidor local. Ejemplos:

- **Groq:** crea una clave gratis en <https://console.groq.com/keys> y pon solo
  `GROQ_API_KEY=` en `.env`. Usa `openai/gpt-oss-120b`, salvo que pongas otro
  modelo de Groq en `GROQ_MODELO`.
- **Otro servicio en la nube:** `IA_URL` con su dirección (por ejemplo,
  `https://api.openai.com/v1` u `https://openrouter.ai/api/v1`), `IA_CLAVE`
  con tu clave e `IA_MODELO` con el modelo que elijas.
- **Un modelo local con Ollama:** descarga el modelo que quieras (por ejemplo,
  `ollama pull llama3.1` o `ollama pull qwen3`) y pon
  `IA_URL=http://127.0.0.1:11434/v1`, `IA_MODELO` con ese nombre e
  `IA_CLAVE` con cualquier texto, porque Kusi activa la IA solo si hay una
  clave.
- **LM Studio, vLLM o llama.cpp:** igual que Ollama, con la dirección de su
  servidor (LM Studio usa `http://127.0.0.1:1234/v1`) y el nombre del modelo
  que cargaste.

Con un modelo nuevo, prueba una propuesta y un laberinto antes de usarlo en
clase.

Si el servidor rechaza el esquema estricto (error 400) o el modelo no lo
respeta, pon `IA_ESQUEMA_ESTRICTO=false`. Sin ninguna clave, la IA directa
queda sin configurar: una generación de laberinto queda pendiente (`procesar`
responde 503) y Kusi no inventa contenido.

**Cómo genera un laberinto.** Spring pide el guion, lo revisa con
`ValidadorLaberinto` (mapa, regla, objetos y largo de los textos) y, si no
pasa, le devuelve los motivos a la IA hasta 2 veces. Si aún falla, arma el
juego con mapas base y conserva lo que la IA hizo bien. Cada generación guarda
su procedencia y sus etapas. Más detalle en
[edu-api/README.md](../edu-api/README.md#hu26-la-ia-genera-el-guion-del-laberinto).

## 3. El taller

### Encenderlo

1. Ejecuta `python3 scripts/configurar_local.py` para crear `TALLER_CLAVE` en
   `.env`. Spring y el taller usan esa clave en el encabezado `X-Taller-Clave`.
2. Instala el programa de agente que vayas a usar e inicia sesión en él, o
   configura su clave de API.
3. Desde `juego/`, copia el ejemplo de roles y prepara al revisor (ver
   abajo). `roles.local.json` y `taller/.local/` no se suben.

```bash
cp taller/roles.ejemplo.json taller/roles.local.json
node taller/preparar_revisor.mjs
```

4. Con Spring encendido, desde `juego/`:

```bash
npm run taller                 # atiende encargos hasta que pulses Ctrl+C
npm run taller -- --una-vez    # atiende un encargo y termina
```

El taller enciende el reproductor (puerto 5174) si hace falta y lo apaga al
salir. Mientras no hay encargos no gasta nada: solo pregunta a Spring.

### Los roles

| Rol | Qué hace | Lo necesita |
| --- | --- | --- |
| `proponedor` | Escribe la propuesta con los [contenidos por grado](../juego/kit/curriculo/README.md) y anota sus fuentes. Solo escribe `propuesta.json`. | Crear propuestas |
| `supervisor` | Lee la propuesta aprobada, revisa la biblioteca, reparte el trabajo, controla las correcciones y entrega. No programa ni dibuja. | Crear juegos nuevos (obligatorio en el archivo) |
| revisor | Subagente del supervisor: juega el juego, mira capturas y revisa el código, el contenido y cada pieza. | Crear juegos nuevos |
| `programador` | Escribe el juego con el kit, su guion de ejemplo y sus pruebas. Solo escribe en la carpeta del juego. | Crear juegos nuevos |
| `dibujante` | Dibuja las piezas que faltan con la [guía de estilo](../juego/kit/estilo/README.md). Necesita un programa que genere imágenes. | Crear juegos nuevos |
| `sabio` | Responde a Kusi Sabio con el contexto que arma Spring y devuelve un JSON corto. | Kusi Sabio |

Lo que puede y no puede hacer cada rol está en sus instrucciones y en las
[reglas del taller](../juego/taller/reglas.md).

### Las reglas que siguen los roles

Los roles no improvisan: antes de trabajar leen las reglas que el equipo
escribió y corrigió al crear los juegos modelo. Así, aunque cambie el modelo,
los juegos salen con el mismo estilo y se evitan los errores que ya se
corrigieron.

| Qué cuidan | Dónde están |
| --- | --- |
| Cómo es un buen juego para niños: una aventura con Kusi, un cuento corto al empezar, el protagonista que hace la acción, un mundo con vida, el joystick, la interfaz común y niveles cortos al estilo de Friv | [reglas.md](../juego/taller/reglas.md), secciones 1 a 13 |
| Lo que corrigió el equipo al jugar los juegos modelo (más de 100 correcciones): que Kusi hable claro, personajes vivos, un tutorial corto, una dirección de arte propia en cada juego y más | [reglas.md](../juego/taller/reglas.md), sección 14, y [correcciones.md](../juego/kit/estilo/correcciones.md) |
| Cómo se dibuja: la vista, las proporciones, el contorno, los colores, las sombras, los fondos, las láminas del cuento y la cultura andina con respeto | [Guía de estilo](../juego/kit/estilo/README.md), con las piezas modelo y el molde de personaje |
| Animaciones: personajes y criaturas en tiras de cuadros, figuras que el juego corta y mueve, y un mundo que se mueve (pasto, hojas, nubes) | [reglas.md](../juego/taller/reglas.md) 13.8, 13.22 y 13.25, y [kit/herramientas/](../juego/kit/herramientas/README.md) |
| Qué mecánica elegir y cómo hacerla divertida | [Recetas](../juego/kit/recetas/README.md), [juegos de Friv](../juego/kit/friv/README.md) y [géneros](../juego/kit/generos/) |
| Qué se enseña en cada grado | [Contenidos por grado](../juego/kit/curriculo/README.md) |
| Cómo se revisa antes de entregar | [revision.md](../juego/taller/revision.md) para el revisor, y las comprobaciones por código del juego (`taller/trabajador/comprobar.js`) y de cada dibujo (`kit/herramientas/comprobar_pieza.mjs`: medidas y transparencia) |

### El archivo de roles

`roles.local.json` dice qué programa hace cada rol. El código del taller no
nombra a ningún programa: sirve cualquier agente de línea de comandos que
reciba el pedido como argumento y responda en la consola con un resumen JSON o
con eventos JSON por línea.

**El ejemplo listo para copiar:**
[juego/taller/roles.ejemplo.json](../juego/taller/roles.ejemplo.json) tiene
los cinco roles configurados con Codex CLI y el modelo `gpt-6.2-sol`:

- Cada rol trabaja sin pedir permiso, solo en la carpeta de su trabajo y con
  sus instrucciones.
- El supervisor llama al revisor como subagente. El revisor se define en
  `taller/.local/revisor.toml`, que crea
  `node taller/preparar_revisor.mjs` a partir de
  [agentes/revisor.md](../juego/taller/agentes/revisor.md). Ese script acepta
  `--modelo`, `--esfuerzo` y `--forzar`; vuelve a correrlo si cambian las
  instrucciones del revisor.
- El proponedor puede buscar en internet; el sabio solo puede leer.

Para usar otro modelo, cambia el valor que va después de `-m` (y el
`--modelo` del revisor). Para usar otro programa, cambia `programa` y
`argumentos` según su documentación, conservando los marcadores.

Cada rol tiene esta forma:

```json
{
  "sabio": {
    "programa": "<programa del agente>",
    "argumentos": ["<opciones del programa>", "{instrucciones}", "{pedido}"],
    "carpeta": "{temporal}"
  }
}
```

El trabajador reemplaza estos marcadores en los argumentos:

| Marcador | Se reemplaza por |
| --- | --- |
| `{pedido}` | Lo que se le pide en este intento. |
| `{instrucciones}` | El texto de `taller/agentes/<rol>.md`. |
| `{agentes}` | Los subagentes del rol en JSON: `{ nombre: { description, prompt } }`. |
| `{carpeta}` | La carpeta del trabajo. |
| `{juego}` y `{raiz}` | La carpeta `juego/` y la raíz del proyecto. |
| `{temporal}` | Una carpeta vacía fuera del proyecto, desde donde trabaja el rol. |

Claves opcionales: `silencio_seg` (corta el rol si pasa ese tiempo sin
escribir nada) y `costo_por_imagen_usd` (para estimar el costo del
dibujante). Da a cada rol solo los permisos que necesita: leer `juego/`,
escribir en la carpeta del trabajo y, si prueba juegos, ejecutar `node` y
Playwright.

### Tiempos, correcciones y respaldos

| Tarea | Tiempo | Si no sale |
| --- | --- | --- |
| Propuesta | El taller tiene 9 minutos (`TALLER_LIMITE_PROPUESTA_MS`). Spring espera 10 a que alguien la tome (`PROPUESTA_ESPERA_TALLER_SEG`) y 10 a que la entregue (`PROPUESTA_TIEMPO_TALLER_SEG`). | Queda fallida y el docente reintenta. Con `PROPUESTA_RESPALDO_IA=true`, la escribe la IA directa, sin fuentes. Con `PROPUESTAS_POR=ia`, siempre la escribe la IA directa. |
| Juego nuevo | Sin límite, salvo que pongas `TALLER_LIMITE_MS`. Spring devuelve a la cola un trabajo con más de 8 horas en proceso y lo da por fallido al tercer vencimiento. | Hasta 2 correcciones con los motivos. Si no pasa, el docente ve «Tu juego quedó por terminar». |
| Kusi Sabio | Spring espera 20 segundos a que alguien la tome y 150 a la respuesta. | Responde la IA directa; sin ella, un mensaje con los gráficos y la lista. |

### Herramientas para el equipo

Se ejecutan desde `juego/` con `node taller/<herramienta>.mjs`:

| Herramienta | Para qué sirve |
| --- | --- |
| `liberar.mjs <id>` | Cancela un trabajo que quedó en proceso, por ejemplo porque el taller se apagó a la mitad. |
| `retomar.mjs` | Vuelve a poner en la cola un juego que falló o quedó en pausa. |
| `reentregar.mjs` | Entrega a mano un juego que falló y que el equipo terminó de corregir en su carpeta. |
| `entregar_copia.mjs` | Entrega un juego ya terminado a un trabajo nuevo, por ejemplo si el docente borró su idea por error. |

Cada herramienta explica su uso en sus primeras líneas.

### Los juegos modelo

Son tres juegos que el equipo creó junto con los roles del taller, revisando
cada pieza a mano, para enseñarle a la IA cómo debe quedar un juego terminado:

| Juego | Tema | Cómo se juega |
| --- | --- | --- |
| *El traje de Inti* | Partes del cuerpo (Ciencia y Tecnología, 1.º) | Explora una plaza, recoge las prendas y viste a Inti nombrando cada parte. |
| *Las vocales congeladas* | Vocales (Comunicación, 1.º) | Lanza bolas de nieve a los bloques de hielo con la vocal que se pide. |
| *Isla de los Globos Numéricos* | Números y colores en inglés (1.º) | Plataformas de lado: salta y toca el globo con el número y el color que se pide. |

[juego/taller/modelos.json](../juego/taller/modelos.json) los lista, y cada uno
está en `juego/taller/trabajos/<id>/`: su código y sus pruebas en `juego/`, sus
dibujos en `piezas/`, sus frases grabadas en `voz/`, su portada y su
`trabajo.json` (la propuesta con la que se creó). Cuando una propuesta coincide
con uno, el taller reutiliza su código y sus dibujos, y la IA cambia solo el
contenido.

**El atajo de los juegos modelo.** Si el tema pedido es justo el de un modelo
(las vocales; el cuerpo humano o sus partes; los números o los colores en
Inglés), el taller no usa la IA: entrega la propuesta de ese modelo y, cuando el
docente la aprueba, una copia del juego con su código, sus dibujos y su voz. La
copia se entrega cinco minutos después de tomar el encargo. Está en
[atajo.js](../juego/taller/trabajador/atajo.js).
Para abrir uno en el reproductor: `http://localhost:5174/?juego=<id>`.

## 4. Cómo funciona Kusi Sabio

Kusi Sabio es el asistente con IA del panel docente. Responde con los datos
reales de la clase, no con lo que la IA recuerde:

1. El docente escribe su pregunta (hasta 600 caracteres; se envían también los
   últimos 4 intercambios de la conversación).
2. **Spring busca el contexto** en la base: las 6 actividades más recientes del
   docente, el resultado de cada grupo y el avance de cada estudiante, sus
   secciones, el currículo del grado (hasta 2 áreas) y la
   [guía del panel](../web/GUIA-DEL-PANEL.md).
3. **El rol `sabio` responde** con ese contexto: un texto, de qué actividad
   habla y qué gráficos mostrar. Si el taller no responde a tiempo, lo hace la
   IA directa.
4. **Spring revisa la respuesta:** solo acepta una actividad del contexto y
   gráficos de una lista cerrada, o hasta 4 gráficos pedidos por el docente.
5. **Spring arma los gráficos** con los datos reales y calcula, sin IA, quién
   necesita ayuda. El panel muestra el resultado.

Esto es **RAG** (generación aumentada con recuperación): antes de llamar a la
IA, Kusi recupera la información y la pone en el pedido. Kusi no usa
*embeddings* ni base vectorial: Spring elige el contexto con reglas (el
docente, sus actividades recientes y el grado), porque los datos ya están
ordenados en la base.

## 5. Cómo funciona la IA por dentro

| Técnica | Dónde se usa |
| --- | --- |
| **Agentes con roles** | El taller reparte cada encargo entre roles con instrucciones propias. El supervisor coordina y el revisor es su subagente. |
| **RAG** | Kusi Sabio (contexto de la base de datos) y el proponedor, que lee los contenidos por grado del proyecto, busca en internet solo si le falta algo y cita sus fuentes. |
| **Salidas estructuradas** | La IA directa responde en JSON con un esquema; el taller entrega `propuesta.json` y el guion del juego en formatos fijos. |
| **Comprobación y corrección** | Spring y el taller revisan con código todo lo que entrega la IA y le devuelven los motivos, hasta 2 veces. |
| **Herramientas** | El revisor abre el juego en un navegador sin pantalla y mira capturas; el proponedor puede buscar en internet. |

## 6. La voz de Kusi

El juego no habla en vivo: reproduce archivos de audio. El taller graba cada
frase una sola vez con un modelo de voz local y una muestra de la voz de Kusi.
Las frases ya grabadas de los juegos modelo están en el repositorio, en la
carpeta `voz/` de cada uno, para que hablen apenas se clona el proyecto. La
muestra de la voz y el nombre del modelo también están, en
`juego/taller/voz/referencia/`. Solo falta crear el entorno de Python del
motor, con los pasos de [juego/taller/voz/README.md](../juego/taller/voz/README.md).
Con él, el taller graba la voz de cada juego nuevo; sin él, los juegos nuevos
usan la voz del navegador.

### Lo que solo funciona en macOS

Casi todo Kusi funciona igual en Windows, Linux o macOS. Dos herramientas del
taller usan programas que solo existen en macOS:

| Herramienta | Qué usa | En Windows o Linux |
| --- | --- | --- |
| Recortar los dibujos nuevos del dibujante (quitarles el fondo blanco) | La visión de macOS ([preparar_pieza.swift](../juego/kit/herramientas/preparar_pieza.swift)). El programa se arma solo la primera vez; solo necesita las herramientas de línea de comandos de Xcode (`xcode-select --install`). | El taller no recorta piezas nuevas: usa las que ya están en la biblioteca o una figura simple. |
| Grabar la voz de Kusi | `mlx-audio`, que necesita un chip de Apple ([decir.py](../juego/taller/voz/decir.py)), y `afconvert` para guardar cada frase en `.m4a` | Los juegos nuevos usan la voz del navegador. Los juegos modelo conservan sus frases grabadas. |

## 7. Privacidad

- Las propuestas y los juegos no llevan datos de estudiantes.
- Kusi Sabio recibe los nombres de los estudiantes del docente y su avance
  para conversar sobre ellos. Nunca recibe DNI, correos, teléfonos ni
  identificadores: si el docente escribe uno, se reemplaza por «[dato oculto]».
- La evidencia de cada trabajo del taller (intentos, revisiones y costo
  estimado) queda en el servidor, en `juego/taller/trabajos/`.
- El docente solo ve su juego. Por dentro, Spring guarda la procedencia, las
  etapas, las fuentes de la propuesta y las comprobaciones.

## 8. Problemas comunes

| Síntoma | Causa y solución |
| --- | --- |
| La propuesta se queda en «preparando» | El taller está apagado. Enciéndelo, o pon `PROPUESTAS_POR=ia` para usar la IA directa. |
| «Generar» un laberinto responde 503 | No hay clave de IA directa en `.env`. Con un modelo local, pon cualquier texto en `IA_CLAVE`. |
| Error 400 del servidor de IA | Ese servidor no admite el esquema estricto: pon `IA_ESQUEMA_ESTRICTO=false`. |
| Un cambio en `.env`, en los roles o en las instrucciones no se nota | Spring y el taller los leen al arrancar: reinícialos. |
| Un trabajo sigue «en proceso» después de apagar el taller | `node taller/liberar.mjs <id>` desde `juego/`. |
| Django o el panel no arrancan | Otro programa usa el puerto 8000 o 5173. |
