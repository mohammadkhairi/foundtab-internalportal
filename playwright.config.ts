import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  workers: 4,
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } },
    },
  ],
  use: {
    baseURL: process.env.PORTAL_BASE_URL ?? 'http://localhost:3001',
    headless: true,
    navigationTimeout: 30_000,
    actionTimeout: 15_000,
  },
})
