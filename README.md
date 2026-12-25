# EasyShop

Online shop built with Next.js 16, React 19, TypeScript, Tailwind and MongoDB. English and German.

## Run locally
Docker Desktop must be running, with the compose services `app` and `mongodb` of this project started.

```powershell
.\scripts\local\Start-EasyShop.ps1 -OpenBrowser
```

The shop opens at http://127.0.0.1:3100. Add `-PromptPayPal` or `-PromptGoogle` to enter those credentials; see `docs/paypal-setup.md` and `docs/google-oauth-setup.md`. Without them the shop offers cash on delivery and email sign-in.

## Checks
```bash
npm run typecheck
npm run lint
npm test
```

Browser and integration tests place orders, so run them only against the isolated stack:

```bash
tests/e2e/support/start-isolated-stack.sh <image-tag> <container-prefix>
E2E_BASE_URL=http://127.0.0.1:3201 npx playwright test account-checkout responsive electronics
E2E_BASE_URL=http://127.0.0.1:3200 npx playwright test viewer-security new-features storefront easy-order checkout-options android
INTEGRATION_BASE_URL=http://127.0.0.1:3201 node --test tests/integration/live-auth.integration.mjs
```

Run the two browser groups one after the other: together they can use up the memory of a 16 GB PC.

## Products
`scripts/catalog/` holds the importers. They only show what would change unless `--apply` is given, never delete, and refuse cloud databases. Prices and stock are demonstration values.

## Pipeline
`Jenkinsfile` scans for secrets, audits, lints, tests, builds, scans the image and publishes to ACR. Infrastructure is in `infrastructure/terraform`, Kubernetes manifests in `kubernetes`.

Latest audit: `reports/audit-2026-12-23/README.md`
