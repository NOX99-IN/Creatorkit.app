"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Check,
  CheckCheck,
  ChevronRight,
  CreditCard,
  Download,
  History,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Moon,
  Palette,
  Save,
  ShieldCheck,
  Sun,
  Upload,
  UserRound,
} from "lucide-react";
import { PLATFORMS } from "@/lib/types";
import {
  BILLING_ENABLED,
  PLAN_IDS,
  PLANS,
  canUseExport,
  effectiveLimits,
  isPlanActive,
  type PlanId,
} from "@/lib/plans";
import { api, useStudio } from "./studio-context";
import { Avatar, CheckPill, Field, Intro, Platform } from "./ui";

interface BillingEvent {
  id: string;
  provider: string;
  eventType: string;
  subscriptionId: string | null;
  status: string;
  payloadSummary: string;
  createdAt: string;
}

function formatPlanSummary(summary: string): string {
  try {
    const parsed = JSON.parse(summary) as {
      plan?: string | null;
      interval?: string | null;
      subStatus?: string | null;
      amount?: number | null;
      currency?: string | null;
    };
    const parts: string[] = [];
    if (parsed.plan) parts.push(parsed.plan.toUpperCase());
    if (parsed.interval) parts.push(parsed.interval);
    if (typeof parsed.amount === "number" && parsed.amount > 0) {
      const major = (parsed.amount / 100).toFixed(parsed.amount % 100 === 0 ? 0 : 2);
      parts.push(parsed.currency === "INR" ? `₹${major}` : `${parsed.currency || ""} ${major}`.trim());
    }
    if (parsed.subStatus) parts.push(parsed.subStatus);
    return parts.join(" · ") || "Event recorded";
  } catch {
    return "Event recorded";
  }
}

