# PayPal payments

Checkout offers two payment methods:

- **Cash on delivery**: always available.
- **PayPal**: offered only when the server has PayPal REST credentials. Without them the option is
  shown greyed out with "PayPal is not available on this server yet".

## Enable PayPal (sandbox)

1. Sign in at <https://developer.paypal.com>, open **Apps & Credentials**, choose **Sandbox** and
   create a REST app. Copy its **Client ID** and **Secret**.
2. Start the local container with the credentials (the secret is read without echo and never
   written to disk or logs):

   ```powershell
   .\scripts\local\Start-EasyShop.ps1 -PromptPayPal
   ```

   or set `$env:PAYPAL_CLIENT_ID`, `$env:PAYPAL_CLIENT_SECRET` (and optionally
   `$env:PAYPAL_ENVIRONMENT=sandbox|live`) before running the script.
3. Pay with a sandbox **personal** account (Developer Dashboard > Sandbox accounts).

`PAYPAL_ENVIRONMENT` defaults to `sandbox`; only the exact value `live` uses real money.

## How the flow works

1. The browser places the order with `paymentMethod: "paypal"`. The server prices it, reserves
   stock and stores it as `status: pending`, `paymentStatus: pending`.
2. `POST /api/payments/paypal/create` creates a PayPal order (Orders v2, intent `CAPTURE`) for the
   server-side total in USD and returns the paypal.com approval URL. The browser follows it only if
   it is an https `paypal.com` URL. The browser cart is kept until payment is confirmed.
3. PayPal returns the buyer to `/api/payments/paypal/return?order=<id>`. The server captures the
   payment and marks the order `paid` / `processing` only if the capture is `COMPLETED` for exactly
   the order total and currency.
4. If the buyer cancels on PayPal (`/api/payments/paypal/cancel`) or PayPal refuses the capture,
   the order is cancelled and its stock released.

Safety rules in the code:

- Credentials stay on the server; `/api/payments/paypal/status` returns only `enabled` and the
  environment name.
- Create and capture send a `PayPal-Request-Id`, so retries never create a second PayPal order or
  a second capture.
- The PayPal order id comes from our database, never from query parameters.
- A network error, timeout or PayPal 5xx during capture leaves the order pending (`?payment=retry`)
  instead of cancelling it, because the payment may have gone through.
- A completed capture with the wrong amount is never marked paid: the order is flagged
  (`paymentStatus: failed`, `?payment=review`) for a manual check.

## Known limitations

- No PayPal webhook yet. If a buyer closes the browser on PayPal without paying or cancelling, the
  order stays pending and its stock stays reserved until it is cancelled from the order history.
- Orders flagged for review need a manual refund or fix in the PayPal dashboard.
- Prices are charged in USD.
