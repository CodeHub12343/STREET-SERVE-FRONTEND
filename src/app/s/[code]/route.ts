/**
 * `streetserves.com/s/CODE` — the short link a sharer posts.
 *
 * Forwards the visitor straight to the API's `GET /s/:code`, which records the click and redirects
 * them to the business page with `?ref=CODE`. The visitor's own browser makes that request, so the
 * click is counted against their real connection, not this server's.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { endpoints } from '@/lib/api/endpoints';

const CODE = /^[23456789A-HJ-NP-Z]{8}$/;

export function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (!CODE.test(code) || !api) return NextResponse.redirect(new URL('/', req.url), 302);
  const res = NextResponse.redirect(`${api.replace(/\/$/, '')}${endpoints.sharing.shortLink(code)}`, 302);
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  return res;
}
