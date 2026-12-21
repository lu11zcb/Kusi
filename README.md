<p align="center">
  <img src="movil/app/src/main/res/drawable-nodpi/kusi_emblema.png" width="128" alt="Kusi, el cuy guía">
</p>

<h1 align="center">Kusi</h1>

<p align="center">Juegos educativos creados con IA para 1.º y 2.º de primaria en Perú</p>

<p align="center">
  <a href="#cómo-se-usa">Cómo se usa</a> ·
  <a href="#dónde-trabaja-la-ia">Dónde trabaja la IA</a> ·
  <a href="#ponerlo-en-marcha">Ponerlo en marcha</a> ·
  <a href="#mapa-del-repositorio">Mapa del repositorio</a> ·
  <a href="docs/IA.md">Configurar la IA</a> ·
  <a href="docs/CAPTURAS.md">Capturas</a>
</p>

El docente escribe el tema de su clase. Kusi le propone la idea de un juego
basada en el currículo de su grado y, cuando el docente la aprueba, crea el
juego. El docente lo prueba y lo envía a la app Android de sus estudiantes,
que lo juegan con la guía de Kusi, un cuy con sombrero y poncho que les habla
con voz. Después, el docente ve en el panel cómo le fue a cada niño y puede
preguntarle a **Kusi Sabio** qué reforzar.

<p align="center">
  <img src="docs/capturas/kusi-en-accion.gif" width="720" alt="Recorrido de Kusi: el docente escribe un tema, revisa la idea, prueba el juego, el estudiante juega, y el docente ve los resultados y le pregunta a Kusi Sabio">
</p>

<p align="center"><a href="docs/CAPTURAS.md">Ver más capturas del panel, la app y los juegos</a></p>

## Cómo se usa

Kusi tiene tres tipos de cuenta. El administrador y el docente usan el panel
web; el estudiante usa la app Android.

### 1. El administrador prepara la escuela

1. En **Docentes** y **Estudiantes** crea las cuentas. Los docentes entran con
   su correo; los estudiantes, con su DNI. El administrador genera sus
   contraseñas.
2. En **Cursos** y **Secciones** organiza la escuela. Cada sección es de 1.º o
   2.º grado y de un año escolar.
3. Vincula a cada estudiante con su sección y asigna a cada docente su curso y
   su sección. Un docente solo ve las secciones que tiene asignadas.

### 2. El docente crea un juego y lo envía a su clase

1. **Crear propuesta:** elige el curso y la sección, escribe el tema y, si
   quiere, el objetivo y sus indicaciones. Pulsa **Preparar propuesta**.
2. **Revisar la idea:** Kusi muestra de qué trata el juego, qué practicarán,
   cómo se juega y cómo ayudará Kusi. El docente puede pedir cambios en
   **Cuéntale a Kusi**, pedir otra idea o pulsar **Aprobar y preparar juego**.
3. **Probar el juego:** cuando está listo, lo juega en **Pruébalo antes de
   enviarlo**. Si quiere cambios, los pide por el mismo chat y Kusi prepara una
   versión nueva.
4. **Enviar a mi clase:** el juego aparece en la app de los estudiantes de esa
   sección.
5. **Resultados:** muestra el estado de cada estudiante, sus respuestas, sus
   correcciones y las ayudas que usó. **En vivo** muestra quién está jugando y
   quién puede necesitar ayuda.
6. **Kusi Sabio** (el botón de abajo a la derecha) responde preguntas sobre la
   clase («¿quiénes necesitan ayuda?», «¿qué refuerzo mañana?»), arma gráficos
   y explica cómo usar el panel.

La guía completa, con el nombre de cada botón, está en
[web/GUIA-DEL-PANEL.md](web/GUIA-DEL-PANEL.md). Es la misma guía que lee Kusi
Sabio para responder.

### 3. El estudiante juega en la app

Entra con su DNI y su contraseña. En **Inicio** están las aventuras que le
envió su docente; puede pausar una y retomarla donde la dejó. En **Trofeos** ve
sus puntos, sus medallas y la meta de su salón. Con las monedas que gana
compra prendas para su cuy en **Mi cuy**.

## Dónde trabaja la IA

Kusi no depende de un modelo de IA en particular. La usa de dos formas:

