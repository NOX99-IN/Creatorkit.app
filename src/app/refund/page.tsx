import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy · CreatorKit",
  description:
    "Clear cancellation, billing cycle, and refund request terms for CreatorKit Starter and Pro subscriptions.",
};

export default function RefundPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <div className="site-legal-wrap">
          <div className="site-legal-notice">
            <strong>TODO (Owner review required before launch):</strong> Ensure
            these refund timelines match your actual Razorpay merchant settings and
            business policy before going live.
          </div>

          <h1>Refund &amp; Cancellation Policy</h1>
          <span className="site-legal-updated">Last updated: December 2026</span>

          <p>CreatorKit is currently free. New paid subscriptions are paused. If you have a question about a previous charge, please use the contact details below.</p>

          <h2>1. Free plan</h2>
          <p>
            The CreatorKit Free plan costs ₹0 and requires no payment method. You
            can stop using it or request account deletion at any time.
          </p>

          <h2>2. Cancelling a Starter or Pro subscription</h2>
          <p>
            You can cancel your Starter or Pro subscription at any time from{" "}
            <strong>Settings → Billing</strong> inside the app. Cancellation stops
            future automatic renewals at the end of your current billing cycle.
            Your workspace remains accessible and reverts to the Free plan tier
            after the paid period ends.
          </p>

          <h2>3. Refund eligibility</h2>
          <ul>
            <li>
              <strong>Duplicate or erroneous charges:</strong> If you were charged
              twice or billed in error, contact us and we will issue a full refund
              for the erroneous charge after verification.
            </li>
            <li>
              <strong>First-time paid subscription requests:</strong> If you run
              into a technical issue preventing you from using Starter or Pro
              within 7 days of your initial payment, reach out so we can resolve
              it or review a refund.
            </li>
            <li>
              <strong>Partial billing cycles:</strong> Payments for elapsed
              portions of a billing cycle are generally non-refundable after
              cancellation unless required by applicable law.
            </li>
          </ul>

          <h2>4. How to request a refund</h2>
          <p>
            Email{" "}
            <a href="mailto:biswaranjanpradhanbiswa86@gmail.com">
              biswaranjanpradhanbiswa86@gmail.com
            </a> or
            submit a ticket via our <Link href="/contact">Contact page</Link> with
            your account email, payment date, and Razorpay payment/subscription ID.
            Approved refunds are processed back to the original payment method
            through Razorpay (typically 5–7 business days depending on your bank).
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
