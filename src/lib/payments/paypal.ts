/**
 * PayPal Checkout (Orders v2), server side only.
 *
 * Flow: our order is created first (server prices, stock reserved) ->
 * createPayPalOrder() for exactly that total -> buyer approves on paypal.com
 * -> capturePayPalOrder() -> verifyCapture() checks status, amount and
 * currency before the order is marked paid. Nothing here trusts the browser.
 *
 * Configuration (never exposed to the client):
 *   PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENVIRONMENT=sandbox|live
 * Without both credentials PayPal is disabled.
 */

export const PAYPAL_CURRENCY = 'USD';
export const PAYPAL_METHOD = 'paypal';
const REQUEST_TIMEOUT_MS = 10_000;

const BASE_URLS = {
  sandbox: 'https://api-m.sandbox.paypal.com',
  live: 'https://api-m.paypal.com',
} as const;

export type PayPalEnvironment = keyof typeof BASE_URLS;

export type PayPalConfig = {
  clientId: string;
  clientSecret: string;
  environment: PayPalEnvironment;
  baseUrl: string;
};

export class PayPalError extends Error {
  constructor(
    public readonly code:
      | 'paypal_not_configured'
      | 'paypal_auth_failed'
      | 'paypal_request_failed'
      | 'paypal_no_approval_link'
      | 'paypal_capture_failed',
    public readonly status = 502,
  ) {
    super(code);
    this.name = 'PayPalError';
  }
}

export function getPayPalConfig(env: NodeJS.ProcessEnv = process.env): PayPalConfig | null {
  const clientId = env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  const requested = (env.PAYPAL_ENVIRONMENT ?? 'sandbox').trim().toLowerCase();
  // Anything other than an explicit "live" stays in the sandbox.
  const environment: PayPalEnvironment = requested === 'live' ? 'live' : 'sandbox';
  return { clientId, clientSecret, environment, baseUrl: BASE_URLS[environment] };
}

/** Amount as PayPal expects it for USD: a string with exactly two decimals. */
export function toPayPalAmount(total: number): string {
  if (!Number.isFinite(total) || total <= 0) throw new PayPalError('paypal_request_failed', 400);
  return (Math.round(total * 100) / 100).toFixed(2);
}

/** Only absolute https links on paypal.com (or a subdomain) are followed. */
export function isPayPalUrl(href: string): boolean {
  try {
    const url = new URL(href);
    return (
      url.protocol === 'https:' &&
      (url.hostname === 'paypal.com' || url.hostname.endsWith('.paypal.com'))
    );
  } catch {
    return false;
  }
}

type FetchLike = typeof fetch;

async function timedFetch(fetchImpl: FetchLike, url: string, init: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

let cachedToken: { key: string; token: string; expiresAt: number } | null = null;

/** Test hook: forget the cached access token. */
export function resetPayPalTokenCache() {
  cachedToken = null;
}

export async function getAccessToken(config: PayPalConfig, fetchImpl: FetchLike = fetch): Promise<string> {
  const key = `${config.environment}:${config.clientId}`;
  if (cachedToken && cachedToken.key === key && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token;
  }
  let response: Response;
  try {
    response = await timedFetch(fetchImpl, `${config.baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: 'grant_type=client_credentials',
    });
  } catch {
    throw new PayPalError('paypal_auth_failed');
  }
  if (!response.ok) throw new PayPalError('paypal_auth_failed');
  const data = (await response.json().catch(() => null)) as { access_token?: unknown; expires_in?: unknown } | null;
  if (!data || typeof data.access_token !== 'string' || !data.access_token) {
    throw new PayPalError('paypal_auth_failed');
  }
  const lifetime = typeof data.expires_in === 'number' && data.expires_in > 0 ? data.expires_in : 300;
  // Refresh a minute early.
  cachedToken = { key, token: data.access_token, expiresAt: Date.now() + Math.max(lifetime - 60, 30) * 1000 };
  return data.access_token;
}

async function paypalRequest(
  config: PayPalConfig,
  path: string,
  init: { method: 'POST' | 'GET'; body?: unknown; requestId?: string },
  fetchImpl: FetchLike,
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const token = await getAccessToken(config, fetchImpl);
  let response: Response;
  try {
    response = await timedFetch(fetchImpl, `${config.baseUrl}${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Prefer: 'return=representation',
        ...(init.requestId ? { 'PayPal-Request-Id': init.requestId } : {}),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
  } catch {
    throw new PayPalError('paypal_request_failed');
  }
  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  return { ok: response.ok, status: response.status, data };
}

export type CreatePayPalOrderInput = {
  orderId: string;
  total: number;
  returnUrl: string;
  cancelUrl: string;
};

export function buildCreateOrderBody(input: CreatePayPalOrderInput) {
  return {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: input.orderId,
        custom_id: input.orderId,
        description: `EasyShop order ${input.orderId}`,
        amount: { currency_code: PAYPAL_CURRENCY, value: toPayPalAmount(input.total) },
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          brand_name: 'EasyShop',
          user_action: 'PAY_NOW',
          shipping_preference: 'NO_SHIPPING',
          return_url: input.returnUrl,
          cancel_url: input.cancelUrl,
        },
      },
    },
  };
}

