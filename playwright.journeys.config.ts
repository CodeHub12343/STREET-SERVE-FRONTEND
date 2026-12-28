import { defineConfig, devices } from '@playwright/test';

/**
 * Signed-in, end-to-end journeys: real pages, real API, real (in-memory) database.
 *
 *   1. backend repo:  npx tsx scripts/e2e-server.ts <this repo>/.e2e/personas.json
 *   2. this repo:     npm run e2e:app      (test-only sign-in, port 3100)
 *   3. this repo:     npm run e2e:journeys
 *
 * Phones first: the journeys run at phone size, where these pages are used.
 */
export default defineConfig({
  testDir: './e2e/journeys',
  // Each file is one story whose steps build on each other.
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  outputDir: './test-results/journeys',
  use: {
    ...devices['Pixel 5'],
    baseURL: 'http://localhost:3100',
    screenshot: 'only-on-failure',
    actionTimeout: 10_000,
  },
});
