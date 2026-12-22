import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy · CreatorKit",
  description:
    "How CreatorKit collects, stores, isolates, and deletes your account data, content, uploaded images, and manually entered performance metrics.",
};

export default function PrivacyPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <div className="site-legal-wrap">
          <div className="site-legal-notice">
            <strong>TODO (Owner review required before launch):</strong> This is a
            plain-language draft written for an India-based SaaS. Review it with
            qualified legal counsel before accepting live payments.
          </div>

          <h1>Privacy Policy</h1>
          <span className="site-legal-updated">Last updated: December 2026</span>

          <p>
            CreatorKit is designed to keep your creative work private. This policy
            explains what data we collect, why we collect it, and how you can
            control or delete it.
          </p>

          <h2>1. Data we collect</h2>
          <ul>
            <li>
              <strong>Account &amp; profile:</strong> Email address, display name,
              creator bio, preferred platforms, theme preference, and workspace
              name.
            </li>
            <li>
              <strong>Workspace content:</strong> Content ideas, scheduled posts,
              scripts, reusable templates, hashtag collections, and activity log
              entries that you create.
            </li>
            <li>
              <strong>Uploaded images:</strong> JPEG, PNG, or WebP thumbnails and
              profile images you upload. Images are validated, stripped of metadata,
              and re-encoded to WebP.
            </li>
            <li>
              <strong>Manually entered performance data:</strong> Views, likes,
              comments, and follower counts that you type into the manual
              performance tracker. We do not connect to third-party social media
              analytics APIs.
            </li>
            <li>
              <strong>Billing metadata:</strong> When paid plans are enabled via
              Razorpay, we store your plan tier, subscription status, renewal date,
              and Razorpay customer/subscription identifiers. Card, UPI, and bank
              details are handled directly by Razorpay and never stored on our
              servers.
            </li>
            <li>
              <strong>Support messages:</strong> Name, email, subject, and message
              when you submit the contact form.
            </li>
          </ul>

          <h2>2. How data is stored &amp; protected</h2>
          <p>
            Data is stored in PostgreSQL (hosted on Supabase when configured).
            Every authenticated workspace query runs under a restricted database
            role with PostgreSQL row-level security (RLS) so one user cannot read
            or modify another user’s workspace or media. Private images are served
            only through authenticated, owner-checked routes and are never placed
            in public buckets.
          </p>

          <h2>3. Cookies &amp; tracking</h2>
          <p>
            We use essential, HTTP-only session cookies solely to keep you signed
            in and remember sign-out state. We do not use advertising cookies,
            cross-site trackers, or sell your personal data.
          </p>

          <h2>4. Service providers</h2>
          <p>
            Depending on deployment configuration, CreatorKit relies on hosting
            (Vercel), database &amp; optional authentication (Supabase),
            transactional email (SMTP provider such as Resend or Brevo), and
            payment processing (Razorpay).
          </p>

          <h2>5. Demo workspaces &amp; retention</h2>
          <p>
            Demo workspaces created by clicking “Try demo” or visiting{" "}
            <code>/app</code> are isolated per browser session. Unused demo
            workspaces and their images are scheduled for automatic cleanup after
            7 days of inactivity.
          </p>

          <h2>6. Account deletion &amp; data requests</h2>
          <p>
            You may request a copy of your data or permanent deletion of your
            account and all associated workspace records and images at any time by
            emailing{" "}
            <a href="mailto:biswaranjanpradhanbiswa86@gmail.com">
              biswaranjanpradhanbiswa86@gmail.com
            </a> or using
            our <Link href="/contact">Contact page</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
