import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isAuthenticated } from '@/lib/auth/utils';
import { safeRedirect } from '@/lib/auth/redirect';
import { contentSecurityPolicy } from '@/lib/security/csp';

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const matches = (route: string) =>
    pathname === route ||
    pathname.startsWith(`${route}/`);

  const protectedPage = [
    '/checkout',
    '/profile',
    '/admin',
  ].some(matches);

  const authPage =
    matches('/login') || matches('/register');

  const auth =
    protectedPage || authPage
      ? await isAuthenticated(request)
      : null;

  if (protectedPage && !auth) {
    const destination = new URL('/login', request.url);

    destination.searchParams.set(
      'redirect',
      pathname + request.nextUrl.search,
    );

    return NextResponse.redirect(destination);
  }

  if (authPage && auth) {
    return NextResponse.redirect(
      new URL(
        safeRedirect(
          request.nextUrl.searchParams.get('redirect'),
        ),
        request.url,
      ),
    );
  }

  if (matches('/admin') && auth?.role !== 'admin') {
    return NextResponse.redirect(
      new URL('/', request.url),
    );
  }

  const headers = new Headers(request.headers);

  headers.delete('x-user-id');
  headers.delete('x-user-role');

  // Next.js puts the nonce of this policy on its own scripts.
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = contentSecurityPolicy(nonce);

  headers.set('x-nonce', nonce);
  headers.set('content-security-policy', policy);

  const response = NextResponse.next({
    request: { headers },
  });

  response.headers.set('Content-Security-Policy', policy);

  return response;
}

export const config = {
  matcher: [
    // Every page; not the API, build assets or files such as images.
    '/((?!api/|_next/|.*\\.[a-z0-9]+$).*)',
  ],
};
