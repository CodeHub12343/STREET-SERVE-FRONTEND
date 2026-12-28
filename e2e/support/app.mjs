/** Builds and serves the app for the signed-in journeys: test sign-in, test API, port 3100. */
import { spawnSync } from 'node:child_process';

const env = {
  ...process.env,
  E2E_AUTH: '1',
  ENABLE_PWA: 'false',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_e2e',
  NEXT_PUBLIC_API_URL: 'http://localhost:8090/api/v1',
  NEXT_PUBLIC_SOCKET_URL: 'http://localhost:8090',
  NEXT_PUBLIC_MAP_DEMO: 'false',
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: '',
  // The test API issues made-up client secrets, which Stripe's own form refuses.
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: '',
};
const next = (...args) =>
  spawnSync(process.execPath, ['node_modules/next/dist/bin/next', ...args], { stdio: 'inherit', env }).status;

if (!process.argv.includes('--serve-only')) {
  const status = next('build');
  if (status) process.exit(status);
}
process.exit(next('start', '-p', '3100') ?? 0);
