from django.db import migrations, models
from django.db.models.functions import Collate, Lower


def comprobar_nombres(apps, schema_editor):
    Curso = apps.get_model("cuentas", "Curso")
    repetidos = (
        Curso.objects.using(schema_editor.connection.alias)
        .order_by()
        .values(normalizado=Lower(Collate("nombre", "und-x-icu")))
        .annotate(cantidad=models.Count("pk"))
        .filter(cantidad__gt=1)
    )
    # Cada UUID puede estar asignado a clases en Spring. Conservamos esas referencias
    # y pedimos resolver los nombres duplicados antes de activar la restricción.
    if repetidos.exists():
        raise RuntimeError("Renombra los cursos duplicados antes de aplicar la migración 0007.")


class Migration(migrations.Migration):
    dependencies = [("cuentas", "0006_nombres_apellidos")]

    operations = [
        migrations.RunPython(comprobar_nombres, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="curso",
            name="nombre",
            field=models.CharField(max_length=120, db_collation="und-x-icu"),
        ),
    ]
