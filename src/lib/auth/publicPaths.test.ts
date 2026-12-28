import { describe, expect, it } from 'vitest';
import { isPublicCustomerPath } from './publicPaths';

describe('customer paths open to signed-out visitors', () => {
  it.each(['/map', '/map/list', '/business/65a1b2c3d4e5f6a7b8c9d0e1', '/business/abc/reviews'])(
    '%s is public',
    (p) => expect(isPublicCustomerPath(p)).toBe(true),
  );
  it.each([
    '/business/abc/order',
    '/business/abc/book',
    '/business/abc/wave',
    '/business/abc/gift',
    '/business/abc/spot-me',
    '/orders',
    '/profile',
    '/businessX',
  ])('%s still needs sign-in', (p) => expect(isPublicCustomerPath(p)).toBe(false));
});
