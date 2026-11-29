import { fileURLToPath } from 'node:url'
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

export default defineConfig(({ mode }) => ({
  plugins: [indiceVozVacio],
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
