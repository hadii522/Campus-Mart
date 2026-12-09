import { defineConfig } from '@playwright/test'
import fs from 'node:fs'
const chrome =
  process.env.CAMPUS_BROWSER ||
  (process.platform === 'win32' && fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : undefined)
export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:5173',
    launchOptions: chrome ? { executablePath: chrome } : {},
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev:local',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: process.env.CAMPUS_REUSE_SERVER === '1',
    timeout: 180000,
    env: { CAMPUS_DATA_DIR: 'data/browser-tests' },
  },
})
