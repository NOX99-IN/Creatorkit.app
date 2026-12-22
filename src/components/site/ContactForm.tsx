"use client";
import { useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";

export default function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Could not send message.");
      setSent(true);
      e.currentTarget.reset();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="site-card"
        style={{ textAlign: "center", padding: "36px 24px" }}
      >
        <CheckCircle2
          size={32}
          aria-hidden="true"
          style={{ color: "#8ce4be", margin: "0 auto 12px" }}
        />
        <h3 style={{ marginBottom: 8 }}>Message received</h3>
        <p style={{ marginBottom: 20 }}>
          Thanks for reaching out. Your request has been logged for review. For
          urgent account issues, email{" "}
          <a
            href="mailto:biswaranjanpradhanbiswa86@gmail.com"
            className="site-inline-link"
          >
            biswaranjanpradhanbiswa86@gmail.com
          </a>
          .
        </p>
        <button
          type="button"
          className="site-btn site-btn-secondary"
          onClick={() => setSent(false)}
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="site-card"
      style={{ display: "flex", flexDirection: "column", gap: 16 }}
      aria-busy={busy}
    >
      <label className="field">
        <span>Your name</span>
        <input name="name" required maxLength={100} placeholder="Your name" />
      </label>
      <label className="field">
        <span>Email address</span>
        <input name="email" type="email" required maxLength={254} placeholder="you@example.com" />
      </label>
      <label className="field">
        <span>Subject</span>
        <input name="subject" required maxLength={160} placeholder="Billing, account deletion, bug report…" />
      </label>
      <label className="field">
        <span>Message</span>
        <textarea name="message" required rows={5} maxLength={4000} placeholder="How can we help?" />
      </label>
      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}
      <button type="submit" disabled={busy} className="site-btn site-btn-primary">
        {busy ? (
          <LoaderCircle size={16} className="spin" aria-hidden="true" />
        ) : (
          <Send size={15} aria-hidden="true" />
        )}
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
