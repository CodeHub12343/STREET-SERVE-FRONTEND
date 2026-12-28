#!/usr/bin/env node
/**
 * Fails when a production build contains the demo fixtures.
 *
 * Demo mode (`NEXT_PUBLIC_MAP_DEMO=true`) fills the app with sample businesses, menus, messages and
 * orders. A non-demo build gates them behind an inline env check that the minifier folds away (see
 * `src/lib/demo.ts`). This script proves it did: it scans the built client chunks for strings that
 * exist ONLY in the fixtures. A hit means a fixture is reachable from production code — usually a
 * new call site that used the cross-module `isMapDemo` constant, which cannot be folded, around a
 * literal — and the deploy should stop before sample data can reach a real user.
 *
 * Skipped for a demo build, where the fixtures are the point.
 *
 * The sentinels are chosen to appear nowhere but the fixtures: not placeholder text, not stories.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SENTINELS = [
  'Bean Bus',
  'Wok This Way',
  'Fix-It Mobile',
  'Soy Candles (12-pack)',
  'Taco Loco accepted your wave',
  'Birria Tacos + Elote',
  'K7RQ2MNX',
];

if (process.env.NEXT_PUBLIC_MAP_DEMO === 'true') {
  console.log('Demo build — fixture check skipped.');
  process.exit(0);
}

const root = join(process.cwd(), '.next', 'static');
if (!existsSync(root)) {
  console.error('No .next/static — run `next build` first.');
  process.exit(1);
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith('.js')) out.push(full);
  }
  return out;
}

const hits = [];
for (const file of walk(root)) {
  const src = readFileSync(file, 'utf8');
  for (const s of SENTINELS) if (src.includes(s)) hits.push(`${s}  →  ${file.slice(root.length + 1)}`);
}

if (hits.length) {
  console.error('✖ Demo fixtures found in a production build:\n  ' + hits.join('\n  '));
  process.exit(1);
}
console.log(`✓ No demo fixtures in the production bundle (${SENTINELS.length} sentinels checked).`);
