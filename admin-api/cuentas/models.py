import uuid

from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    Group,
    PermissionsMixin,
)
from django.db import models, transaction
from django.db.models.functions import Lower


class GestorUsuarios(BaseUserManager):
    """Centraliza la creación de usuarios y del administrador inicial."""

    use_in_migrations = True

    # Django utiliza estos nombres de métodos y el parámetro password.
    def create_user(self, correo, password=None, **datos):
        # HU12: un estudiante puede no tener correo; entonces se identifica por DNI.
        if (not correo or not correo.strip()) and not datos.get("dni"):
            raise ValueError("El correo es obligatorio.")

        # Normalizamos el correo para evitar cuentas distintas
        # por diferencias entre mayúsculas y minúsculas.
        correo_normalizado = self.normalize_email(correo.strip()).lower() if correo and correo.strip() else None

        usuario = self.model(correo=correo_normalizado, **datos)

        # Guarda una representación protegida, nunca la contraseña original.
        usuario.set_password(password)
        usuario.save(using=self._db)

        return usuario

    def create_superuser(self, correo, password=None, **datos):
        datos.setdefault("is_staff", True)
        datos.setdefault("is_superuser", True)
        datos.setdefault("debe_cambiar_contrasena", False)

        if datos["is_staff"] is not True:
            raise ValueError("El superusuario debe tener is_staff=True.")

        if datos["is_superuser"] is not True:
            raise ValueError("El superusuario debe tener is_superuser=True.")

        if not password:
            raise ValueError("El administrador necesita una contraseña.")

        # La cuenta y su rol se guardan juntos.
        # Si falla una operación, se deshacen ambas.
        with transaction.atomic(using=self._db):
            usuario = self.create_user(correo, password, **datos)

            rol_administrador, _ = Group.objects.using(
                self._db
            ).get_or_create(name="administrador")

            usuario.groups.add(rol_administrador)

        return usuario


class Usuario(AbstractBaseUser, PermissionsMixin):
    """Cuenta común para administradores, docentes y estudiantes."""

    # El identificador permanece estable aunque cambien los datos.
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    # Nombre completo («nombres apellidos»): lo leen Spring, la app y los paneles.
    nombre = models.CharField(max_length=150)
    # Las dos partes por separado, para editarlas sin adivinar dónde empieza el apellido.
    # Las cuentas creadas antes de separarlas las tienen vacías y conservan solo «nombre».
    nombres = models.CharField(max_length=150, blank=True, default="")
    apellidos = models.CharField(max_length=150, blank=True, default="")
    # Obligatorio para administradores y docentes (lo exige el formulario).
    correo = models.EmailField(unique=True, null=True, blank=True)
    # HU12: con su DNI el estudiante ingresa a la app móvil.
    dni = models.CharField(max_length=8, unique=True, null=True, blank=True)

    # Estos nombres son los que espera el sistema de acceso de Django.
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    debe_cambiar_contrasena = models.BooleanField(default=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    objects = GestorUsuarios()

    # El ingreso utilizará el correo, sin un nombre de usuario adicional.
    USERNAME_FIELD = "correo"
    EMAIL_FIELD = "correo"
    REQUIRED_FIELDS = ["nombre"]

    class Meta:
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"

        # La base también impide duplicados como Luis@correo.com
        # y luis@correo.com, aunque se guarden por otro camino.
        constraints = [
            models.UniqueConstraint(
                Lower("correo"),
                name="usuario_correo_sin_mayusculas_unico",
            ),
            models.CheckConstraint(
                condition=models.Q(dni__isnull=True) | models.Q(dni__regex=r"^[0-9]{8}$"),
                name="usuario_dni_ocho_digitos",
            ),
            models.CheckConstraint(
                condition=models.Q(correo__isnull=False) | models.Q(dni__isnull=False),
                name="usuario_correo_o_dni",
            ),
        ]

    def __str__(self):
        return self.nombre + " - " + (self.correo or "DNI " + (self.dni or ""))


class CambioUsuario(models.Model):
    """Historial administrativo sin contraseñas ni datos de sesión."""

    usuario = models.ForeignKey(Usuario, on_delete=models.PROTECT, related_name="cambios")
    administrador = models.ForeignKey(Usuario, on_delete=models.PROTECT, related_name="cambios_realizados")
    tipo = models.CharField(max_length=20)
    anterior = models.JSONField()
    actual = models.JSONField()
    fecha = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-fecha", "-id"]


class Curso(models.Model):
    """Catálogo de Django; Spring referencia el UUID, nunca el nombre."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # La conversión a minúsculas incluye tildes incluso si la base se creó con locale C.
    nombre = models.CharField(max_length=120, db_collation="und-x-icu")

    class Meta:
        ordering = ["nombre", "id"]
        constraints = [models.UniqueConstraint(Lower("nombre"), name="curso_nombre_sin_mayusculas_unico")]

    def __str__(self):
        return self.nombre
