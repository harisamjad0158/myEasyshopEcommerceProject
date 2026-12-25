# Google sign-in: Google Cloud setup (local)

This guide is for the person who owns the Google Cloud project. EasyShop's code is ready. Google sign-in stays **disabled** until the two credentials below are supplied to the running container. Until then the login and register pages show a disabled "Continue with Google" button with a "not configured" note. Nothing is simulated.

## 1. Create the OAuth client

1. Open the Google Cloud console and select (or create) a project for EasyShop.
2. **Google Auth Platform → Branding**:
   - App name: `EasyShop`
   - User support email and developer contact: your own address.
   - Logo optional: `public/brand/icon-512.png` is original EasyShop artwork.
3. **Audience**:
   - User type **External**, publishing status **Testing**.
   - Add every Google account that will test sign-in under **Test users**. Accounts not listed are refused by Google while the app is in Testing.
4. **Data access**: add only the scopes `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. EasyShop requests exactly `openid email profile` and no sensitive scopes.
5. **Clients → Create client** (console link: `https://console.developers.google.com/auth/clients`):
   - Application type: **Web application**
   - Name: `EasyShop local`
   - Authorized JavaScript origins: `http://127.0.0.1:3100`
   - Authorized redirect URIs: **`http://127.0.0.1:3100/api/auth/google/callback`** (exactly this: scheme, port, path, no trailing slash).
6. Copy the **Client ID** and **Client secret**. Do not paste them into chat, tickets, screenshots or Git.

Google requires HTTPS redirect URIs and disallows raw IP hosts, but localhost addresses, including localhost IPs, are exempt from both rules. If the console nevertheless rejects `127.0.0.1`:
- Register `http://localhost:3100/api/auth/google/callback` instead.
- Set `GOOGLE_REDIRECT_URI` to that value and open the shop at `http://localhost:3100`. The browser origin must match, because the flow cookie is host-bound.

## 2. Supply the credentials (never commit them)

| Variable | Value |
|---|---|
| `GOOGLE_CLIENT_ID` | the Client ID (`...apps.googleusercontent.com`) |
| `GOOGLE_CLIENT_SECRET` | the Client secret |
| `GOOGLE_REDIRECT_URI` | `http://127.0.0.1:3100/api/auth/google/callback` |

Local options:
- **Start script (recommended):**
  ```powershell
  .\scripts\local\Start-EasyShop.ps1 -PromptGoogle
  ```
  The script prompts for the ID and the secret, reading the secret as a SecureString. It passes them to `docker run` by name only (`-e GOOGLE_CLIENT_ID`), so the values never appear on the command line, in logs or in the image. It clears them from the session when it finishes. Setting `$env:GOOGLE_CLIENT_ID` and `$env:GOOGLE_CLIENT_SECRET` beforehand works too.
- **`.env.local`** (git-ignored and excluded from the Docker build context) for `npm run dev`.

`.env.example` contains placeholders only. The secret is read only on the server, in `src/lib/auth/google.ts`. It is never sent to the browser: no `NEXT_PUBLIC_` prefix.

## 3. Verify

1. `curl http://127.0.0.1:3100/api/auth/google/status` should return `{"enabled":true}`.
2. Open `http://127.0.0.1:3100/login` and choose **Continue with Google**. Sign in with a test user.
3. Expected result: redirected back signed in, with your Google avatar in the header. Then on `/profile`:
   - The sign-in method shows **Google linked**.
   - The account role is `user`.
4. Negative checks:
   - Sign in with a Google address that already has an EasyShop password account. Expected: you are asked to sign in with the password and link Google from the profile. There is no silent merge.
   - An admin account cannot use Google sign-in.

## 4. Production (Azure Key Vault): guidance only

- Store `google-client-id` and `google-client-secret` as Key Vault secrets. Expose them to the pod through the existing Secrets Store CSI driver / `SecretProviderClass` as env vars `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, the same way as `JWT_SECRET`.
- Create a separate OAuth client for production with an **HTTPS** redirect URI on the real domain, and set `GOOGLE_REDIRECT_URI` accordingly. Cookies are `Secure` automatically when `NODE_ENV=production`.
- Rotate the secret in the console, then update Key Vault. No rebuild is needed.
- If the production domain has subdomains that other parties control, rename the flow cookie to `__Host-es_google_oauth` with `Path=/`. This stops a sibling subdomain from planting a flow cookie (login CSRF). It is not done by default because `__Host-` requires `Path=/` and HTTPS, while the cookie is currently scoped to `/api/auth/google` and local runs use HTTP.
- Publish the consent screen (Audience → Publish app) before opening sign-in to the public.

## Security design (summary)

- Authorization-code flow with PKCE (S256), `state` and `nonce`.
- Flow data is kept in an encrypted, httpOnly, 10-minute cookie scoped to `/api/auth/google`.
- The ID token is verified server-side against Google's JWKS:
  - issuer, audience, `azp`, expiry and nonce
  - `email_verified` must be true.
- Accounts are keyed on Google `sub`, never on email.
- An existing email/password account is linked only from a signed-in session (POST with an Origin check).
- Google sign-in can never create or log in an admin.
- A fresh session cookie is issued after every login, which prevents session fixation.
- Redirects are restricted to same-site paths.
