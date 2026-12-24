import { federation } from '@module-federation/vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type UserConfig } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))
/** The only values from .env that may reach a browser. */
const PUBLIC = ['PUBLIC_', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']

/** One build setup for the shell and both micro-frontends. An app is a remote when it exposes something. */
export function appConfig(name: 'shell' | 'cohorts' | 'query', port: number, exposes?: Record<string, string>) {
  return defineConfig(({ mode }): UserConfig => {
    const env = loadEnv(mode, root, PUBLIC)
    const origin = env[`PUBLIC_${name.toUpperCase()}_URL`]
    if (!origin) throw new Error(`PUBLIC_${name.toUpperCase()}_URL is not set. Run: npm run setup`)
    return {
      envDir: root,
      envPrefix: PUBLIC,
      // Absolute, because the shell loads a remote's files from another address.
      base: `${origin}/`,
      plugins: [
        tailwindcss(),
        react(),
        federation({
          name,
          filename: 'remoteEntry.js',
          ...(exposes ? { exposes } : {}),
          // One React for the page. Each app still carries its own copy for when it runs alone.
          shared: { react: { singleton: true }, 'react-dom': { singleton: true } },
          dts: false
        })
      ],
      build: { target: 'chrome111', sourcemap: true },
      server: { port, strictPort: true, origin, cors: true },
      preview: { port, strictPort: true, cors: true }
    }
  })
}
