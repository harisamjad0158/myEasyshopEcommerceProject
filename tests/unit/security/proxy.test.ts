// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from '@/proxy';
import { contentSecurityPolicy } from '@/lib/security/csp';

const policyOf = async (path: string) =>
  (await proxy(new NextRequest(`http://localhost${path}`))).headers.get('content-security-policy') ?? '';

describe('Page security policy', () => {
  it('uses a new nonce per request and allows no inline or foreign scripts', async () => {
    const [first, second] = [await policyOf('/'), await policyOf('/')];
    expect(first).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic';/);
    expect(first).not.toBe(second);
    expect(first).toContain("frame-ancestors 'none'");
    expect(first).toContain("object-src 'none'");
    expect(contentSecurityPolicy('x', false)).not.toContain('unsafe-eval');
  });

  it('still sends anonymous visitors of protected pages to sign in', async () => {
    for (const path of ['/checkout', '/profile/orders', '/admin']) {
      const response = await proxy(new NextRequest(`http://localhost${path}`));
      expect(response.status).toBe(307);
      expect(response.headers.get('location')).toContain('/login?redirect=');
    }
  });

  it('drops identity headers a client tries to send', async () => {
    const response = await proxy(
      new NextRequest('http://localhost/', { headers: { 'x-user-role': 'admin', 'x-user-id': '1' } }),
    );
    expect(response.headers.get('x-middleware-override-headers')).not.toMatch(/x-user/);
  });

  it('runs for pages but not for files, assets or the API', () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);
    for (const path of ['/', '/shops/shoes', '/checkout', '/profile/orders']) expect(matcher.test(path), path).toBe(true);
    for (const path of ['/api/products', '/_next/static/a.js', '/lifestyle/a.webp']) expect(matcher.test(path), path).toBe(false);
  });
});
