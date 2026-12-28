import { readFileSync } from 'node:fs';
import type { APIRequestContext, BrowserContext } from '@playwright/test';

export type Persona = 'admin' | 'vendor' | 'vendor2' | 'customer' | 'friend' | 'driver';
interface Saved {
  api: string;
  personas: Record<Persona, { token: string; userId: string; name: string; businessId?: string }>;
}

/** Written by the backend's `scripts/e2e-server.ts` when it starts. */
export const e2e = JSON.parse(readFileSync('.e2e/personas.json', 'utf8')) as Saved;

export async function signIn(context: BrowserContext, who: Persona) {
  await context.addCookies([
    { name: 'e2e_token', value: e2e.personas[who].token, url: 'http://localhost:3100' },
  ]);
}

/** Calls the API as a persona, for the steps another person would do on another screen. */
export async function api<T = unknown>(
  request: APIRequestContext,
  who: Persona | null,
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  data?: unknown,
): Promise<T> {
  const res = await request.fetch(`${e2e.api}${path}`, {
    method,
    headers: {
      ...(who ? { Authorization: `Bearer ${e2e.personas[who].token}` } : {}),
      'Idempotency-Key': `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    },
    ...(data === undefined ? {} : { data }),
  });
  const text = await res.text();
  if (!res.ok()) throw new Error(`${method} ${path} → ${res.status()} ${text}`);
  return (text ? (JSON.parse(text) as { data: T }).data : undefined) as T;
}
