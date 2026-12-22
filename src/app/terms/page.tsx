import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Terms and Conditions · CreatorKit",
  description:
    "Terms governing the use of CreatorKit, user accounts, content ownership, subscriptions, and acceptable use.",
};

export default function TermsPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <div className="site-legal-wrap">
          <div className="site-legal-notice">
            <strong>TODO (Owner review required before launch):</strong> This is a
            plain-language draft written for an India-based SaaS. Confirm governing
            law, jurisdiction, and operator legal name before launching publicly.
          </div>

          <h1>Terms &amp; Conditions</h1>
          <span className="site-legal-updated">Last updated: December 2026</span>

          <p>
            By creating an account or using CreatorKit, you agree to these Terms.
            If you do not agree, please do not use the service.
          </p>

          <h2>1. Your account</h2>
          <p>
            You are responsible for maintaining the confidentiality of your login
            credentials and for activity that occurs under your account. You must
            provide a valid email address and keep your password secure.
          </p>

          <h2>2. Your content</h2>
          <p>
            You retain full ownership of all ideas, scripts, hashtag collections,
            uploaded images, and performance records you store in CreatorKit. We do
            not claim ownership of your content or publish it publicly.
          </p>

          <h2>3. Acceptable use</h2>
          <ul>
            <li>Do not upload illegal, harmful, or infringing media.</li>
            <li>Do not attempt to bypass authentication, RLS, rate limits, or plan storage limits.</li>
            <li>Do not abuse demo workspace creation or interfere with service availability.</li>
          </ul>

          <h2>4. Plans, limits, and subscriptions</h2>
          <p>
            CreatorKit offers three plans billed in INR via Razorpay when live
            billing is enabled:
          </p>
          <ul>
            <li>
              <strong>Free (₹0 / month):</strong> 25 MB private media storage,
              up to 25 content projects, and up to 3 script templates.
            </li>
            <li>
              <strong>Starter (₹49 / month or ₹499 / year):</strong> 250 MB
              private media storage, up to 200 content projects, up to 25 script
              templates, and JSON/CSV workspace export.
            </li>
            <li>
              <strong>Pro (₹299 / month or ₹2,999 / year):</strong> 1 GB private
              media storage, unlimited content projects and script templates
              under fair use (5,000 projects / 500 templates), JSON/CSV workspace
              export, and priority email support.
            </li>
          </ul>
          <p>
            Limits are enforced on the server. We may update pricing with
            reasonable advance notice.
          </p>

          <h2>5. Availability &amp; liability</h2>
          <p>
            We work to keep CreatorKit reliable and backed up, but the service is
            provided “as is” without uninterrupted-uptime guarantees. To the
            maximum extent permitted by applicable law, CreatorKit is not liable
            for indirect or consequential losses arising from use of the service.
          </p>

          <h2>6. Contact</h2>
          <p>
            Questions about these Terms? Email{" "}
            <a href="mailto:biswaranjanpradhanbiswa86@gmail.com">
              biswaranjanpradhanbiswa86@gmail.com
            </a> or visit our{" "}
            <Link href="/contact">Contact page</Link>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
