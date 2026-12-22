# CreatorKit 1.0 — Environment Setup Guide

Never commit `.env`, `.env.local`, or real secrets into Git. Copy `.env.example` to `.env.local` for local dev, and set production values in Vercel → **Settings → Environment Variables**.

| Variable | Required | Scope | Provider / Source | Purpose |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | **Yes** | Server only | Supabase / PostgreSQL | Pooled runtime DB URL (and direct/session pooler URL for migrations & `secure-database.ts`). |
| `DB_POOL_MAX` | Optional | Server only | Self-configured (default `10`) | Maximum `pg.Pool` connections per server instance (1–50). |
| `APP_URL` | **Yes (Prod)** | Server | Your domain (e.g. `https://creatorkit.app`) | Canonical HTTPS origin for auth callbacks, reset links, `metadataBase`, sitemap, and robots. |
| `CRON_SECRET` | **Yes (Prod)** | Server only | Generate random 32+ byte hex | Required `Authorization: Bearer <CRON_SECRET>` for `/api/cron/cleanup-demos`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional* | Public | Supabase Dashboard | Enables Supabase Auth (SSR). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Optional* | Public | Supabase Dashboard | Browser-safe publishable key (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` also read). |
| `RAZORPAY_KEY_ID` | For Billing | Server / Checkout | Razorpay Dashboard | Public key ID sent to client Checkout SDK. Use `rzp_test_...` for Test Mode. |
| `RAZORPAY_KEY_SECRET` | For Billing | Server only | Razorpay Dashboard | Secret for creating/cancelling subscriptions. Never expose to client. |
| `RAZORPAY_WEBHOOK_SECRET` | For Billing | Server only | Razorpay Webhooks | HMAC SHA-256 verification secret for `/api/webhooks/razorpay`. |
| `RAZORPAY_PLAN_ID_STARTER_MONTHLY` | For Billing | Server only | Razorpay Plans | Plan ID for Starter Monthly (₹49/mo). |
| `RAZORPAY_PLAN_ID_STARTER_YEARLY` | For Billing | Server only | Razorpay Plans | Plan ID for Starter Yearly (₹499/yr). |
| `RAZORPAY_PLAN_ID_PRO_MONTHLY` | For Billing | Server only | Razorpay Plans | Plan ID for Pro Monthly (₹299/mo). |
| `RAZORPAY_PLAN_ID_PRO_YEARLY` | For Billing | Server only | Razorpay Plans | Plan ID for Pro Yearly (₹2,999/yr). |
| `SMTP_HOST` | For Email | Server only | Resend / Brevo | SMTP server hostname (e.g. `smtp.resend.com` or `smtp-relay.brevo.com`). |
| `SMTP_PORT` | For Email | Server only | Resend / Brevo | `587` (STARTTLS required) or `465` (implicit TLS). |
| `SMTP_USER` | For Email | Server only | Resend / Brevo | SMTP username. |
| `SMTP_PASS` | For Email | Server only | Resend / Brevo | SMTP password / API token. |
| `SMTP_FROM` | For Email | Server only | Verified sender | Sender address (e.g. `CreatorKit <support@yourdomain.com>`). |
| `SMTP_ALLOW_INSECURE_LOOPBACK` | Dev only | Server only | Local dev only | Set `true` only when testing a plaintext SMTP sink on `localhost`/`127.0.0.1` in non-production. |
| `RESEND_API_KEY` | Optional | Server only | Resend Dashboard | HTTP API fallback if SMTP is unset or fails. |
| `CREATORKIT_APP_URL` | Desktop dev | Electron runtime | Self-configured | Optional override for `desktop/src/main.js` target URL. |

*\*When Supabase variables are absent, CreatorKit uses local PostgreSQL scrypt authentication automatically.*
