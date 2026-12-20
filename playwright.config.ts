import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';

const testDatabaseUrl = process.env.DISHER_E2E_DATABASE_URL;
if (!testDatabaseUrl || process.env.DATABASE_URL !== testDatabaseUrl) {
  throw new Error('Run npm run test:e2e to provision a disposable database before starting Playwright.');
}

const testHost = '127.0.0.1';
const testPort = 4173;
const testOrigin = `http://${testHost}:${testPort}`;

export default defineConfig({
  testDir: './tests',
  use: { baseURL: testOrigin },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm start',
    url: testOrigin,
    env: {
      HOST: testHost,
      PORT: String(testPort),
      ORIGIN: testOrigin,
      BETTER_AUTH_URL: testOrigin
    }
  }
});
