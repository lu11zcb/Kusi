<p align="center">
  <img src="movil/app/src/main/res/drawable-nodpi/kusi_emblema.png" width="128" alt="Kusi, el cuy guía">
</p>

<h1 align="center">Kusi</h1>

<p align="center">Juegos educativos para 1.º y 2.º de primaria en Perú</p>

<p align="center">
  <a href="#probar-el-laberinto">Probar el laberinto</a> ·
  <a href="#ejecutar-la-plataforma">Ejecutar la plataforma</a> ·
  <a href="docs/DESPLIEGUE.md">Despliegue</a> ·
  <a href="docs/DIAGRAMAS.md">Diagramas</a>
</p>

Kusi convierte un tema de clase en una actividad que el docente puede revisar,
probar y asignar. Los estudiantes juegan en Android con la guía de Kusi y el
docente consulta el avance de su sección en el panel web.

## Cómo funciona

- **Administración.** Gestiona cuentas, roles, cursos, secciones y matrículas.
- **Docencia.** El taller genera una propuesta a partir del tema. El docente
  aprueba la propuesta, prueba el juego y puede pedir cambios antes de aprobarlo,
  publicarlo y asignarlo. El panel muestra el avance, los intentos y las ayudas.
  Kusi Sabio permite consultar los resultados de las secciones autorizadas.
- **Estudiantes.** La app Android reúne las actividades asignadas. Permite
  pausar y retomar una partida, seguir el progreso y personalizar al cuy con
  las prendas de la tienda.

## Componentes

| Componente | Tecnología | Responsabilidad |
| --- | --- | --- |
| [`admin-api/`](admin-api/) | Django | Identidad, sesiones y gestión escolar. |
| [`edu-api/`](edu-api/README.md) | Spring Boot, Java 21 | Propuestas, generaciones, asignaciones y resultados. |
| [`web/`](web/) | React, TypeScript, Vite | Paneles de administración y docencia. |
| [`juego/`](juego/README.md) | Phaser, Vite, Node.js | Reproductor, kit de recursos y taller que genera y comprueba juegos. |
| [`movil/`](movil/README.md) | Kotlin, Jetpack Compose | App del estudiante. Abre los juegos en una WebView. |

Django y Spring comparten PostgreSQL 16 y gestionan sus propios esquemas,
`admin` y `edu`. El panel y la app usan el mismo reproductor.

## Probar el laberinto

El laberinto de ejemplo abre directamente con el reproductor. Usa Git y
Node.js 22.12 o posterior.

```bash
git clone https://github.com/lu11zcb/Kusi.git
cd Kusi/juego
npm ci
npm run dev
```

Abre <http://localhost:5174/>. Juega con el joystick o las flechas y usa
**Escuchar** para repetir la consigna.

## Ejecutar la plataforma

### Preparar la configuración

Usa Git, Python 3.12 o posterior, Java 21, Node.js 22.12 o posterior y
PostgreSQL 16. Maven y Gradle se ejecutan con los *wrappers* del repositorio.

1. Clona el repositorio y ejecuta `cp .env.example .env` desde su raíz.
2. Crea la base y los esquemas, y configura las variables `PG_*` en `.env`.
   [Preparación de PostgreSQL y del servidor](docs/DESPLIEGUE.md#1-preparar-el-servidor).
3. En una instalación nueva, deja vacías las entradas `DJANGO_SECRET_KEY`,
   `CLAVE_INTERNA` y `TALLER_CLAVE`. Ejecuta
   `python3 scripts/configurar_local.py` para generarlas. Guarda `.env` y la
   configuración de roles del taller en tu máquina.

### Arrancar los servicios

Prepara Django desde la raíz del repositorio.

```bash
cd admin-api
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

Para crear la primera cuenta de administración, ejecuta
`.venv/bin/python manage.py createsuperuser` desde `admin-api/`. Abre otra
terminal en la raíz de Kusi para cada servicio de la tabla.

| Servicio | Comando | Dirección local |
| --- | --- | --- |
| API de administración | Comandos de Django del bloque anterior | <http://127.0.0.1:8000/> |
| API educativa | `cd edu-api && ./mvnw spring-boot:run` | <http://127.0.0.1:8080/> |
| Paneles web | `cd web && npm ci && npm run dev` | <http://localhost:5173/> |
| Reproductor | `cd juego && npm ci && npm run dev` | <http://localhost:5174/> |

Spring aplica las migraciones de `edu` al arrancar. Para generar propuestas y
juegos nuevos, configura los roles y ejecuta `npm run taller` en otra terminal
dentro de `juego/`. [Configuración del taller](juego/taller/README.md).

### Compilar la app Android

Abre `movil/` en Android Studio con Android SDK 37 o ejecuta
`./gradlew :app:assembleDebug` desde esa carpeta. El APK queda en
`movil/app/build/outputs/apk/debug/app-debug.apk`. El emulador usa
`10.0.2.2` para acceder a los servicios de la máquina anfitriona.
[Configurar un dispositivo físico o Firebase Remote Config](movil/README.md).

En Windows usa `mvnw.cmd`, `gradlew.bat` y el intérprete de Python de
`.venv\Scripts\python.exe`.

## Pruebas

| Componente | Comando en su carpeta |
| --- | --- |
| Django | `.venv/bin/python manage.py test` con PostgreSQL y permisos para preparar la base de pruebas. |
| Spring Boot | `./mvnw test` |
| Panel web | `npm test` y `npm run build` |
| Juego | `npm run prueba:logica` y `npm run prueba`. Instala Chromium con `npx playwright install chromium` antes de las pruebas de navegador. |
| Android | `./gradlew testDebugUnitTest` |

## Documentación

- [Despliegue en un servidor de demostración](docs/DESPLIEGUE.md)
- [Arquitectura, modelo entidad–relación y Gantt](docs/DIAGRAMAS.md)
- [Generación y revisión de juegos en el taller](juego/taller/README.md)
- [Arquitectura MVVM de la app Android](movil/MVVM.md)
