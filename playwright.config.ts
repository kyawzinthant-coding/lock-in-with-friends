import { once } from 'node:events'
import { createServer, type AddressInfo } from 'node:net'
import { defineConfig, devices } from '@playwright/test'
import { KEY } from './e2e/fake-supabase'

async function freePort() {
  const server = createServer().listen(0)
  await once(server, 'listening')
  const { port } = server.address() as AddressInfo
  server.close()
  return String(port)
}

// Playwright reads this file again in the process that runs the tests, which gets these settings too.
process.env.E2E_APP_PORT ??= await freePort()
process.env.E2E_SUPABASE_PORT ??= await freePort()
const app = `http://localhost:${process.env.E2E_APP_PORT}`

export default defineConfig({
  testDir: 'e2e',
  workers: 1, // the tests share one app and one fake Supabase address
  forbidOnly: true,
  use: { ...devices['Pixel 7'], channel: 'chrome', baseURL: app, trace: 'retain-on-failure' },
  webServer: {
    command: `pnpm start --port ${process.env.E2E_APP_PORT}`, // "pnpm e2e" builds the app first
    url: `${app}/privacy`,
    timeout: 120_000,
    env: {
      SUPABASE_URL: `http://localhost:${process.env.E2E_SUPABASE_PORT}`,
      SUPABASE_PUBLISHABLE_KEY: KEY,
      VERCEL_PROJECT_PRODUCTION_URL: 'pact.example.com', // Vercel sets this itself
    },
  },
})
