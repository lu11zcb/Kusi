# Scripts

Se ejecutan desde la raíz del repositorio con el Python del entorno de Django
(`admin-api/.venv/bin/python`), porque usan `psycopg` y los modelos de
`admin-api`.

| Script | Qué hace | Cuándo usarlo |
| --- | --- | --- |
| `configurar_local.py` | Agrega al `.env` las claves que falten (`DJANGO_SECRET_KEY`, `CLAVE_INTERNA` y `TALLER_CLAVE`) y las direcciones locales. No cambia lo que ya está ni muestra los secretos. | Una vez, al instalar. |
| `comprobar_integracion.py` | Prueba Django, Spring y PostgreSQL juntos en una base desechable, sin IA. Con `--servir` deja el entorno encendido para probar desde el navegador o el emulador; Ctrl+C lo borra. | Antes de una entrega, para comprobar la integración real. |
| `crear_entorno_demo_local.py` | Crea la base `kusi_flutter_local` con sus esquemas, aplica las migraciones de Django y crea cinco cuentas de prueba: un administrador, dos docentes y dos estudiantes. Guarda los accesos en `.local/accesos-locales.md`, que no se sube. | Para tener datos de prueba sin tocar tu base. |
| `preparar_clase_demo_local.py` | En esa misma base, crea una sección, asigna los docentes, vincula a los estudiantes y deja un laberinto enviado a la clase. | Después del anterior, con Spring ya arrancado una vez para que existan sus tablas. |

> **Atención:** `crear_entorno_demo_local.py` cambia `PG_DATABASE` en tu `.env`
> para apuntar a `kusi_flutter_local`. Para volver a tu base, restablece ese
> valor y reinicia Django y Spring.