- La **IA directa** es una API de chat a la que llama Spring. Sirve cualquier
  modelo: en la nube (Groq, OpenAI, OpenRouter y otros) o en tu computadora
  (Llama, Qwen, Mistral, Gemma, DeepSeek y miles más, con Ollama, LM Studio,
  vLLM o llama.cpp).
- El **taller** es un programa de Node.js que corre en el servidor de Kusi,
  toma encargos de Spring y los reparte entre roles: cada rol es un agente de
  IA con sus propias instrucciones, en
  [juego/taller/agentes/](juego/taller/agentes/).

| Tarea | Quién la hace | Qué necesita | Si no está disponible |
| --- | --- | --- | --- |
| **La propuesta** (la idea del juego) | El taller, con el rol `proponedor`. Usa los [contenidos por grado](juego/kit/curriculo/README.md) y guarda sus fuentes. | El taller encendido. | La solicitud queda fallida y el docente puede reintentar. Con `PROPUESTA_RESPALDO_IA=true` la escribe la IA directa. |
| **Un laberinto** (juego ya programado; la IA solo escribe su guion) | Spring pide el guion a la IA directa y lo comprueba; si falla, lo corrige hasta 2 veces y al final usa mapas de respaldo. | `IA_*` o `GROQ_API_KEY` en `.env`. | La generación queda pendiente. Kusi no inventa contenido. |
| **Un juego nuevo** | El taller: el supervisor reparte el trabajo, el programador escribe el juego con el kit, el dibujante crea las piezas que faltan y el revisor lo juega y lo revisa. | El taller encendido. | El docente ve «Tu juego quedó por terminar» y puede intentarlo de nuevo. |
| **Kusi Sabio** | El taller, con el rol `sabio`. Spring prepara los datos del grupo y calcula sin IA quién necesita ayuda. | El taller encendido. | Responde la IA directa; sin ella, Kusi muestra los gráficos y la lista. |
| **La voz de Kusi** | Un modelo de voz local graba cada frase una sola vez con la muestra de la voz de Kusi; el juego reproduce el audio. | Una Mac con chip de Apple y el [motor de voz](juego/taller/voz/README.md) preparado junto al taller. | El juego usa la voz del navegador. |

### Los roles de la IA

En el taller, la IA no trabaja como un solo asistente: cada tarea la hace un
rol con sus propias instrucciones, como en un equipo.

| Rol | Qué hace |
| --- | --- |
| **Proponedor** | Planifica la idea del juego a partir del tema y de lo que se enseña en el grado, y anota sus fuentes. |
| **Supervisor** | Organiza la creación del juego: decide qué hace falta, reparte el trabajo, controla las correcciones y entrega. |
| **Programador** | Escribe el código del juego con el kit de Kusi y sus pruebas. |
| **Dibujante** | Crea las imágenes que faltan (objetos, fondos y personajes secundarios) siguiendo la guía de estilo. |
| **Revisor** | Juega el juego, mira capturas y revisa el código, el contenido y cada imagen antes de entregarlo. |
| **Sabio** | Responde las preguntas del docente en Kusi Sabio. |

Cada rol se configura por separado, así que puede usar un modelo distinto: por
ejemplo, uno que planifique bien para el supervisor y uno que genere imágenes
para el dibujante. Las instrucciones de cada rol están en
[juego/taller/agentes/](juego/taller/agentes/).

### Lo que la IA usa para crear juegos

La IA no empieza desde cero. Kusi tiene cuatro juegos de referencia, una
biblioteca que crece con cada juego y reglas que el equipo fue escribiendo.

**Los juegos de referencia**

- **El laberinto** ([juego/juegos/laberinto/](juego/juegos/laberinto/README.md)):
  el primer juego de Kusi, programado por el equipo. El cuy recorre un
  laberinto, recoge frutas o verduras siguiendo una regla (un patrón o una
  clase) y esquiva a un zorro amable. Para este juego, la IA solo escribe un
  guion nuevo con cada tema: el mapa, la regla, las consignas y las ayudas.
