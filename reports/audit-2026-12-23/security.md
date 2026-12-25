# Security audit

Scope: source, dependencies, the running container and the infrastructure files. Tests ran only against the isolated local stack. Nothing in Azure was contacted or changed.

## Fixed

| Finding | Severity | Fix |
|---|---|---|
| No Content-Security-Policy | Medium | Policy with a new nonce per request; inline and foreign scripts are blocked (`src/lib/security/csp.ts`, `src/proxy.ts`) |
| No clickjacking, MIME sniffing, referrer, permissions or HSTS headers | Medium | Added for all responses (`next.config.js`) |
| Unlimited password guessing on login | Medium | 10 failures per account and address, 100 per address, in 15 minutes; then HTTP 429 (`src/lib/auth/login-limiter.ts`) |

## Checked, no problem found

| Check | Result |
|---|---|
| `npm audit` | 0 vulnerabilities |
| Gitleaks over the Git history (9 commits) and the current `src`, `scripts`, `tests` and `reports` folders | No leaks |
| Session cookie | HttpOnly, Secure, SameSite=Lax |
| NoSQL operators in login | Rejected (400) |
| Orders and product changes without a session | Rejected (401) |
| Order of another customer | Not found (404) |
| Registering with `role: admin` | Role ignored |
| HTML in the search address | Shown as text |
| Open redirect after login | Covered by unit tests |
| Database | Refuses anonymous reads; no published port |
| App container | User 1001, read-only file system, all capabilities dropped, memory and CPU limits |

## Open

| Finding | Severity | Impact and recommendation |
|---|---|---|
| CVE-2026-146838 in `libc6` of the base image | High | No fixed version is published. Rebuild when the base image is updated. **The Trivy stage in the Jenkinsfile fails on any HIGH finding, so the pipeline will stop here until then.** The gate was not weakened. |
| 28 medium and 12 low findings in the image | Medium/Low | Same base image; recheck with every rebuild |
| Key Vault without a network rule (`modules/key-vault/main.tf`) | Critical (Trivy) | Restrict to known networks. Not changed: Terraform changes were ruled out. |
| Terraform state storage open to all networks (`bootstrap/main.tf`) | Critical (Trivy) | Same |
| `Dockerfile.mongodb` ends as root | High (Trivy) | The local database container is configured to start as root. Run it as the `mongodb` user after checking volume ownership. |
| Login limiter counts in memory | Low | Each replica counts separately and a restart clears it. Use a shared store or the ingress when several replicas run. |
| No limit on registration | Low | Add one at the ingress before going public |
| `style-src 'unsafe-inline'` | Low | Needed by the image and animation components |

Not run because the tools are not installed: Semgrep, SonarQube, OWASP ZAP.
