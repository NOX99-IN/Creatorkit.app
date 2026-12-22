# CreatorKit 1.0 — Security Remediation Report

**Date:** December 22, 2026  
**Baseline Audit:** `CreatorKit_Complete_Technical_Security_Audit.pdf` (58 / 100, 44 findings)

## Critical Vulnerabilities Fixed

### 1. SMTP STARTTLS Plaintext Socket Leak (`src/lib/email.ts`)
- **Severity:** CRITICAL
- **Root Cause:** After `client.upgradeToTls()` replaced `this.socket`, `sendViaSmtp()` called `socket.write(...)` on the original unencrypted `net.Socket` reference created prior to TLS negotiation.
- **Fix:** Added `SmtpClient.sendData(payload)` writing strictly to `this.socket` and replaced the raw `socket.write()` call.
- **Additional Hardening:** Made `STARTTLS` mandatory on non-465 ports (fails closed unless explicit dev-only loopback opt-in `SMTP_ALLOW_INSECURE_LOOPBACK=true` is set in non-production) and added explicit 15s TCP connect and TLS handshake timeouts that destroy the socket on failure.
- **Status:** `FIXED — PENDING EXTERNAL TEST` (live SMTP provider credentials not yet configured).

### 2. Unwired Razorpay Checkout Modal (`src/components/Settings.tsx`)
- **Severity:** CRITICAL
- **Root Cause:** `subscribe()` called `POST /api/billing/subscribe`, ignored `keyId`, `email`, and `name`, and displayed a toast without loading `checkout.razorpay.com/v1/checkout.js` or invoking `window.Razorpay`.
- **Fix:** Implemented `loadRazorpaySdk()` and full `window.Razorpay` modal initialization (prefill, theme, `handler`, `modal.ondismiss`, `payment.failed` listener, and post-action workspace refresh). Plans still activate **only** via verified server-side webhooks.
- **Status:** `FIXED — PENDING EXTERNAL TEST` (Razorpay Test Mode keys & plan IDs not yet configured).

## High & Medium Fixes Completed

| Finding | Files Modified | Fix Summary |
| --- | --- | --- |
| Cancel immediately strips paid tier | `src/lib/plans.ts`, `src/app/api/billing/cancel/route.ts` | Sets `planStatus: "cancelling"`; `isPlanActive()` keeps access active until `planRenewsAt` passes or Razorpay sends terminal webhook. |
| `subscription.updated` forces `"active"` | `src/app/api/webhooks/razorpay/route.ts` | Derives `planStatus` from `sub.status` and downgrades terminal statuses (`cancelled`/`completed`/`expired`). |
| Webhook trusts `notes` over `sub.plan_id` | `src/app/api/webhooks/razorpay/route.ts` | Resolves plan tier strictly from authoritative `sub.plan_id` first; rejects unrecognized `plan_id` values instead of trusting `notes`. |
| Non-transactional webhook insert & null `subId` | `src/app/api/webhooks/razorpay/route.ts` | Wrapped `paymentEvents` insert + `profiles` update inside one `db.transaction()`; required `subId`; guarded monotonic `current_end`. |
| Spoofable `x-forwarded-for` rate limits | `src/lib/server.ts`, `session/route.ts`, `reset/route.ts`, `contact/route.ts` | Added `getClientIp()` preferring platform headers (`x-vercel-forwarded-for`, `cf-connecting-ip`, `x-real-ip`) or rightmost proxy hop. |
| Unvalidated `APP_URL` fallback | `src/lib/server.ts`, `reset/route.ts`, `auth/callback/route.ts` | Added `getAppOrigin()` requiring valid `https://` `APP_URL` in production (never trusts arbitrary `Host` headers). |
| Conditional missing `Secure` cookie flag | `src/lib/server.ts` | Forced `secure: true` in production except localhost/loopback. |
| Missing `!p` check in `requireUser()` | `src/lib/server.ts` | Rejects deleted/missing profiles with `401`. |
| Logout blocked by remote Supabase error | `src/app/api/session/route.ts` | Wrapped `supabase.auth.signOut()` in `try/finally` so local cookie/session revocation always completes. |
| Bare `pg.Pool` (no SSL/limits/timeouts) | `src/db/index.ts` | Added `max`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 10000`, `statement_timeout: 15000`, and SSL for remote hosts. |
| Media upload DoS & unvalidated read MIME | `src/app/api/media/route.ts`, `src/app/api/media/[id]/route.ts` | Added rate limit (`30/15m`), `NaN`-safe content-length check, Sharp `.timeout({ seconds: 10 })`, `bigint` sum, `no-store`, MIME allowlist, `CORP: same-origin`, `sandbox` CSP. |
| Workspace mutation rate limit & `no-store` | `src/app/api/workspace/route.ts` | Added `rateLimit("workspace:<id>", 120, 5)` and `Cache-Control: private, no-store`. |
| Hardcoded `50 MB` quota label | `src/components/Libraries.tsx` | Reads real `effectiveLimits(plan, planStatus, planRenewsAt).storageLabel`. |
| Admin Dashboard loading/badge defects | `src/components/admin/AdminDashboard.tsx` | Fixed error state hidden behind loading message; red badge for `failed` payment events. |
| Stale landing FAQ | `src/app/page.tsx` | Updated FAQ copy to accurately describe Electron Windows installer (unsigned) vs macOS Coming soon. |
| Desktop session logout, external URL & popup preload | `desktop/src/main.js` | `clearAppSession()` calls server logout first; `open-external` restricted to `https://` (or loopback); popup `preload: undefined`. |

## Remaining Risks & External Blockers
- Live SMTP, Razorpay Test Mode, and Supabase Auth recovery callback (`?type=recovery`) still require real credentials and end-to-end tests.
- Windows installer (`dist/CreatorKit-Setup.exe`) remains **unsigned** pending an Authenticode code-signing certificate.
- Missing original `public/fonts/*.ttf` and `public/images/*.jpg` assets require owner-supplied files or Google Fonts / generated WebP replacements.
- Media remains stored as base64 in PostgreSQL (acceptable for MVP; migrate to S3/R2/Supabase Storage at scale).
- `pg` uses `ssl: { rejectUnauthorized: false }` for remote pooler compatibility; consider pinning the Supabase CA certificate in production (`rejectUnauthorized: true`).
