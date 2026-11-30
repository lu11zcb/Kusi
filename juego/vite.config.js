import { fileURLToPath } from 'node:url'
import { gzip } from 'node:zlib'
import { defineConfig, loadEnv } from 'vite'
import { esIdTrabajo } from './kit/reproductor/datos/registroJuegos.js'

// Las direcciones públicas del túnel (Cloudflare) que pueden abrir el juego: la misma variable que usan Django y el
// panel, en el .env de la raíz del proyecto. Una dirección que empieza con punto acepta todo ese dominio.
function hostsPublicos(modo) {
  const raiz = fileURLToPath(new URL('..', import.meta.url))
  const valor = loadEnv(modo, raiz, '').KUSI_HOSTS_PUBLICOS ?? '.trycloudflare.com'
  return valor.split(',').map((host) => host.trim()).filter(Boolean)
}

const indiceVozVacio = {
  name: 'indice-voz-vacio',
  configureServer({ middlewares }) {
    // Vite sirve primero los archivos. Si la grabación aún no existe, la misma
    // ruta devuelve un índice vacío, también para juegos anteriores del taller.
    return () => middlewares.use((peticion, respuesta, siguiente) => {
      if (peticion.method !== 'GET' && peticion.method !== 'HEAD') return siguiente()
      const [ruta] = peticion.url.split('?', 1)
      const coincidencia = /^\/taller\/trabajos\/([^/]+)\/voz\/voz\.json$/.exec(ruta)
      if (!esIdTrabajo(coincidencia?.[1])) return siguiente()

      respuesta.statusCode = 200
      respuesta.setHeader('Content-Type', 'application/json; charset=utf-8')
      // La próxima apertura ya puede tener voz grabada.
      respuesta.setHeader('Cache-Control', 'no-store')
      respuesta.end(peticion.method === 'HEAD' ? undefined : JSON.stringify({ voz: null, frases: {} }))
    })
  },
}

// Por el túnel, todo lo que pide el celular sale por el internet de esta Mac. El código y los datos son texto y se
// comprimen muy bien: Phaser baja de 22 MB a unos 4 MB, y abrir un juego, de 37 MB a unos 17 MB. Los dibujos y los
// sonidos ya vienen comprimidos y se mandan igual.
const TIPOS_COMPRIMIBLES = /javascript|json|css|html|svg|text\//
const MINIMO_BYTES_COMPRIMIR = 1024
// Lo grande ya comprimido se guarda por dirección y huella (Etag): Phaser no se vuelve a comprimir en cada apertura.
const MINIMO_BYTES_GUARDAR = 100 * 1024
const MAX_COMPRIMIDOS_GUARDADOS = 40
const comprimidosGuardados = new Map()

// Vite responde el código de una sola vez (setHeader y después end con todo el cuerpo). Lo que llega por partes
// (los dibujos, los sonidos y los demás archivos de recursos) no se toca.
function debeComprimirse(respuesta, cuerpo, porPartes) {
  if (porPartes || respuesta.headersSent || respuesta.statusCode !== 200) return false
  if (typeof cuerpo !== 'string' && !(cuerpo instanceof Uint8Array)) return false
  if (Buffer.byteLength(cuerpo) < MINIMO_BYTES_COMPRIMIR) return false
  if (respuesta.getHeader('Content-Encoding')) return false
  return TIPOS_COMPRIMIBLES.test(String(respuesta.getHeader('Content-Type') ?? ''))
}

function guardarComprimido(clave, comprimido) {
  comprimidosGuardados.set(clave, comprimido)
  // El más antiguo sale primero: un Map recorre sus claves en el orden en que entraron.
  if (comprimidosGuardados.size > MAX_COMPRIMIDOS_GUARDADOS) {
    comprimidosGuardados.delete(comprimidosGuardados.keys().next().value)
  }
}

const comprimirTexto = {
  name: 'comprimir-texto',
  configureServer({ middlewares }) {
    // Sin devolver una función: así este paso va antes que los de Vite y alcanza todas sus respuestas.
    middlewares.use((peticion, respuesta, siguiente) => {
      const aceptaGzip = /\bgzip\b/.test(peticion.headers['accept-encoding'] ?? '')
      if (peticion.method !== 'GET' || !aceptaGzip) return siguiente()

      const escribir = respuesta.write
      const terminar = respuesta.end
      let porPartes = false
      respuesta.write = function (...partes) {
        porPartes = true
        return escribir.apply(respuesta, partes)
      }
      respuesta.end = function (cuerpo, ...resto) {
        respuesta.write = escribir
        respuesta.end = terminar
        if (!debeComprimirse(respuesta, cuerpo, porPartes)) return terminar.call(respuesta, cuerpo, ...resto)

        const codificacion = typeof resto[0] === 'string' ? resto[0] : 'utf8'
        const alTerminar = resto.find((valor) => typeof valor === 'function')
        const datos = typeof cuerpo === 'string' ? Buffer.from(cuerpo, codificacion) : cuerpo
        const huella = respuesta.getHeader('Etag')
        const clave = huella ? peticion.url + ' ' + huella : null
        const mandar = (comprimido) => {
          respuesta.setHeader('Content-Encoding', 'gzip')
          respuesta.setHeader('Content-Length', comprimido.length)
          respuesta.setHeader('Vary', 'Accept-Encoding')
          terminar.call(respuesta, comprimido, alTerminar)
        }

        const guardado = clave && comprimidosGuardados.get(clave)
        if (guardado) {
          mandar(guardado)
          return respuesta
        }
        // gzip sin «Sync»: comprimir Phaser toma casi un segundo y así no detiene a los demás celulares.
        gzip(datos, (error, comprimido) => {
          if (error) return terminar.call(respuesta, cuerpo, ...resto)
          if (clave && datos.length >= MINIMO_BYTES_GUARDAR) guardarComprimido(clave, comprimido)
          mandar(comprimido)
        })
        return respuesta
      }
      siguiente()
    })
  },
}

export default defineConfig(({ mode }) => ({
  plugins: [indiceVozVacio, comprimirTexto],
  // Rutas relativas: el juego también funciona servido desde una carpeta (por ejemplo, dentro de la app).
  base: './',
  // Sin el modo SPA, un dibujo que falta responde 404 en vez de index.html,
  // y el juego dibuja su figura simple.
  appType: 'mpa',
  // Los dibujos, los sonidos y el guion de ejemplo están en el kit y se sirven
  // desde la raíz, igual que antes (por ejemplo, dibujos/fresa.png).
  publicDir: 'kit/recursos',
  server: {
    host: '127.0.0.1',
    // El panel web ya usa el 5173.
    port: 5174,
    strictPort: true,
    // El túnel entra con la dirección pública en «Host»; sin esto Vite la rechaza.
    allowedHosts: hostsPublicos(mode),
  },
  build: {
    // Phaser ocupa cerca de 1.5 MB; no es un error.
    chunkSizeWarningLimit: 2000,
  },
}))
