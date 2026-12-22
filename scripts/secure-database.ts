import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, pool } from "../src/db";

async function setup() {
  await db.execute(
    sql.raw(
      `DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='creatorkit_member') THEN CREATE ROLE creatorkit_member NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF; END $$;`,
    ),
  );
  await db.execute(
    sql.raw(
      "GRANT creatorkit_member TO CURRENT_USER; GRANT USAGE ON SCHEMA public TO creatorkit_member;",
    ),
  );
  const tables = [
    "content_ideas",
    "content_posts",
    "scripts",
    "hashtag_collections",
    "media_assets",
    "analytics",
    "user_settings",
    "recent_activities",
  ];
  for (const table of tables)
    await db.execute(
      sql.raw(
        `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "${table}" TO creatorkit_member; ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`,
      ),
    );
  await db.execute(
    sql.raw(
      "REVOKE ALL ON TABLE user_credentials, user_sessions, auth_attempts, payment_events, support_requests, app_releases, audit_logs, password_reset_tokens FROM creatorkit_member;",
    ),
  );
  await db.execute(
    sql.raw(
      "ALTER TABLE user_credentials ENABLE ROW LEVEL SECURITY; ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY; ALTER TABLE auth_attempts ENABLE ROW LEVEL SECURITY; ALTER TABLE payment_events ENABLE ROW LEVEL SECURITY; ALTER TABLE support_requests ENABLE ROW LEVEL SECURITY; ALTER TABLE app_releases ENABLE ROW LEVEL SECURITY; ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY; ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;",
    ),
  );
  await db.execute(
    sql.raw(
      "ALTER TABLE profiles ENABLE ROW LEVEL SECURITY; REVOKE ALL ON TABLE profiles FROM creatorkit_member; GRANT SELECT ON TABLE profiles TO creatorkit_member; GRANT UPDATE(name, bio, avatar) ON TABLE profiles TO creatorkit_member;",
    ),
  );
  for (const table of ["profiles", ...tables]) {
    const ownerColumn = table === "profiles" ? "id" : "user_id";
    const condition = `"${ownerColumn}" = NULLIF(current_setting('app.creator_id', true), '')::uuid`;
    await db.execute(
      sql.raw(
        `DROP POLICY IF EXISTS private_workspace ON "${table}"; CREATE POLICY private_workspace ON "${table}" AS PERMISSIVE FOR ALL TO creatorkit_member USING (${condition}) WITH CHECK (${condition});`,
      ),
    );
  }
  console.log(
    "CreatorKit private workspace policies and restricted role are ready.",
  );
}
setup()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