/** Creates the PayPal order and returns its id and the buyer approval URL. */
export async function createPayPalOrder(
  config: PayPalConfig,
  input: CreatePayPalOrderInput,
  fetchImpl: FetchLike = fetch,
): Promise<{ paypalOrderId: string; approveUrl: string }> {
  const result = await paypalRequest(
    config,
    '/v2/checkout/orders',
    // Same request id for the same EasyShop order: PayPal returns the existing
    // PayPal order instead of creating a second one.
    { method: 'POST', body: buildCreateOrderBody(input), requestId: `easyshop-create-${input.orderId}` },
    fetchImpl,
  );
  if (!result.ok || !result.data) throw new PayPalError('paypal_request_failed');
  const id = result.data.id;
  const links = Array.isArray(result.data.links) ? (result.data.links as { rel?: unknown; href?: unknown }[]) : [];
  const link = links.find((l) => (l.rel === 'payer-action' || l.rel === 'approve') && typeof l.href === 'string');
  if (typeof id !== 'string' || !/^[A-Z0-9]{1,36}$/.test(id)) throw new PayPalError('paypal_request_failed');
  if (!link || !isPayPalUrl(link.href as string)) throw new PayPalError('paypal_no_approval_link');
  return { paypalOrderId: id, approveUrl: link.href as string };
}

export type PayPalCapture = {
  orderStatus: string | null;
  captureId: string | null;
  captureStatus: string | null;
  currency: string | null;
  value: string | null;
};

export function readCapture(data: Record<string, unknown> | null): PayPalCapture {
  const units = Array.isArray(data?.purchase_units) ? (data!.purchase_units as Record<string, unknown>[]) : [];
  const payments = (units[0]?.payments ?? null) as { captures?: unknown } | null;
  const captures = Array.isArray(payments?.captures) ? (payments!.captures as Record<string, unknown>[]) : [];
  const capture = captures[0] ?? null;
  const amount = (capture?.amount ?? null) as { currency_code?: unknown; value?: unknown } | null;
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  return {
    orderStatus: str(data?.status),
    captureId: str(capture?.id),
    captureStatus: str(capture?.status),
    currency: str(amount?.currency_code),
    value: str(amount?.value),
  };
}

/** A capture counts as payment only if it completed for exactly the order total. */
export function verifyCapture(capture: PayPalCapture, expectedTotal: number): boolean {
  return (
    capture.captureStatus === 'COMPLETED' &&
    capture.captureId !== null &&
    capture.currency === PAYPAL_CURRENCY &&
    capture.value !== null &&
    capture.value === toPayPalAmount(expectedTotal)
  );
}

export async function capturePayPalOrder(
  config: PayPalConfig,
  paypalOrderId: string,
  orderId: string,
  fetchImpl: FetchLike = fetch,
): Promise<PayPalCapture> {
  if (!/^[A-Z0-9]{1,36}$/.test(paypalOrderId)) throw new PayPalError('paypal_capture_failed', 400);
  const result = await paypalRequest(
    config,
    `/v2/checkout/orders/${paypalOrderId}/capture`,
    { method: 'POST', body: {}, requestId: `easyshop-capture-${orderId}` },
    fetchImpl,
  );
  if (!result.ok) {
    // 400/404/422 are definite refusals (not approved, declined, unknown order).
    // 401/403/429/5xx say nothing about whether money moved: treat as retryable.
    if (result.status === 400 || result.status === 404 || result.status === 422) {
      throw new PayPalError('paypal_capture_failed');
    }
    if (result.status === 401) resetPayPalTokenCache();
    throw new PayPalError('paypal_request_failed');
  }
  return readCapture(result.data);
}

/** Absolute app URL for PayPal redirects, from configuration (never the Host header). */
export function appBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.APP_URL || env.NEXTAUTH_URL || 'http://127.0.0.1:3100';
  return new URL(raw).origin;
}
