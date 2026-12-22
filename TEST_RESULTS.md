# CreatorKit 1.0 — Test Results

**Updated:** December 22, 2026

| Test / Command | Status | Exact Result |
| --- | --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit 0 — 0 errors (re-run verified after `renewsAt` forwarding fix) |
| `npm run lint` (`eslint .`) | **PASS** | Exit 0 — 0 errors, 4 warnings (`@next/next/no-img-element`) |
| `node scripts/unit-tests.ts` | **PASS** | Exit 0 — 5 suites, 22/22 passed, 0 failed, 0 skipped |
| `npx next build --webpack` | **PASS** | Exit 0 — compiled 11.1s, TS 9.1s, 19/19 static pages, 37 routes |
| `npm audit --omit=dev` (root) | **PASS** | Exit 0 — 0 vulnerabilities (54 prod deps) |
| `npm --prefix desktop audit --omit=dev` | **PASS** | Exit 0 — 0 vulnerabilities |
| Live Supabase Integration (`verify-db.mjs` + `test-live-integration.mjs`) | **PASS** | 17/17 RLS tables, `creatorkit_member` column lock, `404` cross-user delete block, `403` free export gate, `403` non-admin block, SQL `42501` escalation block, cleanup complete |
| Desktop launch smoke test (`dist/win-unpacked/CreatorKit.exe`) | **PASS** | Previous build launched live outside sandbox (`CreatorKit — Plan, script and track your content in one calm workspace`). Rebuild after latest `desktop/src/main.js` patch pending. |
| Live SMTP STARTTLS send | **UNTESTED** | Blocked — no `SMTP_*` or `RESEND_API_KEY` credentials configured |
| Live Razorpay Test Mode Checkout & Webhooks | **UNTESTED** | Blocked — no `RAZORPAY_*` credentials or plan IDs configured |
| Full Playwright `scripts/smoke.mjs` | **UNTESTED** | Run against a dedicated test database before launch |
