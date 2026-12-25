# Audit 2026-12-23

Image `easyshop-azure:1.0.5-phasec-rc9` (`sha256:4a6be6f313ef…`), local Docker, http://127.0.0.1:3100

| Verification | Before (rc8) | After (rc9) | Status |
|---|---|---|---|
| Application startup | Running | Healthy about 4 s after start | PASS |
| Compilation errors | 0 | 0 | PASS |
| ESLint errors | 0 | 0 | PASS |
| TypeScript errors | 0 | 0 | PASS |
| Unit tests | 1059/1059 | 1072/1072 | PASS |
| Integration tests | Not run | 39/39 | PASS |
| E2E tests | 106 passing (some only on rerun) | 115/115 | PASS |
| npm vulnerabilities | 0 | 0 | PASS |
| Image vulnerabilities (HIGH/CRITICAL) | 1 | 1, no fix published | **FAIL** |
| Infrastructure findings (HIGH/CRITICAL) | 3 | 3, documented | **FAIL** |
| Product images | 83 official photos | 96 official photos; 90 illustrations remain | PARTIAL |
| Product zoom | None | Buttons, wheel, click, pinch, drag, keys | PASS |
| Responsive design (360-1920 px) | Verified | Verified | PASS |
| Performance | See performance.md | JavaScript 6-7 % smaller; blocking time unchanged | PARTIAL |
| Docker execution | Verified | Verified | PASS |
| Jenkins, ACR, AKS, Argo CD | Not run | Not run (approval needed) | **NOT VERIFIED** |

## Files
- `changes.md`: errors, fixes, design and photo decisions
- `security.md`: audit and open findings
- `performance.md`, `performance-*.json`
- `product-image-sources.csv`
- `unit-lint-typecheck.txt`, `integration-*.txt`, `e2e-group-*.txt`
- `screenshots/before`, `screenshots/after`: six widths from 360 to 1920 px. The "after" pictures were taken just before a last background fix behind product photos.

## Limits
- Klarna is not built and PayPal has no keys, but the home page mentions both. Only cash on delivery works.
- Prices and stock are demonstration values.
- Google sign-in needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (docs/google-oauth-setup.md).
- `docs/FINAL-PROJECT-STATUS.md` says the Jenkins VM was never deployed and that the Azure clean-up was requested, so the pipeline could only be read, not run.
- Phone tests use Chrome's device emulation, not a real phone.