export default function SettingsView() {
  const { data, save, upload, busy, notify, openAuth, logout } = useStudio();
  const [tab, setTab] = useState("Profile & workspace");
  const [name, setName] = useState(data.profile.name),
    [bio, setBio] = useState(data.profile.bio),
    [workspaceName, setWorkspaceName] = useState(data.settings.workspaceName),
    [platforms, setPlatforms] = useState(data.settings.platforms),
    [theme, setTheme] = useState(data.settings.theme),
    [avatar, setAvatar] = useState(data.profile.avatar),
    [working, setWorking] = useState(false),
    [exporting, setExporting] = useState<"json" | "csv" | null>(null),
    [billingInterval, setBillingInterval] = useState<"monthly" | "yearly">("monthly"),
    [history, setHistory] = useState<BillingEvent[]>([]),
    [historyLoading, setHistoryLoading] = useState(false),
    [historyError, setHistoryError] = useState(""),
    [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const limits = effectiveLimits(data.profile.plan, data.profile.planStatus);
  const currentPlanId: PlanId = limits.id;
  const paidActive = isPlanActive(data.profile.plan, data.profile.planStatus);
  const exportAllowed = canUseExport(data.profile.plan, data.profile.planStatus);
  const storageUsedBytes = data.assets.reduce((sum, a) => sum + a.size, 0);
  const storageUsedMb = storageUsedBytes / (1024 * 1024);
  const storagePercent = Math.min(
    100,
    Math.round((storageUsedBytes / limits.storageBytes) * 100),
  );
  const projectCount = data.content.length;
  const templateCount = data.scripts.filter((s) => s.isTemplate).length;

  async function loadHistory() {
    if (data.profile.isDemo) return;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const res = (await api("/api/billing/history")) as {
        events?: BillingEvent[];
      };
      setHistory(Array.isArray(res.events) ? res.events : []);
    } catch (e) {
      setHistoryError((e as Error).message);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function loadRazorpaySdk(): Promise<void> {
    if (
      typeof window !== "undefined" &&
      (window as unknown as { Razorpay?: unknown }).Razorpay
    ) {
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
      );
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener(
          "error",
          () => reject(new Error("Could not load Razorpay Checkout.")),
          { once: true },
        );
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () =>
        reject(new Error("Could not load Razorpay Checkout. Check your connection."));
      document.head.appendChild(script);
    });
  }

  async function subscribe(plan: "starter" | "pro") {
    setWorking(true);
    setError("");
    try {
      const res = (await api("/api/billing/subscribe", {
        plan,
        interval: billingInterval,
      })) as {
        keyId: string;
        subscriptionId: string;
        email?: string | null;
        name?: string;
        plan: string;
      };
      if (!res.keyId || !res.subscriptionId) {
        throw new Error("Incomplete checkout response from server.");
      }
      await loadRazorpaySdk();
      const RazorpayCtor = (
        window as unknown as {
          Razorpay?: new (options: Record<string, unknown>) => {
            open: () => void;
            on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void;
          };
        }
      ).Razorpay;
      if (!RazorpayCtor) {
        throw new Error("Razorpay Checkout failed to initialize.");
      }
      const rzp = new RazorpayCtor({
        key: res.keyId,
        subscription_id: res.subscriptionId,
        name: "CreatorKit",
        description: `${PLANS[plan].name} plan (${billingInterval})`,
        prefill: {
          name: res.name || data.profile.name || "",
          email: res.email || data.profile.email || "",
        },
        theme: { color: "#7f5bf1" },
        handler: () => {
          notify(
            "Payment submitted. Your plan will activate once Razorpay confirms the webhook.",
          );
          void loadHistory();
          window.dispatchEvent(new Event("focus"));
        },
        modal: {
          ondismiss: () => {
            setWorking(false);
          },
        },
      });
      rzp.on("payment.failed", (resp) => {
        setError(resp?.error?.description || "Payment failed. Please try again.");
      });
      rzp.open();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function cancelSubscription() {
    setWorking(true);
    setError("");
    try {
      await api("/api/billing/cancel", {});
      notify(
        "Your subscription will cancel at the end of the billing period.",
      );
      void loadHistory();
      window.dispatchEvent(new Event("focus"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  }

  async function exportWorkspace(format: "json" | "csv") {
    setExporting(format);
    setError("");
    try {
      const res = await fetch(`/api/export?format=${format}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not export workspace data.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `creatorkit-export.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify(`Workspace exported as ${format.toUpperCase()}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(null);
    }
  }

  async function persist(e: FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await save("settings", {
        name,
        bio,
        workspaceName,
        platforms,
        theme,
        avatar,
      });
      notify("Your preferences have been saved.");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const changePicture = async (file?: File) => {
    if (!file) return;
    setWorking(true);
    try {
      const id = await upload(file, "Profile pictures");
      setAvatar(`/api/media/${id}`);
      notify("Picture uploaded. Save changes to apply it.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };
  const changePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    setError("");
    if (form.get("password") !== form.get("confirm")) {
      setError("The new passwords do not match.");
      return;
    }
    setWorking(true);
    try {
      await api("/api/session", {
        action: "password",
        currentPassword: form.get("current"),
        password: form.get("password"),
      });
      notify("Password updated successfully.");
      el.reset();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };
  return (
    <div className="page-enter settings-view">
      <Intro
        eyebrow="WORKSPACE PREFERENCES"
        title="Settings"
        description="Make CreatorKit feel like your own creative space."
      />
      <div className="settings-tabs">
        {["Profile & workspace", "Appearance", ...(BILLING_ENABLED ? ["Billing"] : []), "Workspace data", "Account security"].map(
          (t) => {
            const Icon = t === "Profile & workspace" ? UserRound : t === "Appearance" ? Palette : t === "Billing" ? CreditCard : t === "Workspace data" ? Download : ShieldCheck;
            return (
              <button
                key={t}
                className={tab === t ? "on" : ""}
                onClick={() => {
                  setTab(t);
                  setError("");
                  if (t === "Billing") {
                    void loadHistory();
                  }
                }}
              >
                <Icon size={15} />
                {t}
              </button>
            );
          },
        )}
      </div>
      {tab === "Billing" ? (
        <div className="form-stack">
          <section className="panel settings-section">
            <span className="library-icon tone-violet">
              <CreditCard size={22} />
            </span>
            <h2>Current plan: {limits.name}</h2>
            <p className="muted">
              {data.profile.isDemo
                ? "Demo workspaces include sample items. Create a personal account to subscribe to Starter or Pro."
                : `Status: ${data.profile.planStatus || "active"}${
                    data.profile.planRenewsAt
                      ? ` · Renews ${new Date(data.profile.planRenewsAt).toLocaleDateString()}`
                      : ""
                  }`}
            </p>
            {!data.profile.isDemo &&
              (data.profile.planStatus === "past_due" ||
                data.profile.planStatus === "halted") && (
                <div className="form-error" role="alert" style={{ marginTop: 10 }}>
                  Your latest subscription payment failed or is paused. Free plan
                  limits apply until billing succeeds again.
                </div>
              )}
            <div
              style={{
                margin: "16px 0",
                padding: "14px 16px",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "var(--input)",
                display: "grid",
                gap: 10,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    marginBottom: 6,
                  }}
                >
                  <span>Private media storage used</span>
                  <strong>
                    {storageUsedMb.toFixed(2)} MB / {limits.storageLabel}
                  </strong>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${storagePercent}%`,
                      height: "100%",
                      borderRadius: 999,
                      background:
                        storagePercent >= 90 ? "#ef4444" : "var(--violet)",
                      transition: "width 200ms ease",
                    }}
                  />
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 18,
                  fontSize: 13,
                }}
              >
                <span>
                  Content projects:{" "}
                  <strong>
                    {projectCount} /{" "}
                    {limits.id === "pro"
                      ? `${limits.maxProjects} (fair use)`
                      : limits.maxProjects}
                  </strong>
                </span>
                <span>
                  Script templates:{" "}
                  <strong>
                    {templateCount} /{" "}
                    {limits.id === "pro"
                      ? `${limits.maxTemplates} (fair use)`
                      : limits.maxTemplates}
                  </strong>
                </span>
                <span>
                  Content export:{" "}
                  <strong>{exportAllowed ? "Enabled" : "Starter & Pro"}</strong>
                </span>
              </div>
              <small className="muted">
                All limits are enforced server-side on every upload, save, and
                export.
              </small>
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 16,
                marginBottom: 14,
              }}
            >
              <strong style={{ fontSize: 14 }}>Choose a plan</strong>
              <div
                role="group"
                aria-label="Billing interval"
                style={{
                  display: "inline-flex",
                  gap: 4,
                  padding: 4,
                  borderRadius: 999,
                  border: "1px solid var(--border)",
                  background: "var(--input)",
                }}
              >
                {(["monthly", "yearly"] as const).map((intv) => (
                  <button
                    key={intv}
                    type="button"
                    className={
                      billingInterval === intv
                        ? "btn primary small-btn"
                        : "btn secondary small-btn"
                    }
                    style={{
                      border: "none",
                      borderRadius: 999,
                    }}
                    onClick={() => setBillingInterval(intv)}
                  >
                    {intv === "monthly" ? "Monthly" : "Yearly (Save ~16%)"}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              {PLAN_IDS.map((pid) => {
                const plan = PLANS[pid];
                const isCurrent = currentPlanId === pid;
                const price =
                  billingInterval === "yearly"
                    ? plan.priceYearlyInr
                    : plan.priceMonthlyInr;
                const priceSuffix = billingInterval === "yearly" ? "/yr" : "/mo";
                const tierRank = PLAN_IDS.indexOf(pid);
                const currentRank = PLAN_IDS.indexOf(currentPlanId);
                const isUpgrade = tierRank > currentRank;
                return (
                  <div
                    key={pid}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      border: isCurrent
                        ? "1px solid var(--violet)"
                        : "1px solid var(--border)",
                      background: "var(--input)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <strong style={{ fontSize: 16 }}>{plan.name}</strong>
                      {isCurrent && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "2px 8px",
                            borderRadius: 999,
                            background: "rgba(139, 92, 246, 0.2)",
                            color: "var(--violet)",
                          }}
                        >
                          Current
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 700 }}>
                      ₹{price.toLocaleString("en-IN")}
                      <span
                        className="muted"
                        style={{ fontSize: 13, fontWeight: 400 }}
                      >
                        {priceSuffix}
                      </span>
                    </div>
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: 0,
                        display: "grid",
                        gap: 6,
                        fontSize: 13,
                      }}
                    >
                      <li>
                        <Check size={13} style={{ marginRight: 6 }} />
                        {plan.storageLabel} private storage
                      </li>
                      <li>
                        <Check size={13} style={{ marginRight: 6 }} />
                        {pid === "pro"
                          ? `${plan.maxProjects} content projects (fair use)`
                          : `${plan.maxProjects} content projects`}
                      </li>
                      <li>
                        <Check size={13} style={{ marginRight: 6 }} />
                        {pid === "pro"
                          ? `${plan.maxTemplates} script templates (fair use)`
                          : `${plan.maxTemplates} script templates`}
                      </li>
                      <li>
                        <Check size={13} style={{ marginRight: 6 }} />
                        {plan.canExport
                          ? "JSON & CSV content export"
                          : "No content export"}
                      </li>
                      <li>
                        <Check size={13} style={{ marginRight: 6 }} />
                        {plan.prioritySupport
                          ? "Priority support"
                          : "Standard support"}
                      </li>
                    </ul>
                    <div style={{ marginTop: "auto", paddingTop: 6 }}>
                      {data.profile.isDemo ? (
                        <button
                          type="button"
                          className={
                            isUpgrade ? "btn primary small-btn" : "btn secondary small-btn"
                          }
                          style={{ width: "100%" }}
                          onClick={() => openAuth("signup")}
                        >
                          {pid === "free" ? "Start free" : `Get ${plan.name}`}
                        </button>
                      ) : isCurrent ? (
                        paidActive && data.profile.planStatus !== "cancelled" ? (
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            style={{ width: "100%" }}
                            disabled={working}
                            onClick={() => void cancelSubscription()}
                          >
                            {working ? "Cancelling…" : "Cancel subscription"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            style={{ width: "100%" }}
                            disabled
                          >
                            Active plan
                          </button>
                        )
                      ) : pid === "free" ? (
                        paidActive && data.profile.planStatus !== "cancelled" ? (
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            style={{ width: "100%" }}
                            disabled={working}
                            onClick={() => void cancelSubscription()}
                          >
                            {working ? "Cancelling…" : "Downgrade to Free"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn secondary small-btn"
                            style={{ width: "100%" }}
                            disabled
                          >
                            Free tier
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          className={
                            isUpgrade
                              ? "btn primary small-btn"
                              : "btn secondary small-btn"
                          }
                          style={{ width: "100%" }}
                          disabled={working}
                          onClick={() => void subscribe(pid)}
                        >
                          {working
                            ? "Starting checkout…"
                            : isUpgrade
                              ? `Upgrade to ${plan.name}`
                              : `Switch to ${plan.name}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {data.profile.isDemo && (
              <div className="inline-actions" style={{ marginTop: 14 }}>
                <button
                  className="btn primary"
                  onClick={() => openAuth("signup")}
                >
                  Create an account
                  <ChevronRight size={15} />
                </button>
              </div>
            )}

            <p className="muted" style={{ fontSize: 12, marginTop: 14 }}>
              By upgrading, you agree to our{" "}
              <Link href="/terms" style={{ color: "var(--violet)" }}>
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/refund" style={{ color: "var(--violet)" }}>
                Refund Policy
              </Link>
              . Plans activate automatically after Razorpay verifies payment.
            </p>
          </section>

          <section className="panel settings-section">
            <span className="library-icon tone-violet">
              <Download size={20} />
            </span>
            <h2>Export workspace data</h2>
            <p className="muted">
              {exportAllowed
                ? "Download a copy of your content ideas, scripts, hashtag collections, and manual analytics."
                : "Content export (JSON & CSV) is available on Starter (₹49/mo) and Pro (₹299/mo)."}
            </p>
            <div className="inline-actions" style={{ flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                className="btn secondary"
                disabled={!exportAllowed || exporting !== null || data.profile.isDemo}
                onClick={() => void exportWorkspace("json")}
              >
                {exporting === "json" ? (
                  <LoaderCircle className="spin" size={14} />
                ) : (
                  <Download size={14} />
                )}
                Export JSON
              </button>
              <button
                type="button"
                className="btn secondary"
                disabled={!exportAllowed || exporting !== null || data.profile.isDemo}
                onClick={() => void exportWorkspace("csv")}
              >
                {exporting === "csv" ? (
                  <LoaderCircle className="spin" size={14} />
                ) : (
                  <Download size={14} />
                )}
                Export CSV
              </button>
            </div>
          </section>

          <section className="panel settings-section">
            <span className="library-icon tone-violet">
              <History size={20} />
            </span>
            <h2>Billing history</h2>
            <p className="muted">
              Recent subscription and payment events verified by Razorpay.
            </p>
            {data.profile.isDemo ? (
              <p className="muted" style={{ fontSize: 13 }}>
                Sign in with a personal account to view billing history.
              </p>
            ) : historyLoading ? (
              <p className="muted" style={{ fontSize: 13 }}>
                <LoaderCircle
                  className="spin"
                  size={14}
                  style={{ marginRight: 6, verticalAlign: "middle" }}
                />
                Loading billing history…
              </p>
            ) : historyError ? (
              <div className="form-error" role="alert">
                {historyError}
              </div>
            ) : history.length === 0 ? (
              <p className="muted" style={{ fontSize: 13 }}>
                No billing events yet.
              </p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {history.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--border)",
                      background: "var(--input)",
                      fontSize: 13,
                    }}
                  >
                    <div>
                      <strong>{ev.eventType}</strong>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {formatPlanSummary(ev.payloadSummary)}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          color:
                            ev.status === "failed"
                              ? "#ef4444"
                              : "var(--violet)",
                        }}
                      >
                        {ev.status}
                      </span>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {new Date(ev.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : tab === "Workspace data" ? (
        <section className="panel settings-section">
          <h2>Export workspace data</h2>
          <p className="muted">Download your content, scripts, hashtags and analytics.</p>
          <div className="inline-actions">
            {(["json", "csv"] as const).map((format) => (
              <button key={format} type="button" className="btn secondary" disabled={exporting !== null || data.profile.isDemo} onClick={() => void exportWorkspace(format)}>
                {exporting === format ? <LoaderCircle className="spin" size={14} /> : <Download size={14} />} Export {format.toUpperCase()}
              </button>
            ))}
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
        </section>
      ) : tab !== "Account security" ? (
        <form className="panel settings-form" onSubmit={persist}>
          {tab === "Profile & workspace" ? (
            <>
              <div className="settings-section">
                <h2>Profile information</h2>
                <p className="muted">
                  Your personal details and creator profile.
                </p>
                <div className="profile-photo">
                  <Avatar name={name} src={avatar} size={66} />
                  <div>
                    <button
                      type="button"
                      className="btn secondary small-btn"
                      disabled={working}
                      onClick={() => input.current?.click()}
                    >
                      {working ? (
                        <LoaderCircle className="spin" size={14} />
                      ) : (
                        <Upload size={14} />
                      )}
                      Upload picture
                    </button>
                    <small>JPG, PNG, or WebP. Up to 5 MB.</small>
                  </div>
                  {avatar && (
                    <button
                      type="button"
                      className="text-btn subtle"
                      onClick={() => setAvatar("")}
                    >
                      Remove
                    </button>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    ref={input}
                    className="sr-only"
                    onChange={(e) => void changePicture(e.target.files?.[0])}
                  />
                </div>
                <div className="field-pair">
                  <Field label="Display name">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      maxLength={80}
                    />
                  </Field>
                  <Field label="Email address">
                    <input
                      type="text"
                      value={
                        data.profile.email || "Demo workspace · no email linked"
                      }
                      readOnly
                      className="readonly"
                    />
                  </Field>
                </div>
                <Field label="Creator bio">
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="A little about you and the content you create…"
                  />
                </Field>
              </div>
              <div className="settings-section">
                <h2>Workspace preferences</h2>
                <p className="muted">
                  Choose your studio name and the platforms you create for.
                </p>
                <Field label="Workspace name">
                  <input
                    required
                    maxLength={60}
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                  />
                </Field>
                <div className="field">
                  <span>Preferred content platforms</span>
                  <div className="platform-choices">
                    {PLATFORMS.map((p) => (
                      <CheckPill
                        key={p}
                        selected={platforms.includes(p)}
                        onClick={() =>
                          setPlatforms(
                            platforms.includes(p)
                              ? platforms.filter((v) => v !== p)
                              : [...platforms, p],
                          )
                        }
                      >
                        <Platform name={p} />
                      </CheckPill>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="settings-section">
              <h2>Theme preference</h2>
              <p className="muted">
                Choose the lighting for your workspace. Your preference is saved
                with your profile.
              </p>
              <div className="theme-choices">
                {["dark", "light"].map((t) => (
                  <button
                    type="button"
                    key={t}
                    className={`theme-choice ${theme === t ? "selected" : ""}`}
                    onClick={() => setTheme(t)}
                    aria-pressed={theme === t}
                  >
                    <span className={`theme-preview preview-${t}`}>
                      <i />
                      <span>
                        <b />
                        <em />
                        <em />
                        <strong />
                      </span>
                    </span>
                    <span className="theme-choice-label">
                      {t === "dark" ? <Moon size={16} /> : <Sun size={16} />}{" "}
                      {t === "dark" ? "Midnight" : "Daylight"}
                      <span className="spacer" />
                      {theme === t && <Check size={15} />}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="settings-footer">
            <span>
              <LockKeyhole size={12} />
              Private to your account
            </span>
            <button className="btn primary" disabled={busy || working}>
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Save size={15} />
              )}
              Save changes
            </button>
          </div>
        </form>
      ) : (
        <div className="form-stack">
          <section className="panel settings-section">
            <span className="library-icon tone-violet">
              <ShieldCheck size={22} />
            </span>
            <h2>
              {data.profile.isDemo
                ? "Your private demo workspace"
                : "Account security"}
            </h2>
            <p className="muted">
              {data.profile.isDemo
                ? "Your demo edits are saved privately in this browser. Create an account to start a fresh studio you can access anywhere."
                : `Signed in as ${data.profile.email}. Your content is isolated from every other workspace.`}
            </p>
            {data.profile.isDemo ? (
              <div className="inline-actions">
                <button
                  className="btn primary"
                  onClick={() => openAuth("signup")}
                >
                  Create an account
                  <ChevronRight size={15} />
                </button>
                <button
                  className="btn secondary"
                  onClick={() => openAuth("signin")}
                >
                  Sign in
                </button>
              </div>
            ) : (
              <form
                onSubmit={changePassword}
                className="password-form form-stack"
              >
                <Field label="Current password">
                  <input
                    name="current"
                    type="password"
                    autoComplete="current-password"
                    required
                    maxLength={128}
                  />
                </Field>
                <div className="field-pair">
                  <Field label="New password">
                    <input
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                    />
                  </Field>
                  <Field label="Confirm new password">
                    <input
                      name="confirm"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      required
                    />
                  </Field>
                </div>
                {error && (
                  <div className="form-error" role="alert">
                    {error}
                  </div>
                )}
                <button className="btn secondary" disabled={working}>
                  <KeyRound size={15} />
                  {working ? "Updating…" : "Update password"}
                </button>
              </form>
            )}
          </section>
          <section className="panel settings-section session-settings">
            <div>
              <h2>Current session</h2>
              <p className="muted">
                <CheckCheck size={14} />
                Active on this browser
              </p>
            </div>
            <button className="btn secondary" onClick={() => void logout()}>
              <LogOut size={15} />
              Sign out
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
