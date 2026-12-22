# CreatorKit Backup and Recovery Guide

This guide covers PostgreSQL backups, point-in-time recovery (PITR), and restore verification for **Supabase** and **local / self-hosted PostgreSQL** deployments.

## 1. What Is Stored in PostgreSQL
CreatorKit stores all application state in PostgreSQL, protected by Row-Level Security (RLS):

- **User & auth tables:** `profiles`, `user_credentials`, `user_sessions`, `auth_attempts`, `user_settings`
- **Creator workspace tables:** `content_ideas`, `content_posts`, `scripts`, `hashtag_collections`, `media_assets`, `analytics`, `recent_activities`
- **Server-only operations tables:** `payment_events`, `support_requests`, `app_releases`, `audit_logs`

Always use a **direct** (non-pooled) PostgreSQL connection string for `pg_dump`, `pg_restore`, `drizzle-kit push`, and `scripts/secure-database.ts`.

## 2. Recommended Targets
- **RPO (max data loss):** ≤ 5 minutes with Supabase PITR, or ≤ 24 hours with daily scheduled backups.
- **RTO (restore time):** ≤ 30–60 minutes for a full database restore and smoke verification.
- **Drill cadence:** Run a test restore into a staging/local database **at least once per quarter**.

## 3. Supabase Backups & Point-in-Time Recovery (PITR)

### Automated Daily Backups
1. Open **Supabase Dashboard → Project Settings → Database → Backups**.
2. Verify scheduled daily backups are enabled and confirm retention period for your plan.
3. To restore from a daily backup, choose the backup timestamp and restore to your project (or clone into a staging project first when validating).

### Point-in-Time Recovery (PITR)
1. Enable the **PITR add-on** under **Database → Backups → Point in Time** for sub-daily recovery granularity.
2. When recovering from accidental deletion or bad migration:
   - Identify the exact UTC timestamp **before** the incident (check `audit_logs` or Vercel logs).
   - Start a PITR restore to that timestamp.
   - Do **not** resume live traffic until the verification checklist in Section 6 passes.

### External Offsite Logical Backups
For defense in depth (independent of your Supabase project):
```bash
# Use the DIRECT connection string (port 5432), not the transaction pooler.
pg_dump "$DIRECT_DATABASE_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="creatorkit-$(date -u +%Y%m%dT%H%M%SZ).dump"
```
Store encrypted `.dump` files in private object storage (e.g. S3/R2/GCS with versioning and restricted IAM) and never commit dumps to Git.

## 4. Local / Self-Hosted PostgreSQL Backup & Restore

### Backup (Bash / Linux / macOS)
```bash
pg_dump "$DIRECT_DATABASE_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="creatorkit-local.dump"
```

### Backup (Windows PowerShell)
```powershell
pg_dump $env:DIRECT_DATABASE_URL --format=custom --no-owner --no-privileges --file="creatorkit-local.dump"
```

### Restore into a Clean Target Database
1. Create a fresh empty database (never overwrite the only live copy during a drill):
   ```bash
   createdb creatorkit_restore_test
   ```
2. Restore the dump:
   ```bash
   pg_restore \
     --dbname="$RESTORE_DATABASE_URL" \
     --no-owner \
     --no-privileges \
     --exit-on-error \
     creatorkit-local.dump
   ```
3. Re-apply RLS policies and least-privilege grants:
   ```bash
   DATABASE_URL="$RESTORE_DATABASE_URL" npx tsx scripts/secure-database.ts
   ```

## 5. Recovery From Accidental Schema or Data Change
1. Put maintenance/rollback in place (or pause write-heavy cron jobs/webhooks temporarily if the database is actively corrupted).
2. Restore to a **new** database instance first using PITR or the latest verified `.dump` file.
3. Run `npx tsx scripts/secure-database.ts` against the restored database.
4. Run the verification checklist below.
5. Update `DATABASE_URL` in Vercel/host secrets to point to the verified database and redeploy.
6. Keep the old database isolated for forensics until you confirm full recovery.

## 6. Post-Restore Verification Checklist
Run these checks against the restored database before serving traffic:

```sql
-- 1. Confirm key tables exist and contain expected row counts
SELECT 'profiles' AS tbl, count(*) FROM profiles
UNION ALL SELECT 'content_ideas', count(*) FROM content_ideas
UNION ALL SELECT 'scripts', count(*) FROM scripts
UNION ALL SELECT 'media_assets', count(*) FROM media_assets
UNION ALL SELECT 'payment_events', count(*) FROM payment_events
UNION ALL SELECT 'audit_logs', count(*) FROM audit_logs;

-- 2. Confirm Row-Level Security is enabled on all application tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

- [ ] `GET /api/health` returns HTTP `200` `{ "ok": true }`.
- [ ] All tables in `public` show `rowsecurity = true`.
- [ ] Sign in with two separate test accounts and confirm neither can read the other's `/api/workspace` data or `/api/media/[id]` files.
- [ ] Verify the admin account (`role = 'admin'`) can access `/admin` and view `payment_events` and `audit_logs`.
- [ ] Verify `/api/cron/cleanup-demos` rejects unauthenticated requests (`401`).
- [ ] Record the restore test date, dump timestamp, elapsed time (RTO), and any issues in your ops log.
