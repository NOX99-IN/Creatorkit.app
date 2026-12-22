# Changelog — CreatorKit 1.0

## Remediation & Hardening Pass (2026-12-22)
- **Fixed CRITICAL:** `src/lib/email.ts` STARTTLS plaintext socket leak (`client.sendData()` now writes through `this.socket`), mandatory STARTTLS on port 587, and 15s connect/TLS handshake timeouts.
- **Fixed CRITICAL:** `src/components/Settings.tsx` loaded Razorpay Checkout SDK (`checkout.razorpay.com/v1/checkout.js`) and wired `window.Razorpay` modal + `payment.failed` handler + post-action workspace refresh.
- **Fixed HIGH:** `src/app/api/billing/cancel/route.ts` and `src/lib/plans.ts` keep paid access active until billing-cycle end via `"cancelling"` status and `renewsAt` check.
- **Fixed HIGH:** `src/app/api/webhooks/razorpay/route.ts` resolves plan strictly from authoritative `sub.plan_id`, maps `subscription.updated` from `sub.status`, wraps idempotency insert + profile update inside `db.transaction()`, requires `subId`, and guards monotonic `current_end`.
- **Fixed HIGH:** `src/lib/server.ts` added `getClientIp()` (trusted proxy headers) and `getAppOrigin()` (validates `https://` `APP_URL` in production), forced `secure: true` cookies in prod, and rejected missing profiles (`!p`) in `requireUser()`.
- **Hardened:** `src/db/index.ts` explicit `pg.Pool` limits/timeouts/SSL; `src/app/api/media/route.ts` rate limit + Sharp timeout + `bigint` sum + `no-store`; `src/app/api/media/[id]/route.ts` MIME allowlist + `CORP: same-origin` + `sandbox`; `src/app/api/workspace/route.ts` rate limit + `no-store`; `src/app/api/session/route.ts` `try/finally` logout.
- **Fixed UI:** `src/components/Libraries.tsx` dynamic plan storage label (removed hardcoded `50 MB`); `src/components/admin/AdminDashboard.tsx` error state & failed-payment badge; `src/app/page.tsx` updated desktop FAQ copy.
- **Hardened Desktop:** `desktop/src/main.js` calls server logout before local session clear, restricts `open-external` to `https://` (or loopback), and strips `preload` from popup windows.
- **Added Docs:** `SECURITY_REMEDIATION_REPORT.md`, `FINAL_AUDIT_REPORT.md`, `ENVIRONMENT_SETUP.md`, `DEPLOYMENT_GUIDE.md`, `PRODUCTION_CHECKLIST.md`, `TEST_RESULTS.md`, `CHANGELOG.md`.

## Earlier 1.0 Launch Milestones (2026-12-22)
- Separated public website (`/`, `/features`, `/pricing`, `/download`, `/privacy`, `/terms`, `/refund`, `/contact`) from workspace (`/app`, `/app/[section]`, `noindex`).
- Added 3-plan pricing model (Free ₹0, Starter ₹49/mo, Pro ₹299/mo), `/api/export`, `/forgot-password`, `/reset-password`, protected `/admin` panel, PWA manifest/icons/SW, Tauri v2 scaffold, and Electron NSIS Windows installer (`dist/CreatorKit-Setup.exe`, unsigned).
- Connected live Supabase PostgreSQL IPv4 Session Pooler, applied `drizzle/0000_boring_cargill.sql` (17 RLS tables), and ran `scripts/secure-database.ts`.
