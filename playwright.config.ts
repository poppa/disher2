import 'dotenv/config'
import { defineConfig, devices } from '@playwright/test'
import { adminStorageState } from './tests/support/admin-state.ts'

const testDatabaseUrl = process.env.DISHER_E2E_DATABASE_URL
if (!testDatabaseUrl || process.env.DATABASE_URL !== testDatabaseUrl) {
  throw new Error(
    'Run npm run test:e2e to provision a disposable database before starting Playwright.',
  )
}

const testHost = '127.0.0.1'
const testPort = 4173
const testOrigin = `http://${testHost}:${testPort}`
const upgradeTests = '**/recipe-upgrade.spec.ts'

export default defineConfig({
  testDir: './tests',
  use: { baseURL: testOrigin },
  projects: [
    {
      name: 'chromium',
      testIgnore: ['**/admin-*.spec.ts', upgradeTests],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin setup',
      testMatch: '**/admin.setup.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    // Verify the whole landing page before other tests start publishing recipes.
    {
      name: 'recipe upgrade',
      testMatch: upgradeTests,
      dependencies: ['admin setup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin',
      testMatch: '**/admin-*.spec.ts',
      dependencies: ['recipe upgrade'],
      use: { ...devices['Desktop Chrome'], storageState: adminStorageState },
    },
  ],
  webServer: {
    command: 'npm run build && npm start',
    url: testOrigin,
    env: {
      HOST: testHost,
      PORT: String(testPort),
      ORIGIN: testOrigin,
      BETTER_AUTH_URL: testOrigin,
    },
  },
})
