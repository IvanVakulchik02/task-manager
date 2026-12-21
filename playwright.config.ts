import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4187'
export default defineConfig({
  testDir: './e2e',
  use: { baseURL, screenshot: 'only-on-failure' },
  webServer: {
    command: 'npm start',
    url: baseURL + '/api/session',
    env: { PORT: '4187', HOST: '127.0.0.1', DB_PATH: ':memory:' },
  },
})
