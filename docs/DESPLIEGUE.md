# Despliegue de Kusi en un servidor de demostración

Esta guía usa una Mac como servidor para el panel de administración, el panel
docente, la app Android y el taller. La Mac aloja PostgreSQL, Django, Spring Boot
y el reproductor Phaser. El taller usa herramientas de generación y revisión
configuradas para macOS y conserva los juegos generados en el disco del servidor.

La entrada HTTPS se divide en dos direcciones: la del panel y sus API, y la del
reproductor. Ambos túneles entran por un proxy local. Django, Spring, PostgreSQL
y el buzón del taller se comunican dentro del servidor. Consulta el
[diagrama de arquitectura](DIAGRAMAS.md#arquitectura).

## 1. Preparar el servidor

Usa una cuenta de macOS dedicada y un directorio persistente fuera de una
carpeta sincronizada. Instala Git, PostgreSQL 16, Python 3.12 o posterior,
Java 21, Node 22.12 o posterior, Caddy y `cloudflared`. Para compilar Android
se requiere además el SDK 37. Maven y Gradle tienen sus ejecutables en el
repositorio. Configura `JAVA_HOME` para que apunte al JDK 21 al compilar Spring.

```bash
git clone https://github.com/lu11zcb/Kusi.git
cd Kusi
export KUSI_DIR="$PWD"
umask 077
cp -n .env.example .env
chmod 600 .env
```

Si la Mac ya tiene los datos de la demo, revisa los valores de su `.env` y
respalda la base y los juegos antes de actualizar. Para una instalación nueva,
inicia PostgreSQL y ejecuta lo siguiente con una cuenta administradora de la
base. El comando `createuser` solicita una contraseña nueva para `kusi_app`.

```bash
createuser --pwprompt --no-superuser --no-createdb --no-createrole kusi_app
createdb --owner=kusi_app kusi
psql -d kusi -v ON_ERROR_STOP=1 -c 'CREATE SCHEMA admin AUTHORIZATION kusi_app; CREATE SCHEMA edu AUTHORIZATION kusi_app;'
```

En `.env` establece `PG_DATABASE=kusi`, `PG_USER=kusi_app`,
`PG_HOST=127.0.0.1`, `PG_PORT=5432` y la contraseña de esa cuenta en
`PG_PASSWORD`. Conserva `DJANGO_SCHEMA=admin`, `EDU_API_URL=http://127.0.0.1:8080`
y `DJANGO_INTERNAL_URL=http://127.0.0.1:8000`. Define `DJANGO_DEBUG=0`,
incluye `127.0.0.1,localhost` en `DJANGO_ALLOWED_HOSTS` y deja inicialmente
`KUSI_HOSTS_PUBLICOS=` vacío hasta conocer las direcciones públicas.

En una instalación nueva, vacía `DJANGO_SECRET_KEY`, `CLAVE_INTERNA` y
`TALLER_CLAVE` antes de ejecutar lo siguiente, porque el script conserva
cualquier valor existente, incluidos los de ejemplo.

```bash
python3 scripts/configurar_local.py
```

Configura el proveedor de IA que usa la instalación en las variables
`GROQ_API_KEY` o `IA_*`. Para crear propuestas y juegos con el taller,
prepara `juego/taller/roles.local.json` con los programas y cuentas autorizados
del servidor, según la [guía del taller](../juego/taller/README.md).
Guarda el `.env` y la configuración de roles fuera de la publicación de archivos.

## 2. Instalar y arrancar los servicios

Ejecuta la instalación una vez por versión. El primer arranque de Spring aplica
las migraciones Flyway en `edu`. Django aplica sus propias migraciones en `admin`.

```bash
cd "$KUSI_DIR/admin-api"
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt gunicorn
.venv/bin/python manage.py migrate
.venv/bin/python manage.py check

cd "$KUSI_DIR/edu-api"
./mvnw package

cd "$KUSI_DIR/web"
npm ci

cd "$KUSI_DIR/juego"
npm ci
npx playwright install chromium
```

En una base nueva, crea la primera cuenta de administración con
`.venv/bin/python manage.py createsuperuser` desde `admin-api`. Usa el panel
de administración de Kusi para crear cuentas, secciones, matrículas y
asignaciones docentes.

Inicia estos procesos con la cuenta del servidor. Si se abren terminales
distintas, define `KUSI_DIR` con la ruta del proyecto en cada una.

| Proceso | Directorio de trabajo | Comando |
| --- | --- | --- |
| Django | `admin-api/` | `.venv/bin/gunicorn --bind 127.0.0.1:8000 kusi_admin.wsgi:application` |
| Spring Boot | `edu-api/` | `java -jar target/edu-api-1.0.0.jar --server.address=127.0.0.1` |
| Reproductor | `juego/` | `npm run dev` |
| Taller | `juego/` | `npm run taller` |

Arranca el reproductor antes del taller. El reproductor de esta versión usa
Vite para importar los módulos que el taller escribe al terminar cada juego.
El panel se compila para que el proxy sirva únicamente `web/dist`.

## 3. Configurar la entrada HTTPS

Usa dos nombres HTTPS. Con un dominio administrado en Cloudflare, crea un túnel
con dos aplicaciones públicas y apunta cada nombre a su servicio local.
Para una demo temporal, levanta dos túneles rápidos como se muestra después
del bloque de Caddy.

Guarda el siguiente ejemplo como `Caddyfile` en la Mac del servidor, fuera de
las carpetas públicas. Caddy conserva las rutas de la API. El primer puerto
sirve el panel React y sus API. El segundo expone los archivos que utiliza el
reproductor y bloquea el resto de rutas.

```caddyfile
{
    admin off
}

http://:8173 {
    bind 127.0.0.1
    route {
        @privado path /interno /interno/* /api/interno /api/interno/*
        respond @privado 404

        reverse_proxy /api/edu/* 127.0.0.1:8080
        reverse_proxy /api/* 127.0.0.1:8000

        root * "{$KUSI_DIR}/web/dist"
        try_files {path} /index.html
        file_server
    }
}

http://:8174 {
    bind 127.0.0.1
    route {
        @recursos path / /index.html /@vite/client /@id/* /node_modules/.vite/* /node_modules/vite/dist/client/env.mjs /node_modules/@fontsource/fredoka/* /kit/reproductor/* /juegos/laberinto/* /dibujos/* /musica/* /sonidos/* /paquete-laberinto-ejemplo.json
        reverse_proxy @recursos 127.0.0.1:5174

        @trabajo path_regexp ^/taller/trabajos/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/(portada[.]png|juego/.*[.](js|json)|piezas/.*[.]png|voz/.*[.](json|mp3|wav|ogg|m4a))$
        reverse_proxy @trabajo 127.0.0.1:5174
        respond 404
    }
}
```

```bash
caddy validate --config /ruta/al/Caddyfile --adapter caddyfile
caddy run --config /ruta/al/Caddyfile --adapter caddyfile
```

Para un túnel administrado, publica el panel hacia `http://127.0.0.1:8173`
y el juego hacia `http://127.0.0.1:8174`. Para la demo temporal, los comandos
siguientes van en terminales separadas. Cada uno imprime su propia dirección
cuando se registra la conexión.

```bash
cloudflared tunnel --url http://127.0.0.1:8173
cloudflared tunnel --url http://127.0.0.1:8174
```

Cuando conozcas las direcciones, usa solo sus nombres de host, sin
`https://`, en `KUSI_HOSTS_PUBLICOS` de la raíz. Ejemplo:
`KUSI_HOSTS_PUBLICOS=panel.ejemplo.pe,juego.ejemplo.pe`. Django usa esa lista
para Host y orígenes CSRF. Vite la usa para el Host del reproductor.
Reinicia Django y el reproductor para aplicar el cambio. Compila el panel con
la URL HTTPS completa del juego para que la vista previa funcione desde otro
equipo.

```bash
cd "$KUSI_DIR/web"
VITE_URL_JUEGO=https://juego.ejemplo.pe npm run build
```

La red debe permitir salida hacia Cloudflare por el puerto 7844. Mantén las
API privadas y PostgreSQL en la interfaz local. Para la demo, usa cuentas y
datos ficticios. Mantén disponibles los procesos durante la sesión y revisa
los registros desde la Mac.

## 4. Preparar Android

Para una APK de demo, usa la misma dirección HTTPS del panel para Django y
Spring. La web del juego tiene su propia dirección.

```bash
cd "$KUSI_DIR/movil"
./gradlew :app:assembleDebug \
  -PKUSI_DJANGO_URL=https://panel.ejemplo.pe \
  -PKUSI_EDU_URL=https://panel.ejemplo.pe \
  -PKUSI_JUEGO_URL=https://juego.ejemplo.pe
```

El APK queda en `movil/app/build/outputs/apk/debug/app-debug.apk`.
Si se usa Firebase Remote Config para cambiar las direcciones de las APK
instaladas, registra la app `pe.kusi.movil`, coloca `google-services.json` en
`movil/app/` antes de compilar y publica los parámetros `url_servidor` y
`url_juego` con las dos direcciones HTTPS. Las direcciones compiladas sirven
como valores de respaldo. Si cambia un túnel rápido, actualiza los hosts,
recompila el panel con la nueva URL del reproductor y publica los parámetros
de Firebase. Sin Remote Config, distribuye un APK con las nuevas direcciones.

## 5. Verificar y mantener la instalación

Desde una red externa, comprueba que el panel carga, que las rutas internas
responden 404 y que la API de sesión devuelve JSON.

```bash
curl -fsS -o /dev/null https://panel.ejemplo.pe/
curl -fsS https://panel.ejemplo.pe/api/acceso/sesion/
curl -fsS -o /dev/null https://juego.ejemplo.pe/
curl -sS -o /dev/null -w '%{http_code}\n' https://panel.ejemplo.pe/api/interno/sesiones/validar/
```

Completa el recorrido con cuentas de prueba. El administrador crea o verifica
la sección y sus vínculos. El docente abre la vista previa, publica y asigna
un juego. El estudiante lo abre desde datos móviles y completa un reto.
El docente comprueba el avance en **Resultados**. Si se demostrará generación,
repite el recorrido con un juego del taller y confirma la portada, el código
del juego y los recursos del trabajo en el teléfono.

Antes de cambiar de versión, conserva juntos una copia de PostgreSQL con
`pg_dump -Fc`, los archivos de `juego/taller/trabajos/` y la configuración
privada del servidor. La base conserva las referencias a los juegos y el
directorio conserva los archivos que necesita el reproductor. Si el servidor
se usa de forma recurrente, configura el supervisor de procesos de macOS
para conservar los directorios de trabajo y reiniciar los servicios con esa
cuenta. Guarda el identificador del commit usado en la demostración.

Documentación de referencia:

- [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/) y [túneles rápidos](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).
- [Proxy inverso de Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).
- [Django con Gunicorn](https://docs.djangoproject.com/en/stable/howto/deployment/wsgi/gunicorn/).
- [Firebase Remote Config para Android](https://firebase.google.com/docs/remote-config/android/get-started).
