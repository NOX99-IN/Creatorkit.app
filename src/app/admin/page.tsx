import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · CreatorKit",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  let authorized = false;
  try {
    await requireAdmin();
    authorized = true;
  } catch {
    authorized = false;
  }

  if (!authorized) {
    return (
      <div className="site-page" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="site-card" style={{ maxWidth: 460, textAlign: "center", padding: "36px 28px" }}>
          <span className="site-card-icon" style={{ margin: "0 auto 14px" }}>
            <ShieldAlert size={20} />
          </span>
          <h1 style={{ fontSize: 22, margin: "0 0 10px" }}>Admin access required</h1>
          <p style={{ marginBottom: 22 }}>
            This area is restricted to authorized CreatorKit administrators.
            Sign in with an account whose database role is set to{" "}
            <code>admin</code>.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/signin" className="site-btn site-btn-primary">
              Sign in
            </Link>
            <Link href="/app" className="site-btn site-btn-secondary">
              Back to workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminDashboard />;
}