- **Tres juegos modelo**, que el equipo creó junto con los roles del taller,
  revisando cada pieza a mano: *El traje de Inti* (partes del cuerpo), *Las
  vocales congeladas* (vocales) e *Isla de los Globos Numéricos* (números y
  colores en inglés). No aparecen en el panel ni en la app de ningún docente:
  sirven para que la IA vea cómo debe quedar un juego terminado y para
  reutilizar su código y sus dibujos. Están en
  [juego/taller/trabajos/](juego/taller/trabajos/), con su código, sus pruebas
  y sus dibujos, y la lista en [juego/taller/modelos.json](juego/taller/modelos.json).

**Cómo usa la biblioteca al crear un juego**

1. El docente escribe un tema y aprueba la propuesta.
2. El supervisor revisa la biblioteca: los juegos modelo, los juegos que los
   docentes ya enviaron a sus clases y todas sus piezas aprobadas.
3. Si un juego de la biblioteca sirve para el tema, la IA solo escribe un
   guion nuevo para él: el mismo juego con otro contenido.
4. Si ninguno sirve, crea un juego nuevo con el kit y reutiliza las piezas que
   combinen con su mundo. El dibujante solo dibuja lo que falta: un objeto, un
   fondo o un personaje secundario.
5. Cuando el docente envía el juego a su clase, el juego y sus piezas nuevas
   entran a la biblioteca. Así, cada juego nuevo encuentra más piezas listas y
   hay menos que dibujar.

Si el tema es justo el de un juego modelo (las vocales, el cuerpo humano, los
números o los colores en Inglés), el taller toma un atajo sin IA: entrega la
propuesta de ese modelo y, aprobada, una copia del juego con su voz.

**Lo que la IA lee antes de trabajar**

- **El kit** ([juego/kit/](juego/kit/README.md)): el código común de todos los
  juegos y las piezas listas para usar: personajes (el cuy, que es el
  protagonista; el zorro y Kusi), objetos, fondos, botones y sonidos. La lista
  de piezas está en [catalogo.json](juego/kit/catalogo.json), para que la IA
  sepa qué existe sin abrir las imágenes.
- **Recetas y motores de ejemplo**
  ([juego/kit/recetas/](juego/kit/recetas/README.md)): qué hace divertida cada
  mecánica (explorar, plataformas, viajar en vehículo, correr por carriles,
  carreras) y tres juegos de ejemplo con su código, para que el programador
  parta de algo que ya funciona.
