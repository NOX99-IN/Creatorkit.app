# CreatorKit 1.0 Production Deployment Guide

## 1. Environment Variables (Set in Vercel / Host Secret Manager)
Never commit `.env` or expose server-only secrets to the browser.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Server only | Pooled PostgreSQL URL at runtime. Use direct URL only for `drizzle-kit push` and `scripts/secure-database.ts`. |
| `APP_URL` | Server | Canonical HTTPS origin (e.g. `https://creatorkit.app`). Used for `metadataBase`, `sitemap.xml`, `robots.txt`, and Auth callbacks. |
| `CRON_SECRET` | Server only | Long random string required as `Authorization: Bearer <CRON_SECRET>` by `/api/cron/cleanup-demos`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Optional Supabase Auth project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Optional Supabase publishable (anon) key. |
| `RAZORPAY_KEY_ID` | Server / checkout | Razorpay key ID (returned to client checkout only). |
| `RAZORPAY_KEY_SECRET` | Server only | Razorpay API secret. Never expose to client. |
| `RAZORPAY_WEBHOOK_SECRET` | Server only | Secret for HMAC SHA-256 verification on `/api/webhooks/razorpay`. |
| `RAZORPAY_PLAN_ID_STARTER_MONTHLY` | Server only | Razorpay Plan ID for Starter ₹49/month. |
| `RAZORPAY_PLAN_ID_STARTER_YEARLY` | Server only | Razorpay Plan ID for Starter ₹499/year. |
| `RAZORPAY_PLAN_ID_PRO_MONTHLY` | Server only | Razorpay Plan ID for Pro ₹299/month. |
| `RAZORPAY_PLAN_ID_PRO_YEARLY` | Server only | Razorpay Plan ID for Pro ₹2,999/year. |
| `SMTP_HOST` | Server only | SMTP hostname (e.g. `smtp.resend.com` or `smtp-relay.brevo.com`). |
| `SMTP_PORT` | Server only | SMTP port (`587` for STARTTLS, `465` for TLS). |
| `SMTP_USER` | Server only | SMTP username (e.g. `resend` for Resend SMTP or Brevo login). |
| `SMTP_PASS` | Server only | SMTP password or API key. |
| `SMTP_FROM` | Server only | Verified sender address (e.g. `support@YOURDOMAIN`). |
| `RESEND_API_KEY` | Server only | Optional Resend HTTP API key fallback when SMTP vars are not configured. |

## 2. Database, RLS & Admin Promotion
1. Run `npx drizzle-kit push` against the **direct** PostgreSQL connection string.
2. Run `npx tsx scripts/secure-database.ts` immediately after every schema push to enforce RLS policies and least-privilege grants.
3. Verify RLS isolation by testing two separate user accounts against `/api/workspace` and `/api/media/[id]`.
4. Promote the owner account to admin directly from your privileged database SQL console (never expose this as a public route):

```sql
UPDATE profiles
SET role = 'admin'
WHERE email = 'owner@YOURDOMAIN';

-- Verify promotion
SELECT id, email, role, status, plan
FROM profiles
WHERE email = 'owner@YOURDOMAIN';
```

## 3. Supabase Auth & Transactional Email (Resend / Brevo)
1. In Supabase Auth → URL Configuration, add `https://YOUR_DOMAIN/auth/callback` to the redirect allowlist.
2. Replace the default rate-limited Supabase mailer with custom SMTP (**Resend** or **Brevo**), and set matching `SMTP_*` (or `RESEND_API_KEY`) variables in Vercel. See [EMAIL_SETUP.md](./EMAIL_SETUP.md) for exact provider setup steps.
3. Test signup verification and `/forgot-password` reset emails end-to-end on the live domain.

## 4. Razorpay Subscriptions (3-Plan Model)
1. Review and finalize `/privacy`, `/terms`, `/refund`, and `/contact` (replace `support@YOURDOMAIN`).
2. Create four subscription plans in Razorpay **Test Mode** (Free ₹0 requires no plan ID):
   - Starter Monthly: **₹49/month** → `RAZORPAY_PLAN_ID_STARTER_MONTHLY`
   - Starter Yearly: **₹499/year** → `RAZORPAY_PLAN_ID_STARTER_YEARLY`
   - Pro Monthly: **₹299/month** → `RAZORPAY_PLAN_ID_PRO_MONTHLY`
   - Pro Yearly: **₹2,999/year** → `RAZORPAY_PLAN_ID_PRO_YEARLY`
3. Configure webhook URL `https://YOUR_DOMAIN/api/webhooks/razorpay` for events:
   - `subscription.activated`, `subscription.charged`, `subscription.resumed`
   - `subscription.cancelled`, `subscription.completed`, `subscription.expired`
   - `subscription.halted`, `subscription.pending`
4. Verify HMAC signature rejection (invalid signature must return 400/401) and idempotent duplicate webhook handling before switching to Live Mode.

## 5. Cron Verification (`/api/cron/cleanup-demos`)
`vercel.json` schedules `/api/cron/cleanup-demos` daily at **03:00 UTC** (`0 3 * * *`) to delete demo profiles (`is_demo = true`) and cascaded workspace/media rows older than 7 days.

Verify after deployment:
1. Confirm unauthorized requests return HTTP `401`:
   ```bash
   curl -i https://YOUR_DOMAIN/api/cron/cleanup-demos
   ```
2. Confirm authorized requests return HTTP `200` with `{ "ok": true, "deletedDemos": <n>, "cutoff": "..." }`:
   ```bash
   curl -i -H "Authorization: Bearer $CRON_SECRET" https://YOUR_DOMAIN/api/cron/cleanup-demos
   ```
3. In Vercel Dashboard → Project → **Cron Jobs**, confirm `/api/cron/cleanup-demos` shows schedule `0 3 * * *` and recent successful invocations.

## 6. Monitoring & Operations Checklist
- [ ] **Uptime monitoring:** Poll `GET /api/health` every 1–5 minutes (e.g. UptimeRobot / Better Stack). Expect HTTP `200` `{ "ok": true }`.
- [ ] **Security headers:** Confirm `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` on responses.
- [ ] **SEO checks:** Confirm `/robots.txt` disallows `/app`, `/admin`, `/api/`, `/auth/`, `/signin`, `/signup`, `/forgot-password`, `/offline`, and `/sitemap.xml` lists only public pages.
- [ ] **Payment webhooks:** Check Razorpay Dashboard → Webhooks for failed deliveries and review `payment_events` in the Admin Dashboard.
- [ ] **Auth & email health:** Confirm SPF/DKIM/DMARC records pass for your sending domain and password reset emails arrive without landing in spam.
- [ ] **Cron & storage:** Monitor daily cleanup cron logs and total `media_assets` storage in the Admin Dashboard.
- [ ] **Error tracking:** Enable Vercel Runtime Logs / Sentry alerts for 5xx spikes and webhook failures.
- [ ] **Backups & recovery:** Enable automated daily PostgreSQL backups and test restore quarterly using [BACKUP_AND_RECOVERY.md](./BACKUP_AND_RECOVERY.md).

## 7. Desktop (Tauri) & Android Releases
- See [DESKTOP_BUILD.md](./DESKTOP_BUILD.md) and [ANDROID_TWA.md](./ANDROID_TWA.md).
- Run `.github/workflows/desktop-release.yml` on Windows/macOS runners with code-signing certificates.
- Compute SHA-256 checksums via `scripts/compute-checksum.mjs` and update `src/lib/releases.ts` before marking platforms `Available` on `/download`.
