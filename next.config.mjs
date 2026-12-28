import path from 'node:path';
import withSerwistInit from '@serwist/next';
import { assertNoDemoInProduction } from './config/demoGuard.mjs';

// Fail the build, not the public: demo data must never reach production (config/demoGuard.mjs).
assertNoDemoInProduction(process.env);

/**
 * StreetServes Next.js config.
 * - `compiler.styledComponents` enables the styled-components SWC transform (SSR display
 *   names + consistent class hashing) required by the App Router registry — see
 *   NEXTJS_ARCHITECTURE.md §4.1.
 * - Serwist (the PWA service worker) is wired but gated behind `ENABLE_PWA` so Milestone 0
 *   boots/builds without SW plumbing. It is fully enabled in Milestone 9 (PWA_IMPLEMENTATION.md).
 */

/**
 * End-to-end journeys sign in with a test token instead of Clerk (`npm run e2e:app`). The swap
 * would let anyone in, so it is refused anywhere but a developer's machine.
 */
const e2eAuth = process.env.E2E_AUTH === '1';
if (e2eAuth && (process.env.VERCEL || !/localhost/.test(process.env.NEXT_PUBLIC_API_URL ?? ''))) {
  throw new Error('E2E_AUTH is for local end-to-end tests only.');
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(e2eAuth
    ? {
        distDir: '.next-e2e',
        // `npm run typecheck` and `npm run lint` cover these; repeating them here takes minutes.
        typescript: { ignoreBuildErrors: true },
        eslint: { ignoreDuringBuilds: true },
        webpack(config) {
          config.resolve.alias['@clerk/nextjs/server$'] = path.resolve('e2e/support/clerk-server.ts');
          config.resolve.alias['@clerk/nextjs$'] = path.resolve('e2e/support/clerk.tsx');
          return config;
        },
      }
    : {}),
  compiler: {
    styledComponents: true,
  },
  images: {
    // Business covers/logos/menu/gallery + Mapbox assets. Remote hosts are added per env.
    remotePatterns: [
      { protocol: 'https', hostname: '**.r2.dev' },
      { protocol: 'https', hostname: '**.cloudflarestorage.com' },
      { protocol: 'https', hostname: 'api.mapbox.com' },
    ],
  },
  // The API, Socket.IO server and BullMQ workers live on the standalone backend
  // (NEXTJS_ARCHITECTURE.md §1) — nothing about them belongs in this config.
};

// PWA is on for production builds, off in dev (fast HMR). Force-off with ENABLE_PWA=false.
const pwaDisabled = process.env.NODE_ENV === 'development' || process.env.ENABLE_PWA === 'false';

const withSerwist = withSerwistInit({
  swSrc: 'src/app/sw.ts',
  swDest: 'public/sw.js',
  disable: pwaDisabled,
  reloadOnOnline: true,
});

export default withSerwist(nextConfig);