- **Las reglas**: cómo es un buen juego para niños, cómo se dibuja cada pieza
  y cómo se animan los personajes y el mundo. Están en
  [juego/taller/reglas.md](juego/taller/reglas.md) y en la
  [guía de estilo](juego/kit/estilo/README.md); el resumen, en
  [docs/IA.md](docs/IA.md#las-reglas-que-siguen-los-roles).

**Kusi aprende de cada corrección**

Cada vez que el equipo corrige un juego, la corrección se anota en
[correcciones.md](juego/kit/estilo/correcciones.md) y se convierte en una
regla, en un punto de la revisión o en una comprobación por código. Ya son más
de 100. El modelo de IA no se reentrena: lo que crece son las reglas, y todos
los roles las leen en cada juego nuevo, así que un error ya corregido no se
vuelve a pedir ni a aceptar, aunque cambie el modelo. Además, dentro de cada juego, el revisor
encuentra los errores y la IA los corrige hasta 2 veces antes de entregarlo.

### Cómo se revisa lo que hace la IA

La propuesta indica si el juego usa uno que ya existe, como el laberinto, o si
es un juego nuevo. Todo lo que
crea la IA pasa por comprobaciones automáticas antes de llegar al docente: si
algo falla, la IA recibe los motivos y lo corrige hasta 2 veces. Al final, el
docente siempre prueba el juego antes de enviarlo.

### Kusi Sabio

**Kusi Sabio** es un asistente con IA. En cada pregunta, Spring busca en la
base las actividades recientes del docente y el avance de sus estudiantes, y
agrega el currículo del grado y la guía del panel. La IA responde con ese
contexto (una forma de RAG, sin base vectorial) y Spring arma los gráficos con
los datos reales. Kusi Sabio conoce a los estudiantes por su nombre; nunca
recibe DNI, correos, teléfonos ni identificadores. Las propuestas y los juegos
no llevan datos de estudiantes.

### Conectar la IA

La IA se puede conectar de tres formas: con una **API en la nube**, con un
**modelo local** (el que elijas) o con **tu suscripción** a un programa de
agente de IA, como Claude Code, Codex CLI u OpenCode. También sirven modelos
gratis, aunque son más lentos y sus límites de tokens se acaban rápido. Cómo hacerlo y cómo
funciona cada parte por dentro: [docs/IA.md](docs/IA.md).

## Ponerlo en marcha

### Requisitos

- Git, Python 3.12 o posterior, Java 21, Node.js 22.12 o posterior y
  PostgreSQL 16. Maven y Gradle se ejecutan con los *wrappers* del repositorio.
- Android Studio con el SDK 37, para compilar la app.
- Para la IA: una API de chat, en la nube o local, y,
  para el taller, los programas de agente que configures en sus roles
  ([docs/IA.md](docs/IA.md)).
- Para que el taller recorte los dibujos nuevos y grabe la voz de Kusi: una Mac
  con chip de Apple y las herramientas de línea de comandos de Xcode
  (`xcode-select --install`). Sin ellas, el resto funciona igual.

### 1. Configurar

```bash
git clone https://github.com/lu11zcb/Kusi.git
cd Kusi
cp .env.example .env
```

En `.env`, deja vacías `DJANGO_SECRET_KEY`, `CLAVE_INTERNA` y `TALLER_CLAVE`, y
ejecuta `python3 scripts/configurar_local.py` para generarlas sin mostrarlas. El
archivo `.env` nunca se sube.

### 2. Crear la base de datos

Django y Spring comparten una base de PostgreSQL con dos esquemas: `admin` y
`edu`.

```bash
createdb kusi
psql -d kusi -c 'CREATE SCHEMA admin; CREATE SCHEMA edu;'
```

Pon el usuario y la contraseña de PostgreSQL en las variables `PG_*` de `.env`.
Para una cuenta propia de la base, sigue
[la preparación del servidor](docs/DESPLIEGUE.md#1-preparar-el-servidor).

### 3. Arrancar los servicios

Prepara Django desde la raíz del repositorio y crea la primera cuenta de
administración:

```bash
cd admin-api
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

Abre una terminal para cada uno de los demás servicios, desde la raíz:

| Servicio | Comando | Dirección |
| --- | --- | --- |
| API de administración (Django) | Bloque anterior | <http://127.0.0.1:8000/> |
| API educativa (Spring Boot) | `cd edu-api && ./mvnw spring-boot:run` | <http://127.0.0.1:8080/> |
| Paneles web | `cd web && npm ci && npm run dev` | <http://localhost:5173/> |
| Reproductor de juegos | `cd juego && npm ci && npm run dev` | <http://localhost:5174/> |
| Taller de IA (opcional) | `cd juego && npm run taller` | — |

Spring aplica sus migraciones al arrancar. Entra al panel con la cuenta que
creaste: tiene el rol de administrador. El taller enciende solo el reproductor
si no está encendido.

### 4. Activar la IA

- **IA directa:** elige el modelo que quieras. La forma más rápida es poner
  `GROQ_API_KEY` en `.env` (Groq da claves gratis). Para cualquier otro modelo,
  en la nube o en tu computadora (por ejemplo, con Ollama o LM Studio), pon
  `IA_URL`, `IA_CLAVE` e `IA_MODELO`.
- **Taller:** desde `juego/`, copia el ejemplo de roles, prepara al revisor e
  instala Chromium (el revisor prueba los juegos en él). Luego enciende el
  taller. El ejemplo usa Codex CLI; puedes cambiar el programa o el modelo de
  cada rol, y usarlo con tu suscripción o con una clave de API.

  ```bash
  cd juego
  cp taller/roles.ejemplo.json taller/roles.local.json
  node taller/preparar_revisor.mjs
  npx playwright install chromium
  ```
- **Voz de Kusi** (opcional, Mac con chip de Apple): prepara el motor de voz
  con los pasos de [juego/taller/voz/README.md](juego/taller/voz/README.md).
  Así cada juego nuevo habla con la voz de Kusi y no con la del navegador.
- **Solo con la IA directa** (sin taller): pon `PROPUESTAS_POR=ia` en `.env`.
  Así funcionan las propuestas, los laberintos y Kusi Sabio (que responde con
  la IA directa después de esperar 20 segundos al taller). Los juegos nuevos
  sí necesitan el taller.

Los pasos, las variables y cómo adaptar el archivo de roles están en
[docs/IA.md](docs/IA.md). Reinicia Spring y el taller después de cambiar
`.env` o los roles: los leen al arrancar.

### 5. Compilar la app Android

Abre `movil/` en Android Studio o ejecuta `./gradlew :app:assembleDebug` desde
esa carpeta. El APK queda en `movil/app/build/outputs/apk/debug/app-debug.apk`.
El emulador usa `10.0.2.2` para llegar a los servicios de tu computadora. Para
un celular físico o Firebase Remote Config, lee
[movil/README.md](movil/README.md).

En Windows usa `mvnw.cmd`, `gradlew.bat` y `.venv\Scripts\python.exe`.

### Probar solo el juego

El laberinto de ejemplo abre sin servidores ni IA:

```bash
cd juego
npm ci
npm run dev
```

Abre <http://localhost:5174/>. Juega con el joystick o las flechas y usa
**Escuchar** para repetir la consigna.

## Mapa del repositorio

```
Kusi/
├── admin-api/   Django: cuentas, roles, sesión, cursos y secciones (esquema admin)
├── edu-api/     Spring Boot: propuestas, juegos, buzón del taller, partidas,
│                resultados, puntos y Kusi Sabio (esquema edu)
├── web/         React y TypeScript: paneles del administrador y del docente
├── movil/       Kotlin y Jetpack Compose (MVVM): app del estudiante
├── juego/
│   ├── kit/     Reproductor Phaser común, dibujos, sonidos, guía de estilo
│   │            y contenidos por grado
│   ├── juegos/  Juegos de ejemplo (el laberinto)
│   ├── taller/  Trabajador y roles de IA: propuestas, juegos nuevos y Kusi Sabio
│   └── pruebas/ Pruebas de lógica (node --test) y de navegador (Playwright)
├── docs/        IA, despliegue, diagramas y notas técnicas
└── scripts/     Configuración local, integración y datos de demostración
```

| Componente | Responsabilidad | Documentación |
| --- | --- | --- |
| `admin-api/` | Identidad, permisos, cursos y secciones. | [README](admin-api/README.md) |
| `edu-api/` | Propuestas, generación y comprobación de juegos, asignaciones y resultados. | [README](edu-api/README.md) |
| `web/` | Paneles de administración y docencia. | [README](web/README.md) |
| `juego/` | Reproductor, kit de recursos y taller que crea y comprueba juegos. | [README](juego/README.md) |
| `movil/` | App del estudiante. Abre los juegos en una WebView. | [README](movil/README.md) |

El panel y la app usan el mismo reproductor: el panel lo abre en la vista
previa y la app en una WebView, y los dos reciben los avisos de la partida.

## Pruebas

| Componente | Comando en su carpeta |
| --- | --- |
| Django | `DJANGO_SETTINGS_MODULE=kusi_admin.settings_pruebas .venv/bin/python manage.py test`, con PostgreSQL y permiso para crear la base de pruebas. |
| Spring Boot | `./mvnw test` (usa H2 en memoria). |
| Panel web | `npm test` y `npm run build` |
| Juego y taller | `npm run prueba:logica` y `npm run prueba`. Instala Chromium con `npx playwright install chromium` antes de las pruebas de navegador. |
| Android | `./gradlew testDebugUnitTest` |

Las pruebas del taller no llaman a ninguna IA: usan roles y un Spring de
prueba.

## Documentación

- [Capturas del panel, la app y los juegos](docs/CAPTURAS.md)
- [La IA en Kusi: configuración, roles, tiempos y privacidad](docs/IA.md)
- [Guía del panel del docente](web/GUIA-DEL-PANEL.md)
- [Despliegue en un servidor de demostración](docs/DESPLIEGUE.md)
- [Arquitectura, modelo entidad–relación y Gantt](docs/DIAGRAMAS.md)
- [El taller: cómo se crea y se revisa un juego](juego/taller/README.md)
- [El kit: reproductor, piezas y guía de estilo](juego/kit/README.md)
- [Arquitectura MVVM de la app Android](movil/MVVM.md)
- [Retiros, incidencias y recuperación de cuentas](docs/RETIROS-E-INCIDENCIAS.md)
- [Scripts de configuración y demostración](scripts/README.md)
