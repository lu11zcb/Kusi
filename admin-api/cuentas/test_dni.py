import json

from django.contrib.auth.models import Group
from django.test import Client, TestCase
from django.urls import reverse

from .models import CambioUsuario, Usuario


# HU12: el administrador registra al estudiante con su DNI y genera sus
# contraseñas; el estudiante ingresa a la app con DNI y contraseña.
class DniEstudianteTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = Usuario.objects.create_superuser("admin-dni@example.com", "ClaveSegura2026!", nombre="Admin QA")
        cls.docente = Usuario.objects.create_user("docente-dni@example.com", "ClaveDocente2026!", nombre="Docente QA", debe_cambiar_contrasena=False)
        cls.docente.groups.add(Group.objects.get_or_create(name="docente")[0])
        cls.estudiante = Usuario.objects.create_user(None, "ClaveEstudiante2026!", nombre="Ana Ficticia", dni="70000001", debe_cambiar_contrasena=False)
        cls.estudiante.groups.add(Group.objects.get_or_create(name="estudiante")[0])

    def cliente(self, usuario=None):
        cliente = Client(enforce_csrf_checks=True)
        if usuario is not None:
            cliente.force_login(usuario)
        return cliente, cliente.get(reverse("acceso:sesion")).json()["csrf_token"]

    def registrar(self, datos):
        cliente, token = self.cliente(self.admin)
        return cliente.post(reverse("cuentas:registrar_usuario"), json.dumps(datos), content_type="application/json", HTTP_X_CSRFTOKEN=token)

    def ingresar(self, datos):
        cliente, token = self.cliente()
        return cliente, cliente.post(reverse("acceso:ingresar"), json.dumps(datos), content_type="application/json", HTTP_X_CSRFTOKEN=token)

    def test_registra_estudiante_con_dni_y_sin_correo(self):
        respuesta = self.registrar({"nombres": "Luis", "apellidos": "Niño", "dni": "70000002", "rol": "estudiante"})
        self.assertEqual(respuesta.status_code, 201)
        self.assertEqual(respuesta.json()["usuario"]["dni"], "70000002")
        self.assertIsNone(respuesta.json()["usuario"]["correo"])
        self.assertEqual(len(respuesta.json()["contrasena_temporal"]), 10)
        self.assertTrue(Usuario.objects.get(dni="70000002").debe_cambiar_contrasena)

    def test_registro_descarta_el_correo_que_envia_un_cliente_anterior(self):
        respuesta = self.registrar({
            "nombres": "Ana", "apellidos": "Nueva", "correo": self.docente.correo, "dni": "70000002", "rol": "estudiante",
        })
        self.assertEqual(respuesta.status_code, 201)
        self.assertIsNone(respuesta.json()["usuario"]["correo"])
        self.assertIsNone(Usuario.objects.get(dni="70000002").correo)
        self.docente.refresh_from_db()
        self.assertEqual(self.docente.correo, "docente-dni@example.com")

    def test_dni_obligatorio_valido_y_unico_para_estudiantes(self):
        for dni, mensaje in (("", "obligatorio"), ("1234567", "8 dígitos"), ("1234567a", "8 dígitos"), ("70000001", "Ya existe")):
            with self.subTest(dni=dni):
                respuesta = self.registrar({"nombres": "Niño", "apellidos": "Ficticio", "dni": dni, "rol": "estudiante"})
                self.assertEqual(respuesta.status_code, 400)
                self.assertIn(mensaje, respuesta.json()["errores"]["dni"][0]["message"])

    def test_adultos_siguen_necesitando_correo(self):
        for rol in ("docente", "administrador"):
            with self.subTest(rol=rol):
                respuesta = self.registrar({"nombres": "Persona", "apellidos": "Adulta", "rol": rol})
                self.assertEqual(respuesta.status_code, 400)
                self.assertEqual(set(respuesta.json()["errores"]), {"correo"})

    def test_estudiante_ingresa_con_dni_y_mensaje_generico_si_falla(self):
        _, respuesta = self.ingresar({"dni": "70000001", "contrasena": "ClaveEstudiante2026!"})
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json()["usuario"]["dni"], "70000001")
        for datos in ({"dni": "70000001", "contrasena": "incorrecta"}, {"dni": "79999999", "contrasena": "ClaveEstudiante2026!"}, {"dni": 70000001, "contrasena": "x"}):
            with self.subTest(datos=datos):
                _, respuesta = self.ingresar(datos)
                self.assertEqual(respuesta.status_code, 401)
                self.assertEqual(respuesta.json()["mensaje"], "DNI o contraseña incorrectos")

    def test_dni_solo_sirve_para_cuentas_de_estudiante(self):
        Usuario.objects.filter(pk=self.docente.pk).update(dni="70000009")
        _, respuesta = self.ingresar({"dni": "70000009", "contrasena": "ClaveDocente2026!"})
        self.assertEqual(respuesta.status_code, 401)

    def test_estudiante_desactivado_no_ingresa_con_dni(self):
        Usuario.objects.filter(pk=self.estudiante.pk).update(is_active=False)
        _, respuesta = self.ingresar({"dni": "70000001", "contrasena": "ClaveEstudiante2026!"})
        self.assertEqual(respuesta.status_code, 401)

    def generar(self, usuario, cuenta_id):
        cliente, token = self.cliente(usuario)
        return cliente.post(reverse("cuentas:generar_contrasena_usuario", args=[cuenta_id]), "{}", content_type="application/json", HTTP_X_CSRFTOKEN=token)

    def test_administrador_genera_contrasena_temporal_del_estudiante(self):
        cliente_estudiante, _ = self.ingresar({"dni": "70000001", "contrasena": "ClaveEstudiante2026!"})
        respuesta = self.generar(self.admin, self.estudiante.pk)
        self.assertEqual(respuesta.status_code, 200)
        self.assertIn("no-store", respuesta["Cache-Control"])
        contrasena = respuesta.json()["contrasena_temporal"]
        self.assertEqual(len(contrasena), 10)
        self.assertEqual(respuesta.json()["usuario"]["dni"], "70000001")
        self.estudiante.refresh_from_db()
        self.assertTrue(self.estudiante.check_password(contrasena))
        self.assertTrue(self.estudiante.debe_cambiar_contrasena)
        # La sesión que el estudiante tenía en el celular se cierra.
        self.assertIsNone(cliente_estudiante.get(reverse("acceso:sesion")).json()["usuario"])
        cambio = CambioUsuario.objects.get(usuario=self.estudiante, tipo="contrasena_temporal")
        self.assertEqual(cambio.administrador, self.admin)
        self.assertNotIn(contrasena, json.dumps(cambio.actual))
        _, ingreso = self.ingresar({"dni": "70000001", "contrasena": contrasena})
        self.assertTrue(ingreso.json()["usuario"]["debe_cambiar_contrasena"])

    def test_docente_y_estudiante_no_generan_contrasenas(self):
        self.assertEqual(self.generar(self.docente, self.estudiante.pk).status_code, 403)
        self.assertEqual(self.generar(self.estudiante, self.estudiante.pk).status_code, 403)
        self.assertEqual(self.generar(None, self.estudiante.pk).status_code, 401)
        self.assertEqual(self.generar(self.admin, self.admin.pk).status_code, 400)
        self.estudiante.refresh_from_db()
        self.assertTrue(self.estudiante.check_password("ClaveEstudiante2026!"))

    def test_rol_estudiante_exige_dni_y_rol_adulto_exige_correo(self):
        cliente, token = self.cliente(self.admin)
        ruta = reverse("cuentas:asignar_roles", args=[self.docente.pk])
        respuesta = cliente.post(ruta, json.dumps({"roles": ["estudiante"]}), content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(respuesta.status_code, 400)
        ruta = reverse("cuentas:asignar_roles", args=[self.estudiante.pk])
        respuesta = cliente.post(ruta, json.dumps({"roles": ["docente"]}), content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(respuesta.status_code, 400)

    def test_edicion_conserva_o_cambia_el_dni(self):
        cliente, token = self.cliente(self.admin)
        ruta = reverse("cuentas:editar_usuario", args=[self.estudiante.pk])
        respuesta = cliente.patch(ruta, json.dumps({"nombres": "Ana", "apellidos": "Editada", "correo": ""}), content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json()["usuario"]["dni"], "70000001")
        respuesta = cliente.patch(ruta, json.dumps({"nombres": "Ana", "apellidos": "Editada", "correo": "", "dni": "70000005"}), content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(respuesta.json()["usuario"]["dni"], "70000005")
        respuesta = cliente.patch(ruta, json.dumps({"nombres": "Ana", "apellidos": "Editada", "correo": "", "dni": ""}), content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(respuesta.status_code, 400)


# La cuenta de un estudiante se usa en un solo celular a la vez: el segundo celular pregunta antes de entrar
# y, si el niño elige entrar ahí, el primero sale de la cuenta y sabe por qué.
class CuentaEnUnSoloCelularTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.estudiante = Usuario.objects.create_user(None, "ClaveEstudiante2026!", nombre="Ana Ficticia", dni="70000011", debe_cambiar_contrasena=False)
        cls.estudiante.groups.add(Group.objects.get_or_create(name="estudiante")[0])
        cls.docente = Usuario.objects.create_user("docente-celular@example.com", "ClaveDocente2026!", nombre="Docente QA", debe_cambiar_contrasena=False)
        cls.docente.groups.add(Group.objects.get_or_create(name="docente")[0])

    def celular(self):
        cliente = Client(enforce_csrf_checks=True)
        return cliente, cliente.get(reverse("acceso:sesion")).json()["csrf_token"]

    def entrar(self, cliente, token, **extra):
        datos = {"dni": "70000011", "contrasena": "ClaveEstudiante2026!", **extra}
        return cliente.post(reverse("acceso:ingresar"), json.dumps(datos), content_type="application/json", HTTP_X_CSRFTOKEN=token)

    def test_el_segundo_celular_pregunta_y_al_entrar_saca_al_primero(self):
        primero, token_primero = self.celular()
        self.assertEqual(self.entrar(primero, token_primero).status_code, 200)

        segundo, token_segundo = self.celular()
        respuesta = self.entrar(segundo, token_segundo)
        self.assertEqual(respuesta.status_code, 409)
        self.assertEqual(respuesta.json()["codigo"], "cuenta_en_uso")
        self.assertIn("otro celular", respuesta.json()["mensaje"])
        # Preguntar no cambia nada: el primero sigue dentro y el segundo, fuera.
        self.assertIsNotNone(primero.get(reverse("acceso:sesion")).json()["usuario"])
        self.assertIsNone(segundo.get(reverse("acceso:sesion")).json()["usuario"])

        self.assertEqual(self.entrar(segundo, token_segundo, usar_aqui=True).status_code, 200)
        self.assertIsNotNone(segundo.get(reverse("acceso:sesion")).json()["usuario"])
        sesion_primero = primero.get(reverse("acceso:sesion")).json()
        self.assertIsNone(sesion_primero["usuario"])
        self.assertEqual(sesion_primero["motivo"], "otro_celular")
        # El aviso sale una sola vez.
        self.assertNotIn("motivo", primero.get(reverse("acceso:sesion")).json())

    def test_volver_a_entrar_en_el_mismo_celular_no_pregunta(self):
        cliente, token = self.celular()
        self.assertEqual(self.entrar(cliente, token).status_code, 200)
        token = cliente.get(reverse("acceso:sesion")).json()["csrf_token"]
        self.assertEqual(self.entrar(cliente, token).status_code, 200)

    def test_al_salir_bien_el_otro_celular_entra_sin_preguntar(self):
        primero, token = self.celular()
        self.entrar(primero, token)
        token = primero.get(reverse("acceso:sesion")).json()["csrf_token"]
        primero.post(reverse("acceso:salir"), HTTP_X_CSRFTOKEN=token)
        segundo, token_segundo = self.celular()
        self.assertEqual(self.entrar(segundo, token_segundo).status_code, 200)

    def test_un_docente_puede_tener_el_panel_abierto_en_dos_computadoras(self):
        for _ in range(2):
            cliente, token = self.celular()
            respuesta = cliente.post(reverse("acceso:ingresar"), json.dumps({"correo": "docente-celular@example.com", "contrasena": "ClaveDocente2026!"}),
                                     content_type="application/json", HTTP_X_CSRFTOKEN=token)
            self.assertEqual(respuesta.status_code, 200)
