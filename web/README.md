# Kusi · web (React)

Paneles del administrador y del docente, con React, TypeScript y Vite. Una
misma aplicación muestra un panel u otro según los roles de la cuenta; quien
tiene los dos roles puede elegir. Los servidores comprueban cada permiso: el
panel solo muestra lo que la cuenta puede hacer.

La guía de uso del panel docente, con el nombre de cada botón, está en
[GUIA-DEL-PANEL.md](GUIA-DEL-PANEL.md). Kusi Sabio la lee para responder
«¿cómo hago…?», así que hay que actualizarla cuando cambie el panel.

## Organización

| Carpeta | Qué contiene |
| --- | --- |
| `src/acceso/` | Ingreso con el cuy animado y cambio de la contraseña temporal. |
| `src/administracion/` | Panel del administrador: estudiantes, docentes, secciones, cursos, juegos de los docentes y administradores. |
| `src/docente/` | Panel del docente: crear y revisar propuestas, vista previa del juego, resultados, en vivo y Kusi Sabio. |
| `src/componentes/` | Piezas compartidas, como `Tablero.tsx` (menú lateral, perfil y barra superior de los dos paneles). |
| `src/servicios/` | Un cliente por tema de la API: acceso, usuarios, cursos, secciones, propuestas, generaciones, partidas, resultados y Kusi Sabio. |
| `src/assets/` | Ilustraciones de Kusi del panel. |
| `public/` | Animación del ingreso (`login-cuy.riv`). |
| `originales/` | Ilustraciones originales a tamaño completo; el panel no las usa. |
| `tests/` | Pruebas con `node --test` y recorridos de navegador en `tests/navegador/`. |

## Desarrollo

Con Django (puerto 8000) y Spring (puerto 8080) encendidos:

```bash
npm ci
npm run dev
```

Abre <http://localhost:5173/>. Vite reenvía `/api/edu/` a Spring y el resto de
`/api/`, `/admin/` y `/static/` a Django, conservando el host y las cookies:

- Para Django, el panel obtiene el token CSRF de la sesión y lo envía en
  `X-CSRFToken`.
- Para Spring, lo pide en `/api/edu/acceso/csrf/` y lo envía en `X-XSRF-TOKEN`.
- `CLAVE_INTERNA` y `EDU_API_URL` son configuración de los servidores y nunca
  llegan a React.

## Cómo se ve un juego en el panel

`VistaPreviaJuego` abre el reproductor de `juego/` en un `iframe` y le envía el
guion por `postMessage`. Los avisos de la partida vuelven por el mismo canal.

- **Laberinto:** el panel pide a Spring que genere el guion (`procesar`) y
  muestra las etapas.
- **Juego del taller:** el panel no llama a `procesar`. Consulta el estado cada
  5 segundos y muestra «Kusi está creando tu juego». Si no sale, el docente ve
  «Tu juego quedó por terminar» y puede intentarlo de nuevo.
- `src/servicios/generaciones.ts` valida el guion recibido de cualquier
  familia de juego.

## Resultados

El panel consulta `/api/edu/resultados/actividades/` y sus rutas por
estudiante. Spring exige el rol docente, la propiedad de la actividad y la
asignación vigente al curso, la sección y el año; el administrador no ve los
resultados de los estudiantes. Las pruebas docentes y los avisos sin juego
asociado quedan fuera del informe.

## Diseño

- El ingreso usa la animación de Rive `public/login-cuy.riv` (artboard y
  máquina `Login`, ViewModel `Cuy`). Si no carga, muestra la ilustración fija y
  el ingreso funciona igual. El motor de Rive se sirve desde el proyecto, no
  desde un CDN.
- Colores: crema `#fdf7ee`, vino `#5a1c15`, dorado `#f8b73e` y terracota
  `#c6441d`. Letras: Fredoka para títulos y Nunito para el texto
  (`src/index.css`). El diseño completo está en [DESIGN.md](../DESIGN.md).

## Comprobaciones

```bash
npm test
npm run lint
npm run build
```

Las pruebas simulan Django y Spring con datos ficticios: no escriben en la
base. Las reglas de autorización se prueban en Spring. El recorrido de
asignación se prueba con Vite encendido: `node tests/navegador/asignaciones.mjs`.
