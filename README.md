# CreatorKit

CreatorKit is a privacy-first SaaS workspace for content creators built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, PostgreSQL, and Drizzle ORM, with optional Supabase Auth and Razorpay Subscriptions.

## Routes

- **Public marketing & trust pages (indexed):** `/`, `/features`, `/pricing`, `/download`, `/privacy`, `/terms`, `/refund`, `/contact`
- **Workspace & demo (noindex):** `/app` and `/app/[section]` (`planner`, `calendar`, `scripts`, `hashtags`, `assets`, `analytics`, `settings`)
- **Authentication (noindex):** `/signin`, `/signup`, `/auth/callback`
- **Admin console (noindex, server-authorized):** `/admin`
- **Operations:** `/api/health`, `/api/cron/cleanup-demos` (requires `Authorization: Bearer <CRON_SECRET>`)

## Setup & Local Development

1. Copy `.env.example` to `.env` and set `DATABASE_URL` (PostgreSQL).
2. Install dependencies: `npm install`.
3. Push the Drizzle schema (use direct DB connection): `npx drizzle-kit push`.
4. Install the restricted database role and RLS policies (run after every schema push):
   ```bash
   npx tsx scripts/secure-database.ts
   ```
5. Start the dev server: `npm run dev`.

## Security Architecture

- **Row-Level Security:** Authenticated workspace operations run inside a transaction under the restricted `creatorkit_member` role scoped to `app.creator_id`.
- **Protected Columns:** `creatorkit_member` only has `UPDATE(name, bio, avatar)` on `profiles` and **cannot** edit `role`, `status`, `plan`, `plan_status`, `plan_renews_at`, or Razorpay identifiers.
- **Admin & Business Tables:** `payment_events`, `support_requests`, `app_releases`, and `audit_logs` have RLS enabled and zero grants to `creatorkit_member`.
- **Private Media:** Uploads (JPEG/PNG/WebP, max 5 MB / 32 MP) are decoded, stripped of metadata, and re-encoded to WebP via `sharp`. Images are stored in owner-scoped PostgreSQL rows and served via `/api/media/[id]` with `private, no-store` and `Content-Security-Policy: default-src 'none'`.
- **Plan Enforcement:** Server-side limits live in `src/lib/plans.ts` (Free: `25 MB`, Pro: `1 GB`).
- **Headers:** `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and `Content-Security-Policy` are configured in `next.config.ts`.

## Distribution

- **Web & Android:** Installable PWA (`src/app/manifest.ts`, `public/sw.js`, `public/icons/*`, `/offline`). The service worker **never** caches `/api/*`, `/auth/*`, `/admin`, or private media.
- **Windows & macOS:** Tauri v2 shell config lives in `src-tauri/` with a manual GitHub Actions workflow in `.github/workflows/desktop-release.yml`. Builds remain marked *Coming soon* on `/download` until signed and verified.
- **Android Play Store:** See `docs/ANDROID_TWA.md`.

## Validation Commands

```bash
npm run typecheck
npm run lint
npm run build
```

See `docs/DEPLOYMENT.md` for full production deployment steps, environment variables, SMTP, Razorpay webhooks, and monitoring.
