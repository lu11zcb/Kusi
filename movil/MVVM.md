# MVVM en la app de Kusi

MVVM (Model, View, ViewModel) es una forma de separar la app en tres partes, cada una con un solo trabajo:

| Parte | Su trabajo | En Kusi |
|---|---|---|
| **View** (vista) | Dibuja la pantalla y avisa lo que el niño toca. No guarda datos ni habla con el servidor. | `vista/` |
| **ViewModel** | Guarda el estado de la app y decide qué hacer. Sobrevive a la rotación del celular. | `viewmodel/` |
| **Model** (modelo) | Los datos: de dónde vienen y cómo se guardan. | `modelo/` |

La regla más importante: **cada parte solo conoce a la de abajo**. La vista conoce al ViewModel, el ViewModel conoce al
modelo, y el modelo no conoce a ninguna de las dos. Así, un cambio en una pantalla no rompe los datos, y un cambio en el
servidor no obliga a tocar las pantallas.

## Las carpetas

En `app/src/main/java/pe/kusi/movil/`:

```
MainActivity.kt          La entrada de la app: une la vista con el ViewModel (AccesoPantalla).
modelo/                  Model: los datos.
  KusiRepositorio.kt       Lo único que usa el ViewModel para pedir o guardar datos.
  AccesoApi.kt             Habla con Django (la cuenta) y con Spring (juegos, avance, logros y tienda).
  ProtocoloJuego.kt        Los mensajes entre el juego y la app, y la cola de avisos de la partida.
  RecorridoInfantil.kt     Los datos que se muestran: biblioteca, cierre, logros, tienda…
  AparienciaCuy.kt         El cuy del niño: pelaje y prendas.
  DireccionesServidor.kt   Dónde están Django, Spring y el juego (compiladas o las de Firebase).
  local/
    AlmacenPreferencias.kt La sesión guardada en el celular.
  remoto/
    ConfiguracionRemota.kt Firebase Remote Config: la dirección del servidor si el túnel cambió.
viewmodel/               ViewModel: guarda el estado y decide.
  AccesoViewModel.kt       Publica el estado en un StateFlow.
  EstadoKusi.kt            Todo lo que dibuja la app, en un solo objeto.
vista/                   View: solo dibuja y avisa.
  PantallasInfantiles.kt   Cambia de pantalla según el estado.
  tema/                    Colores y letras.
  componentes/             Piezas que se repiten: botones, la voz de Kusi, los sonidos, los dibujos de Kusi.
  bienvenida/ ingreso/ inicio/ juego/ logros/ micuy/   Una carpeta por pantalla.
```

Las pruebas siguen en `app/src/test/` (lógica) y `app/src/androidTest/` (pantallas).

## Un caso real: el niño toca «Entrar»

**1. La vista solo avisa.** `vista/ingreso/IngresoKusi.kt` no sabe qué es Django ni cómo se guarda una sesión. Cuando el
niño toca «Entrar», llama a la función que recibió:

```kotlin
ingresar(dni, clave, recordar, false)
```

**2. El ViewModel decide.** `viewmodel/AccesoViewModel.kt` le pide la cuenta al repositorio en segundo plano (para que la
pantalla no se congele) y guarda el resultado en el estado:

```kotlin
fun ingresar(dni: String, contrasena: String, recordar: Boolean, usarAqui: Boolean = false) = ejecutar {
    repositorio.recordar = recordar
    cuenta = try { repositorio.ingresar(dni, contrasena, usarAqui) } catch (fallo: FalloAcceso) {
        if (fallo.estado != 409) throw fallo
        cuentaEnUso++          // la cuenta ya está abierta en otro celular: la vista preguntará
        return@ejecutar
    }
    …
}
```

**3. El modelo trae los datos.** `modelo/KusiRepositorio.kt` se lo pasa a `AccesoApi`, que hace el `POST` a Django:

```kotlin
fun ingresar(dni: String, contrasena: String, usarAqui: Boolean): Cuenta = api.ingresar(dni, contrasena, usarAqui)
```

**4. El ViewModel publica el estado nuevo.** Cada cambio crea un `EstadoKusi` nuevo dentro de un `StateFlow`:

```kotlin
private val _estado = MutableStateFlow(EstadoKusi())
val estado: StateFlow<EstadoKusi> = _estado.asStateFlow()
```

`_estado` (con guion bajo) es privado: solo el ViewModel lo cambia. Afuera se ve `estado`, que es de solo lectura.

**5. La vista se vuelve a dibujar.** `MainActivity.kt` observa el estado con `collectAsState()`:

```kotlin
val estado by modelo.estado.collectAsState()
AplicacionInfantil(estado.entrada, ingresar = modelo::ingresar, biblioteca = estado.biblioteca, …)
```

Cuando el estado cambia (por ejemplo, ya hay `cuenta`), Compose vuelve a dibujar solo lo que cambió y aparece la pantalla
de Inicio.

En resumen, el dato baja y el aviso sube:

```
   vista  ──avisa: ingresar()──▶  ViewModel  ──pide: ingresar()──▶  repositorio ─▶ AccesoApi ─▶ Django
   vista  ◀──estado (StateFlow)── ViewModel  ◀──── Cuenta ───────── repositorio
```

## Por qué así

- **Fuente única de verdad.** Todo lo que se dibuja está en `EstadoKusi`. Ninguna pantalla tiene una copia propia de la
  cuenta o de los juegos, así que nunca muestran cosas distintas.
- **El estado no se pierde al girar el celular.** El ViewModel sobrevive a la rotación; la pantalla se destruye y se vuelve a
  crear, pero lee el mismo `estado`.
- **El repositorio esconde de dónde vienen los datos.** Parece que solo pasa los pedidos a `AccesoApi`, pero si mañana los
  juegos se guardan también en el celular para jugar sin internet (HU55, con Room), solo cambia `KusiRepositorio.kt`: el
  ViewModel y las pantallas siguen igual.
- **Se puede probar por partes.** Las pruebas de `app/src/test/` prueban `AccesoApi` y `ProtocoloJuego` sin pantallas, y las
  de `app/src/androidTest/` prueban las pantallas con estados de ejemplo, sin servidor.

## StateFlow y mutableStateOf

Antes, el ViewModel guardaba cada dato con `mutableStateOf` (el estado de Compose). Funcionaba, pero ataba el ViewModel a
Compose. `StateFlow` es de Kotlin (corrutinas): el ViewModel ya no depende de cómo se dibuja la pantalla y la vista decide
cómo observarlo (`collectAsState()`). Además, `_estado.update { … }` cambia el estado de forma segura aunque la respuesta del
servidor llegue en otro hilo.

## Lo que todavía no sigue MVVM

Algunas pantallas guardan cosas en el celular por su cuenta, sin pasar por el ViewModel: el cuy que el niño arma en el
vestidor (`vista/micuy/`), si la voz de Kusi está prendida (`vista/componentes/ComponentesKusi.kt`) y los efectos de sonido
(`vista/componentes/SonidosApp.kt`, `vista/bienvenida/EfectosBienvenida.kt`). Son preferencias del celular, no datos del
servidor; si hace falta, se pasan al ViewModel y al repositorio como se hizo con el cuy que se manda al juego
(`KusiRepositorio.cuyParaElJuego`).
