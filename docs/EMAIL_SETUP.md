# Transactional Email Setup

CreatorKit supports configurable transactional email via **SMTP** (preferred) or the **Resend HTTP API** fallback, implemented in [`src/lib/email.ts`](../src/lib/email.ts). If neither provider is configured, `sendEmail()` gracefully returns `{ sent: false, reason: "Email provider not configured" }` without throwing or leaking secrets.

---

## CreatorKit Environment Variables

Set these **server-only** variables in your deployment environment (never prefix with `NEXT_PUBLIC_` and never commit them to Git):

```env
# Canonical HTTPS origin used in password reset & email confirmation links
APP_URL=https://creatorkit.app

# Option A: Custom SMTP (preferred — works with Resend SMTP or Brevo SMTP)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=CreatorKit <support@YOURDOMAIN>

# Option B: Resend HTTP API fallback (used if SMTP is not set or fails)
RESEND_API_KEY=
```

> **Note:** `SMTP_FROM` is used for both SMTP and the Resend HTTP API fallback. Use a sender address on a domain you have verified with your provider.

---

## Option A: Resend

### 1. Verify your domain
1. Create an account at [resend.com](https://resend.com).
2. Go to **Domains → Add Domain** and enter your domain (e.g. `creatorkit.app`).
3. Add the displayed **DKIM**, **SPF**, and **DMARC** DNS records at your DNS provider.
4. Wait until the domain status shows **Verified**.

### 2. Create an API key
1. Go to **API Keys → Create API Key**.
2. Grant **Sending access** scoped to your verified domain.
3. Copy the key (`re_...`).

### 3. Configure CreatorKit

**Via Resend HTTP API fallback (simplest for serverless):**
```env
SMTP_FROM=CreatorKit <support@YOURDOMAIN>
RESEND_API_KEY=re_your_api_key
```

**Or via Resend SMTP:**
```env
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASS=re_your_api_key
SMTP_FROM=CreatorKit <support@YOURDOMAIN>
```

---

## Option B: Brevo SMTP

### 1. Verify your sender domain
1. Create an account at [brevo.com](https://www.brevo.com).
2. Go to **Senders, Domains & Dedicated IPs → Domains → Add a domain**.
3. Add the **DKIM** and **DMARC** DNS records Brevo provides and click **Verify**.
4. Add and verify your sender address (e.g. `support@YOURDOMAIN`).

### 2. Generate SMTP credentials
1. Go to **SMTP & API → SMTP**.
2. Copy your **SMTP Server** (`smtp-relay.brevo.com`), **Port** (`587`), and **Login** (your Brevo SMTP login email).
3. Click **Generate a new SMTP key** and copy the password.

### 3. Configure CreatorKit
```env
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=your-brevo-smtp-login
SMTP_PASS=your-brevo-smtp-key
SMTP_FROM=CreatorKit <support@YOURDOMAIN>
```

---

## Supabase Auth Configuration (When Hosted Auth Is Enabled)

When `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set, Supabase Auth sends signup confirmation and password recovery emails directly. Configure custom SMTP in Supabase so emails come from your domain instead of Supabase's rate-limited default sender:

1. Open **Supabase Dashboard → Project Settings → Authentication → SMTP Settings**.
2. Toggle **Enable Custom SMTP**.
3. Enter the same credentials from Option A or Option B:
   - **Resend SMTP:** Host `smtp.resend.com`, Port `465`, Username `resend`, Password `re_your_api_key`
   - **Brevo SMTP:** Host `smtp-relay.brevo.com`, Port `587`, Username `<brevo-smtp-login>`, Password `<brevo-smtp-key>`
   - **Sender email:** `support@YOURDOMAIN`
   - **Sender name:** `CreatorKit`
4. Under **Authentication → URL Configuration**:
   - **Site URL:** `https://YOURDOMAIN` (must match `APP_URL`)
   - **Redirect URLs:** add `https://YOURDOMAIN/auth/callback` (and `http://localhost:3000/auth/callback` for local development).

---

## Password Reset Flow Behavior

- **Endpoint:** `POST /api/auth/reset`
  - `action: "request"` — validates email, enforces per-email and per-IP rate limits, checks CSRF via `readJson`, and always returns the same generic message to prevent user enumeration.
    - **Supabase Auth mode:** calls `supabase.auth.resetPasswordForEmail(...)`.
    - **Local scrypt auth mode:** stores a SHA-256 digest of a 32-byte random token in `password_reset_tokens` (30-minute TTL) and emails a reset link via `sendEmail()`.
  - `action: "confirm"` — placeholder endpoint with rate limiting, CSRF check, and input validation (returns `501` until recovery confirmation is enabled).
- **UI:** `/forgot-password` (public, `noindex`) linked from the Sign In form in `src/components/Auth.tsx`.

## Security Checklist

- Never hardcode SMTP passwords or Resend API keys in source code.
- Always configure SPF, DKIM, and DMARC records to keep password reset emails out of spam.
- Monitor failed sends in server logs under `[CreatorKit Email]` and `[CreatorKit Reset]` (secrets and raw tokens are never logged).
