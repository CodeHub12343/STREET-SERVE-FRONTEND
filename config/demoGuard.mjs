/**
 * Production demo-mode guard.
 *
 * `NEXT_PUBLIC_MAP_DEMO=true` swaps the live API for the sample dataset in `src/lib/demo.ts` —
 * invented businesses, distances, queue lengths and discounts — and turns sponsor payments off.
 * It is inlined at build time, so a production build made with it on serves fiction to the
 * public. That happened: streetserves.com showed "Wok This Way, 86 km, 6 in line" to the client.
 *
 * The guard runs when next.config is evaluated, so a production build with demo on FAILS instead of
 * deploying. "Production" means Vercel's production environment (`VERCEL_ENV=production`), or
 * `DEPLOY_ENV=production` for any other host. Preview deployments and local builds may still run
 * the demo — that is what it is for.
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ demo: boolean, production: boolean }}
 */
export function assertNoDemoInProduction(env) {
  const demo = env.NEXT_PUBLIC_MAP_DEMO === 'true';
  const production = env.VERCEL_ENV === 'production' || env.DEPLOY_ENV === 'production';
  if (demo && production) {
    throw new Error(
      'NEXT_PUBLIC_MAP_DEMO=true in a production build. Demo mode shows sample businesses as if ' +
        'they were real and disables sponsor payments. Set NEXT_PUBLIC_MAP_DEMO=false (or remove ' +
        'it) in the production environment and rebuild.',
    );
  }
  return { demo, production };
}
