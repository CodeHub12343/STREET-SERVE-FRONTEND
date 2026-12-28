'use client';

/**
 * TEST ONLY. Stands in for `@clerk/nextjs` in the end-to-end build (`E2E_AUTH=1`, see
 * next.config.mjs, which refuses it on Vercel). Signs in with a token from the throwaway backend
 * (`scripts/e2e-server.ts` in the backend repo), kept in a cookie so the middleware sees it too.
 */
import type { ReactNode } from 'react';

const COOKIE = 'e2e_token';

function readToken(): string | null {
  if (typeof document === 'undefined') return null;
  const hit = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`));
  return hit ? hit.slice(COOKIE.length + 1) : null;
}

const getToken = async () => readToken();
const signOut = async () => {
  document.cookie = `${COOKIE}=; path=/; max-age=0`;
};

export function useAuth() {
  return { isLoaded: true, isSignedIn: readToken() !== null, getToken, signOut };
}
export function ClerkProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
export function SignIn() {
  return <p data-testid="e2e-sign-in">Sign in</p>;
}
export function SignUp() {
  return <p data-testid="e2e-sign-up">Sign up</p>;
}
