# Kusi · admin-api (Django)

API de identidad y administración escolar. Guarda las cuentas, los roles y los
cursos en el esquema `admin` de PostgreSQL. Las secciones, los vínculos de los
estudiantes y las asignaciones de los docentes pertenecen a Spring
(`edu-api`): Django comprueba los permisos y le reenvía esas operaciones por un
contrato interno.

## Organización

| Ruta | Qué contiene |
| --- | --- |
| `kusi_admin/` | Configuración del proyecto: `settings.py` lee el `.env` de la raíz; `settings_pruebas.py` prepara la base de pruebas. |
| `cuentas/models.py` | `Usuario` (correo para adultos, DNI para estudiantes), `Curso` y el historial de cambios del administrador. |
| `cuentas/acceso_views.py` | Ingreso, salida, sesión y cambio de contraseña (`/api/acceso/`). Devuelve los roles: `administrador`, `docente` o `estudiante`. |
| `cuentas/gestion_views.py` y `views.py` | Registro y gestión de usuarios: datos, roles, estado y contraseña temporal (`/api/cuentas/usuarios/`). |
| `cuentas/cursos_views.py` | Catálogo de cursos (`/api/cuentas/cursos/`). |
| `cuentas/secciones_views.py` y `educacion_views.py` | Secciones, vínculos y asignaciones (`/api/educacion/`), reenviados a Spring. |
| `cuentas/interno_views.py` | Contrato interno que consulta Spring (`/api/interno/`), protegido con `CLAVE_INTERNA`. |
| `cuentas/permisos.py`, `autenticacion.py` y `middleware.py` | Permisos por rol, ingreso por correo o DNI y control de sesión. |
| `cuentas/test_*.py` | Pruebas de cada parte. |
| `scripts/servidor_qa.py` | Servidor con una base desechable para recorridos de navegador. |
| `migrar_usuarios.sql` | Script manual de un esquema anterior. No se usa en una instalación nueva. |

## Ejecutar

Desde `admin-api/`, con el `.env` de la raíz configurado
([README principal](../README.md#ponerlo-en-marcha)):

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver 127.0.0.1:8000
```

`createsuperuser` crea una cuenta con el rol `administrador`, que ya puede
entrar al panel web. El sitio técnico de Django (`/admin/`) es solo para el
equipo: el rol escolar no da acceso a él.

## Pruebas

```bash
DJANGO_SETTINGS_MODULE=kusi_admin.settings_pruebas .venv/bin/python manage.py test
```

Necesitan PostgreSQL y permiso para crear la base de pruebas.
