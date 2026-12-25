// Stand-in for the PayPal sandbox REST API, for the isolated test network only.
// It answers as api-m.sandbox.paypal.com with a throwaway certificate and never
// contacts PayPal. Capture outcome depends on the amount:
//   119.98 (two demo accessories) -> declined (422), anything else -> completed.
import { createServer } from 'node:https';
import { readFileSync } from 'node:fs';

const dir = process.env.CERT_DIR ?? '/certs';
const orders = new Map();
let next = 1;

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

createServer(
  { key: readFileSync(`${dir}/key.pem`), cert: readFileSync(`${dir}/cert.pem`) },
  async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    console.log(req.method, req.url);

    if (req.url === '/v1/oauth2/token') {
      return send(res, 200, { access_token: 'fake-token', expires_in: 3600 });
    }
    if (req.headers.authorization !== 'Bearer fake-token') return send(res, 401, {});

    if (req.url === '/v2/checkout/orders') {
      const amount = JSON.parse(raw).purchase_units[0].amount;
      const id = `FAKE${Date.now()}${next++}`;
      orders.set(id, amount);
      return send(res, 201, {
        id,
        status: 'PAYER_ACTION_REQUIRED',
        links: [{ rel: 'payer-action', href: `https://www.sandbox.paypal.com/checkoutnow?token=${id}` }],
      });
    }
    const id = /^\/v2\/checkout\/orders\/([A-Z0-9]+)\/capture$/.exec(req.url)?.[1];
    const amount = orders.get(id);
    if (!amount) return send(res, 404, {});
    if (amount.value === '119.98') return send(res, 422, { name: 'UNPROCESSABLE_ENTITY' });
    return send(res, 201, {
      id,
      status: 'COMPLETED',
      purchase_units: [{ payments: { captures: [{ id: `CAP${id}`, status: 'COMPLETED', amount }] } }],
    });
  },
).listen(443, () => console.log('fake PayPal ready'));
