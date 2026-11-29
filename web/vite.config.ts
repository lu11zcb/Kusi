import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Las direcciones públicas del túnel (Cloudflare) que pueden abrir el panel: la misma variable que usan Django y el
// juego, en el .env de la raíz del proyecto. Una dirección que empieza con punto acepta todo ese dominio.
function hostsPublicos(modo: string) {
  const raiz = fileURLToPath(new URL('..', import.meta.url))
  const valor = loadEnv(modo, raiz, '').KUSI_HOSTS_PUBLICOS ?? '.trycloudflare.com'
  return valor.split(',').map((host) => host.trim()).filter(Boolean)
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // El túnel entra con la dirección pública en «Host»; sin esto Vite la rechaza. Por el proxy de abajo, la app
    // también puede usar esta misma dirección para Django (/api/) y para Spring (/api/edu/).
    allowedHosts: hostsPublicos(mode),
    // Conserva Host y Origin para que Django compruebe CSRF normalmente.
    proxy: {
      // Con barra final: sin ella también capturaría /api/educacion/ (Django).
      '/api/edu/': { target: 'http://127.0.0.1:8080', changeOrigin: false },
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: false },
      '/admin': { target: 'http://127.0.0.1:8000', changeOrigin: false },
      '/static': { target: 'http://127.0.0.1:8000', changeOrigin: false },
    },
  },
}))
