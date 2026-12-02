import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const port = process.env.SERVER_PORT || process.env.PORT || '3000'
const ssr = spawn(process.execPath, ['bootstrap/ssr/app.js'], { stdio: 'inherit' })
const app = spawn(process.env.ARTISAN_BINARY || 'target/debug/artisan-page', ['serve'], {
  env: {
    ...process.env,
    APP_ENV: process.env.APP_ENV || 'local',
    APP_DEBUG: 'false',
    APP_KEY: process.env.APP_KEY || `base64:${randomBytes(32).toString('base64')}`,
    APP_URL: process.env.APP_URL || `http://127.0.0.1:${port}`,
    SERVER_PORT: port,
    SERVER_HOST: process.env.SERVER_HOST || '0.0.0.0',
    INERTIA_SSR: 'true',
  },
  stdio: 'inherit',
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    app.kill(signal)
    ssr.kill(signal)
  })
}
app.on('exit', (code) => { process.exitCode = code ?? 1; ssr.kill() })
ssr.on('exit', (code) => { if (code) process.exitCode = code; app.kill() })
