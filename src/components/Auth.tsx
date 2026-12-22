"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";
import type { Workspace } from "@/lib/types";
import { api } from "./studio-context";
import { Brand, Field } from "./ui";
export default function AuthForm({
  initialMode,
  onSuccess,
  onDemo,
  standalone = false,
}: {
  initialMode: "signin" | "signup";
  onSuccess: (d: Workspace) => void;
  onDemo?: () => Promise<void>;
  standalone?: boolean;
}) {
  const [mode, setMode] = useState(initialMode),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [needsVerify, setNeedsVerify] = useState(false),
    [lastEmail, setLastEmail] = useState(""),
    [message, setMessage] = useState(() => {
      if (typeof window !== "undefined") {
        if (
          new URLSearchParams(window.location.search).get("verification") ===
          "retry"
        ) {
          return "Your confirmation link could not be completed in this browser. Try signing in, or open the latest link in the browser where you signed up.";
        }
      }
      return "";
    }),
    [visible, setVisible] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setNeedsVerify(false);
    const values = Object.fromEntries(new FormData(e.currentTarget).entries());
    const submittedEmail = String(values.email || "").trim().toLowerCase();
    setLastEmail(submittedEmail);
    try {
      const r = await api("/api/session", { action: mode, ...values });
      if (r.workspace) onSuccess(r.workspace);
      else {
        setMessage(r.message);
        setMode("signin");
      }
    } catch (e) {
      const errMsg = (e as Error).message;
      setError(errMsg);
      if (/verify your email/i.test(errMsg)) setNeedsVerify(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`auth-form-wrap ${standalone ? "standalone" : ""}`}>
      {standalone && <Brand />}
      <div className="auth-heading">
        <span className="eyebrow">
          <i className="eyebrow-dash" />
          YOUR CREATIVE WORKSPACE
        </span>
        <h1>
          {mode === "signin" ? "Welcome back." : "Make room for your ideas."}
        </h1>
        <p>
          {mode === "signin"
            ? "Sign in to pick up right where you left off."
            : "Create your private studio and start planning your next story."}
        </p>
      </div>
      <form className="form-stack" onSubmit={submit}>
        {mode === "signup" && (
          <Field label="Your name">
            <input
              name="name"
              placeholder="Alex Morgan"
              autoComplete="name"
              required
              maxLength={80}
            />
          </Field>
        )}
        <Field label="Email address">
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            maxLength={254}
          />
        </Field>
        <Field
          label="Password"
          hint={mode === "signup" ? "Use at least 8 characters." : undefined}
        >
          <span className="password-field">
            <input
              type={visible ? "text" : "password"}
              name="password"
              placeholder={
                mode === "signup"
                  ? "Create a strong password"
                  : "Enter your password"
              }
              minLength={mode === "signup" ? 8 : 1}
              maxLength={128}
              required
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </Field>
        {mode === "signin" && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: -4 }}>
            <Link
              href="/forgot-password"
              style={{
                fontSize: 12,
                color: "var(--violet)",
                textDecoration: "none",
              }}
            >
              Forgot password?
            </Link>
          </div>
        )}
        {error && (
          <div role="alert" className="form-error">
            {error}
            {needsVerify && lastEmail && (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const r = await api("/api/session", {
                        action: "resend",
                        email: lastEmail,
                      });
                      setError("");
                      setNeedsVerify(false);
                      setMessage(r.message);
                    } catch (err) {
                      setError((err as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                  style={{
                    color: "var(--violet)",
                    textDecoration: "underline",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  Resend verification email
                </button>
              </div>
            )}
          </div>
        )}
        {message && (
          <div className="success-banner">
            <CheckCircle2 size={16} />
            {message}
          </div>
        )}
        <button className="btn primary auth-submit" disabled={busy}>
          {busy ? (
            <LoaderCircle size={16} className="spin" />
          ) : (
            <>
              {mode === "signin"
                ? "Sign in to CreatorKit"
                : "Create my workspace"}
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
      <p className="auth-switch">
        {mode === "signin" ? "New to CreatorKit?" : "Already have an account?"}{" "}
        <button
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError("");
            setMessage("");
          }}
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>
      {onDemo && (
        <div className="auth-demo">
          <button
            className="btn secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onDemo();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Explore a demo workspace
            <ArrowRight size={14} />
          </button>
        </div>
      )}
      <span className="auth-privacy">
        <LockKeyhole size={12} style={{ flexShrink: 0 }} />
        <span>
          Your workspace is private by default. By continuing you agree to our{" "}
          <Link href="/terms">Terms</Link>,{" "}
          <Link href="/privacy">Privacy Policy</Link>, and{" "}
          <Link href="/refund">Refund Policy</Link>.
        </span>
      </span>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const email = String(new FormData(e.currentTarget).get("email") || "");
    try {
      const r = await api("/api/auth/reset", { action: "request", email });
      setMessage(
        r.message ||
          "If an account exists for that email, we’ve sent a password reset link.",
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-form-wrap standalone">
      <Brand />
      <div className="auth-heading">
        <span className="eyebrow">
          <i className="eyebrow-dash" />
          ACCOUNT RECOVERY
        </span>
        <h1>Reset your password.</h1>
        <p>
          Enter the email linked to your CreatorKit account and we’ll send you a
          password reset link if an account exists.
        </p>
      </div>
      <form className="form-stack" onSubmit={submit}>
        <Field label="Email address">
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            maxLength={254}
          />
        </Field>
        {error && (
          <div role="alert" className="form-error">
            {error}
          </div>
        )}
        {message && (
          <div className="success-banner" role="status">
            <CheckCircle2 size={16} />
            {message}
          </div>
        )}
        <button className="btn primary auth-submit" disabled={busy}>
          {busy ? (
            <LoaderCircle size={16} className="spin" />
          ) : (
            <>
              Send reset link
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
      <p className="auth-switch">
        <Link
          href="/signin"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            color: "var(--violet)",
            fontWeight: 500,
          }}
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </p>
      <span className="auth-privacy">
        <LockKeyhole size={12} />
        For your security, we always show the same confirmation message whether
        or not an account exists.
      </span>
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);

  const hasValidShape = /^[a-f0-9]{64}$/.test(token);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password") || "");
    const confirmPassword = String(data.get("confirmPassword") || "");

    if (!hasValidShape) {
      setError("This reset link is invalid or has expired.");
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError("Use a password between 8 and 128 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const r = await api("/api/auth/reset", {
        action: "confirm",
        token,
        password,
      });
      setMessage(
        r.message ||
          "Your password has been updated. You can now sign in with your new password.",
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-form-wrap standalone">
      <Brand />
      <div className="auth-heading">
        <span className="eyebrow">
          <i className="eyebrow-dash" />
          ACCOUNT RECOVERY
        </span>
        <h1>Choose a new password.</h1>
        <p>
          Set a strong password for your CreatorKit account. All existing
          sessions will be signed out.
        </p>
      </div>
      {!hasValidShape ? (
        <div role="alert" className="form-error" style={{ marginBottom: 16 }}>
          This reset link is invalid or missing. Request a new password reset
          link to continue.
        </div>
      ) : message ? (
        <div className="success-banner" role="status" style={{ marginBottom: 16 }}>
          <CheckCircle2 size={16} />
          {message}
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <Field label="New password" hint="Use at least 8 characters.">
            <span className="password-field">
              <input
                type={visible ? "text" : "password"}
                name="password"
                placeholder="Create a strong password"
                minLength={8}
                maxLength={128}
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </Field>
          <Field label="Confirm new password">
            <input
              type={visible ? "text" : "password"}
              name="confirmPassword"
              placeholder="Re-enter your new password"
              minLength={8}
              maxLength={128}
              required
              autoComplete="new-password"
            />
          </Field>
          {error && (
            <div role="alert" className="form-error">
              {error}
            </div>
          )}
          <button className="btn primary auth-submit" disabled={busy}>
            {busy ? (
              <LoaderCircle size={16} className="spin" />
            ) : (
              <>
                Update password
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      )}
      <p className="auth-switch">
        {!hasValidShape ? (
          <Link
            href="/forgot-password"
            style={{ color: "var(--violet)", fontWeight: 500 }}
          >
            Request a new reset link
          </Link>
        ) : (
          <Link
            href="/signin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--violet)",
              fontWeight: 500,
            }}
          >
            <ArrowLeft size={14} />
            Back to sign in
          </Link>
        )}
      </p>
      <span className="auth-privacy">
        <LockKeyhole size={12} />
        Reset links expire after 30 minutes and can only be used once.
      </span>
    </div>
  );
}
