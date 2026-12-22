"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CreditCard,
  HardDrive,
  LifeBuoy,
  Package,
  RefreshCw,
  ScrollText,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Brand } from "@/components/ui";

interface AdminOverview {
  stats: {
    users: number;
    demos: number;
    freeCount: number;
    starterCount: number;
    proActive: number;
    totalStorageBytes: number;
    subscriptionStatuses: Record<string, number>;
    openSupport: number;
  };
  users: {
    id: string;
    name: string;
    email: string | null;
    role: string;
    status: string;
    plan: string;
    planStatus: string;
    planRenewsAt: string | null;
    createdAt: string;
  }[];
  payments: {
    id: string;
    eventId: string;
    provider: string;
    eventType: string;
    subscriptionId: string | null;
    status: string;
    payloadSummary: string;
    createdAt: string;
  }[];
  support: {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }[];
  releases: {
    id: string;
    platform: string;
    version: string;
    status: string;
    fileType: string;
    fileSize: string | null;
    sha256: string | null;
    downloadUrl: string | null;
    notes: string;
    createdAt: string;
  }[];
  audits: {
    id: string;
    actorEmail: string;
    action: string;
    targetType: string;
    detail: string;
    createdAt: string;
  }[];
}

const TABS = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "users", label: "Users", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "support", label: "Support", icon: LifeBuoy },
  { id: "releases", label: "Releases", icon: Package },
  { id: "audit", label: "Audit log", icon: ScrollText },
] as const;

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState("");

  // Release creation form state
  const [relPlatform, setRelPlatform] = useState<"web" | "android" | "windows" | "macos">("windows");
  const [relVersion, setRelVersion] = useState("1.0.0");
  const [relStatus, setRelStatus] = useState<"Available" | "Coming soon" | "Install in browser">("Coming soon");
  const [relFileType, setRelFileType] = useState("Installer (.msi/.exe)");
  const [relFileSize, setRelFileSize] = useState("");
  const [relSha256, setRelSha256] = useState("");
  const [relDownloadUrl, setRelDownloadUrl] = useState("");
  const [relNotes, setRelNotes] = useState("");
  const [relBusy, setRelBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load admin data.");
      setData(json);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load admin data.");
        return json as AdminOverview;
      })
      .then((json) => {
        if (alive) {
          setData(json);
          setError("");
        }
      })
      .catch((e) => {
        if (alive) setError((e as Error).message);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userQuery.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter((u) =>
      [u.name, u.email || "", u.role, u.plan, u.planStatus, u.status]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [data, userQuery]);

  const toggleUserStatus = async (userId: string, nextStatus: "active" | "suspended") => {
    setError("");
    setNotice("");
    setActionBusyId(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || "Update failed.");
      else {
        setNotice(`User status updated to ${nextStatus}.`);
        await load();
      }
    } catch (err) {
      setError((err as Error).message || "Update failed.");
    } finally {
      setActionBusyId(null);
    }
  };

  const updateTicket = async (id: string, status: "open" | "in_progress" | "resolved") => {
    setError("");
    setNotice("");
    setActionBusyId(id);
    try {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || "Update failed.");
      else {
        setNotice(`Ticket marked as ${status}.`);
        await load();
      }
    } catch (err) {
      setError((err as Error).message || "Update failed.");
    } finally {
      setActionBusyId(null);
    }
  };

  const createRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setRelBusy(true);
    try {
      const res = await fetch("/api/admin/releases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: relPlatform,
          version: relVersion,
          status: relStatus,
          fileType: relFileType,
          fileSize: relFileSize || undefined,
          sha256: relSha256 || undefined,
          downloadUrl: relDownloadUrl || undefined,
          notes: relNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create release.");
      setNotice(`Recorded ${relPlatform} v${relVersion} (${relStatus}).`);
      setRelFileSize("");
      setRelSha256("");
      setRelDownloadUrl("");
      setRelNotes("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRelBusy(false);
    }
  };

  return (
    <div className="site-page">
      <header className="site-header">
        <div className="site-container site-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Link href="/admin" className="site-brand-link">
              <Brand />
            </Link>
            <span className="site-badge site-badge-violet">
              <ShieldCheck size={12} /> Admin
            </span>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="site-btn site-btn-secondary site-btn-sm"
              onClick={() => void load()}
              disabled={busy}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <Link href="/app" className="site-btn site-btn-secondary site-btn-sm">
              Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="site-main" style={{ padding: "32px 0 64px" }}>
        <div className="site-container">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`site-btn site-btn-sm ${tab === t.id ? "site-btn-primary" : "site-btn-secondary"}`}
              >
                <t.icon size={14} />
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="form-error" role="alert" style={{ marginBottom: 18 }}>
              {error}
            </div>
          )}
          {notice && (
            <div
              role="status"
              style={{
                marginBottom: 18,
                padding: "10px 14px",
                borderRadius: 10,
                background: "rgba(52, 211, 153, 0.12)",
                border: "1px solid rgba(52, 211, 153, 0.35)",
                color: "#6ee7b7",
                fontSize: 14,
              }}
            >
              {notice}
            </div>
          )}

          {!data ? (
            error ? (
              <div className="site-card" role="alert">
                <h3 style={{ marginBottom: 8 }}>Could not load admin data</h3>
                <p style={{ marginBottom: 14 }}>{error}</p>
                <button
                  type="button"
                  className="site-btn site-btn-secondary site-btn-sm"
                  onClick={() => void load()}
                >
                  Try again
                </button>
              </div>
            ) : (
              <div className="site-card">Loading admin data…</div>
            )
          ) : tab === "overview" ? (
            <>
              <div className="site-grid-3">
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>Registered users</small>
                  <div className="site-price-amount">{data.stats.users}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>Free plan users</small>
                  <div className="site-price-amount">{data.stats.freeCount}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>Active Starter subscribers</small>
                  <div className="site-price-amount">{data.stats.starterCount}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>Active Pro subscribers</small>
                  <div className="site-price-amount">{data.stats.proActive}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <HardDrive size={13} /> Total media storage
                  </small>
                  <div className="site-price-amount">{formatBytes(data.stats.totalStorageBytes)}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>Demo workspaces</small>
                  <div className="site-price-amount">{data.stats.demos}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>Open support tickets</small>
                  <div className="site-price-amount">{data.stats.openSupport}</div>
                </div>
                <div className="site-card">
                  <small style={{ color: "#9e9fb4" }}>System health</small>
                  <div style={{ marginTop: 12 }}>
                    <Link href="/api/health" className="site-badge site-badge-live">
                      Check /api/health
                    </Link>
                  </div>
                </div>
              </div>

              <div className="site-card" style={{ marginTop: 18 }}>
                <h3 style={{ marginBottom: 12 }}>Subscription status breakdown</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {Object.entries(data.stats.subscriptionStatuses || {}).map(([status, count]) => (
                    <span
                      key={status}
                      className={`site-badge ${status === "active" ? "site-badge-live" : "site-badge-soon"}`}
                    >
                      {status}: {count}
                    </span>
                  ))}
                  {Object.keys(data.stats.subscriptionStatuses || {}).length === 0 && (
                    <small style={{ color: "#9e9fb4" }}>No registered users yet.</small>
                  )}
                </div>
              </div>
            </>
          ) : tab === "users" ? (
            <div className="site-card" style={{ overflowX: "auto" }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <h3>Users &amp; subscriptions ({filteredUsers.length})</h3>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 8,
                    padding: "6px 10px",
                    minWidth: 240,
                  }}
                >
                  <Search size={14} color="#9e9fb4" />
                  <input
                    type="search"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Filter name, email, plan, status…"
                    aria-label="Filter users"
                    style={{
                      background: "transparent",
                      border: "none",
                      outline: "none",
                      color: "#fff",
                      fontSize: 13,
                      width: "100%",
                    }}
                  />
                </label>
              </div>
              {filteredUsers.map((u) => (
                <div key={u.id} className="site-preview-row" style={{ marginBottom: 10 }}>
                  <div>
                    <strong>{u.name} · {u.email || "No email"}</strong>
                    <small>
                      Role: {u.role} · Plan: {u.plan} ({u.planStatus}) · Status: {u.status}
                      {u.planRenewsAt ? ` · Renews: ${new Date(u.planRenewsAt).toLocaleDateString()}` : ""}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="site-btn site-btn-secondary site-btn-sm"
                    disabled={actionBusyId === u.id}
                    onClick={() =>
                      void toggleUserStatus(
                        u.id,
                        u.status === "suspended" ? "active" : "suspended",
                      )
                    }
                  >
                    {actionBusyId === u.id
                      ? "Saving…"
                      : u.status === "suspended"
                        ? "Reactivate"
                        : "Suspend"}
                  </button>
                </div>
              ))}
              {!filteredUsers.length && (
                <p>{userQuery ? "No matching users found." : "No registered users yet."}</p>
              )}
            </div>
          ) : tab === "payments" ? (
            <div className="site-card">
              <h3 style={{ marginBottom: 14 }}>Payment &amp; webhook events</h3>
              {data.payments.map((p) => (
                <div key={p.id} className="site-preview-row" style={{ marginBottom: 10 }}>
                  <div>
                    <strong>{p.eventType}</strong>
                    <small>
                      {p.provider} · {p.eventId} · {p.subscriptionId || "No sub ID"} ·{" "}
                      {new Date(p.createdAt).toLocaleString()}
                    </small>
                    {p.payloadSummary && <small style={{ display: "block" }}>{p.payloadSummary}</small>}
                  </div>
                  <span
                    className={`site-badge ${p.status === "failed" ? "site-badge-soon" : "site-badge-live"}`}
                    style={
                      p.status === "failed"
                        ? {
                            background: "rgba(220, 38, 38, 0.16)",
                            borderColor: "rgba(239, 68, 68, 0.45)",
                            color: "#fca5a5",
                          }
                        : undefined
                    }
                  >
                    {p.status}
                  </span>
                </div>
              ))}
              {!data.payments.length && <p>No webhook events recorded yet.</p>}
            </div>
          ) : tab === "support" ? (
            <div className="site-card">
              <h3 style={{ marginBottom: 14 }}>Support requests</h3>
              {data.support.map((s) => (
                <div key={s.id} className="site-preview-row" style={{ marginBottom: 10, alignItems: "flex-start" }}>
                  <div>
                    <strong>{s.subject}</strong>
                    <small>
                      {s.name} ({s.email}) · Status: {s.status} ·{" "}
                      {new Date(s.createdAt).toLocaleString()}
                    </small>
                    <p style={{ marginTop: 6 }}>{s.message}</p>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
                    {s.status === "open" && (
                      <button
                        type="button"
                        className="site-btn site-btn-secondary site-btn-sm"
                        disabled={actionBusyId === s.id}
                        onClick={() => void updateTicket(s.id, "in_progress")}
                      >
                        In progress
                      </button>
                    )}
                    <button
                      type="button"
                      className="site-btn site-btn-secondary site-btn-sm"
                      disabled={actionBusyId === s.id}
                      onClick={() =>
                        void updateTicket(
                          s.id,
                          s.status === "resolved" ? "open" : "resolved",
                        )
                      }
                    >
                      {actionBusyId === s.id
                        ? "Saving…"
                        : s.status === "resolved"
                          ? "Reopen"
                          : "Resolve"}
                    </button>
                  </div>
                </div>
              ))}
              {!data.support.length && <p>No support messages yet.</p>}
            </div>
          ) : tab === "releases" ? (
            <div style={{ display: "grid", gap: 18 }}>
              <form className="site-card" onSubmit={(e) => void createRelease(e)}>
                <h3 style={{ marginBottom: 14 }}>Record new release</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                  <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
                    Platform
                    <select
                      value={relPlatform}
                      onChange={(e) => setRelPlatform(e.target.value as typeof relPlatform)}
                      style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                    >
                      <option value="web">web</option>
                      <option value="android">android</option>
                      <option value="windows">windows</option>
                      <option value="macos">macos</option>
                    </select>
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
                    Version
                    <input
                      type="text"
                      required
                      value={relVersion}
                      onChange={(e) => setRelVersion(e.target.value)}
                      placeholder="1.0.0"
                      style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                    />
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
                    Status
                    <select
                      value={relStatus}
                      onChange={(e) => setRelStatus(e.target.value as typeof relStatus)}
                      style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                    >
                      <option value="Coming soon">Coming soon</option>
                      <option value="Install in browser">Install in browser</option>
                      <option value="Available">Available</option>
                    </select>
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
                    File type
                    <input
                      type="text"
                      required
                      value={relFileType}
                      onChange={(e) => setRelFileType(e.target.value)}
                      placeholder="Installer (.msi/.exe)"
                      style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                    />
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
                    File size (optional)
                    <input
                      type="text"
                      value={relFileSize}
                      onChange={(e) => setRelFileSize(e.target.value)}
                      placeholder="24 MB"
                      style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                    />
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
                    SHA-256 (optional)
                    <input
                      type="text"
                      value={relSha256}
                      onChange={(e) => setRelSha256(e.target.value)}
                      placeholder="64-char hex checksum"
                      style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                    />
                  </label>
                </div>
                <label style={{ display: "grid", gap: 6, fontSize: 13, marginTop: 12 }}>
                  Download URL (optional, https:// only)
                  <input
                    type="url"
                    value={relDownloadUrl}
                    onChange={(e) => setRelDownloadUrl(e.target.value)}
                    placeholder="https://..."
                    style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                  />
                </label>
                <label style={{ display: "grid", gap: 6, fontSize: 13, marginTop: 12 }}>
                  Notes (optional)
                  <textarea
                    rows={2}
                    value={relNotes}
                    onChange={(e) => setRelNotes(e.target.value)}
                    placeholder="Release notes or build status"
                    style={{ padding: 8, borderRadius: 8, background: "#0b0b12", color: "#fff", border: "1px solid rgba(255,255,255,0.16)" }}
                  />
                </label>
                <div style={{ marginTop: 14 }}>
                  <button type="submit" className="site-btn site-btn-primary site-btn-sm" disabled={relBusy}>
                    {relBusy ? "Saving…" : "Add release metadata"}
                  </button>
                </div>
              </form>

              <div className="site-card">
                <h3 style={{ marginBottom: 14 }}>Recorded releases</h3>
                {data.releases.map((r) => (
                  <div key={r.id} className="site-preview-row" style={{ marginBottom: 10 }}>
                    <div>
                      <strong>{r.platform} · v{r.version}</strong>
                      <small>
                        {r.fileType}
                        {r.fileSize ? ` · ${r.fileSize}` : ""}
                        {r.sha256 ? ` · SHA-256: ${r.sha256.slice(0, 12)}…` : ""}
                      </small>
                      {r.notes && <small style={{ display: "block" }}>{r.notes}</small>}
                    </div>
                    <span className={`site-badge ${r.status === "Available" ? "site-badge-live" : "site-badge-soon"}`}>
                      {r.status}
                    </span>
                  </div>
                ))}
                {!data.releases.length && (
                  <p>
                    No database release records yet. Public cards read from <code>src/lib/releases.ts</code>.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="site-card">
              <h3 style={{ marginBottom: 14 }}>Audit log</h3>
              {data.audits.map((a) => (
                <div key={a.id} className="site-preview-row" style={{ marginBottom: 10 }}>
                  <div>
                    <strong>{a.action}</strong>
                    <small>
                      {a.actorEmail} · {a.targetType} · {a.detail}
                    </small>
                  </div>
                  <small>{new Date(a.createdAt).toLocaleString()}</small>
                </div>
              ))}
              {!data.audits.length && <p>No admin audit events logged yet.</p>}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
