# CreatorKit 1.0 — Deployment Guide

## 1. Git & GitHub Setup
1. Initialize Git locally if not yet initialized:
   ```bash
   git init
   git add .
   git commit -m "CreatorKit 1.0 hardened baseline"
   ```
2. Verify `.env`, `.env.local`, `desktop/node_modules/`, `dist/win-unpacked/`, and `dist/*.blockmap` are NOT staged.
3. Push to a **private** GitHub repository.

## 2. Supabase Database & Security
1. Create or open your Supabase project and copy the **IPv4 Session Pooler** (`port 5432`) for migrations and **Transaction Pooler** (`port 6543`) for serverless runtime if supported.
2. Apply migrations (never reset production data):
   ```bash
   npx drizzle-kit migrate
   ```
3. Immediately install the restricted role, column-level `profiles` UPDATE lock, and `TO creatorkit_member` RLS policies:
   ```bash
   npx tsx scripts/secure-database.ts
   ```
4. Promote the owner account to admin (after signing up once):
   ```sql
   UPDATE profiles SET role = 'admin' WHERE email = 'YOUR_EMAIL';
   ```
5. In Supabase Auth → **URL Configuration**, allowlist `https://YOUR_DOMAIN/auth/callback`.

## 3. Vercel Deployment
1. Import the private GitHub repo into Vercel (Framework Preset: **Next.js**).
2. Add all required environment variables from `ENVIRONMENT_SETUP.md`.
3. Attach your custom domain and confirm HTTPS is active.
4. Confirm `vercel.json` registers the daily cleanup cron (`/api/cron/cleanup-demos` at `0 3 * * *`).

## 4. Email Delivery (Resend or Brevo)
- Configure `SMTP_*` (or `RESEND_API_KEY`) and verify SPF/DKIM/DMARC records on your domain.
- Test signup verification and forgot-password → `/reset-password` end-to-end.

## 5. Razorpay Billing (Test Mode First)
1. Create 4 plans in Razorpay **Test Mode**: Starter Monthly (₹49), Starter Yearly (₹499), Pro Monthly (₹299), Pro Yearly (₹2,999).
2. Point webhook URL to `https://YOUR_DOMAIN/api/webhooks/razorpay` for:
   - `subscription.activated`, `subscription.charged`, `subscription.resumed`, `subscription.updated`
   - `subscription.cancelled`, `subscription.completed`, `subscription.expired`
   - `subscription.halted`, `subscription.pending`, `subscription.paused`, `payment.failed`
3. Verify subscribe, payment failure, cancel-at-cycle-end, renewal, and duplicate webhook handling in Test Mode **before** switching to Live Mode.

## 6. Monitoring & Rollback
- Point **UptimeRobot** (free tier) at `GET https://YOUR_DOMAIN/api/health`.
- Optional: connect **Sentry** (free tier) for runtime exception alerting.
- Rollback: redeploy the previous known-good Vercel deployment; if reverting schema, restore from Supabase backup/PITR and re-run `npx tsx scripts/secure-database.ts`. See `docs/BACKUP_AND_RECOVERY.md`.
