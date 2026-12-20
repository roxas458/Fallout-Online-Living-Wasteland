import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 1,
  timeout: 60000,
  use: {
    actionTimeout: 8500,
    baseURL: 'http://127.0.0.1:3737',
    viewport: { width: 1440, height: 810 },
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'pnpm start',
    env: { PORT: '3737', HOST: '127.0.0.1', DB_FILE: ':memory:' },
    url: 'http://127.0.0.1:3737/api/me',
  },
})
