import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import laravel from 'laravel-vite-plugin'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import nesting from 'tailwindcss/nesting/index.js'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    laravel({ input: 'frontend/app.js', ssr: 'frontend/ssr.js', detectTls: false }),
    vue(),
    AutoImport({ imports: ['vue'], dts: false }),
    Components({ dirs: ['components'], dts: false }),
  ],
  resolve: { alias: { '~': fileURLToPath(new URL('.', import.meta.url)) } },
  build: isSsrBuild ? { rollupOptions: { output: { entryFileNames: 'app.js', format: 'es' } } } : {},
  css: { postcss: { plugins: [nesting(), tailwindcss(), autoprefixer()] } },
}))
