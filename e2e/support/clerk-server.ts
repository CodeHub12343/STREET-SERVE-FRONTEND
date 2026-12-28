/** TEST ONLY. Stands in for `@clerk/nextjs/server` in the end-to-end build. See `./clerk.tsx`. */
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';

export function createRouteMatcher(patterns: string[]) {
  const res = patterns.map((p) => new RegExp(`^${p}$`));
  return (req: NextRequest) => res.some((r) => r.test(req.nextUrl.pathname));
}

type Auth = () => { userId: string | null; protect: () => Promise<void> };
class NeedsSignIn extends Error {}

export function clerkMiddleware(handler: (auth: Auth, req: NextRequest) => Promise<Response | void>) {
  return async (req: NextRequest, _event: NextFetchEvent) => {
    const userId = req.cookies.get('e2e_token') ? 'e2e' : null;
    const protect = async () => {
      if (!userId) throw new NeedsSignIn();
    };
    try {
      return (await handler(() => ({ userId, protect }), req)) ?? NextResponse.next();
    } catch (err) {
      if (err instanceof NeedsSignIn) return NextResponse.redirect(new URL('/sign-in', req.url));
      throw err;
    }
  };
}
