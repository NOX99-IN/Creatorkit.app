import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus, ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Pricing · CreatorKit",
  description:
    "Simple Free (₹0/mo), Starter (₹49/mo), and Pro (₹299/mo) plans for CreatorKit. Compare storage, project limits, script templates, workspace export, and support.",
};

const COMPARISON_ROWS: {
  feature: string;
  free: string | boolean;
  starter: string | boolean;
  pro: string | boolean;
}[] = [
  { feature: "Monthly price (INR)", free: "₹0 / mo", starter: "₹49 / mo", pro: "₹299 / mo" },
  { feature: "Yearly price (INR)", free: "₹0 / yr", starter: "₹499 / yr", pro: "₹2,999 / yr" },
  { feature: "Private media storage", free: "25 MB", starter: "250 MB", pro: "1 GB" },
  { feature: "Content projects", free: "25", starter: "200", pro: "Unlimited (fair use)" },
  { feature: "Script templates", free: "3", starter: "25", pro: "Unlimited (fair use)" },
  { feature: "Workspace export (JSON / CSV)", free: false, starter: true, pro: true },
  { feature: "Content planner & calendar", free: true, starter: true, pro: true },
  { feature: "Script & hashtag managers", free: true, starter: true, pro: true },
  { feature: "Manual performance tracker", free: true, starter: true, pro: true },
  { feature: "Installable PWA (Web & Android)", free: true, starter: true, pro: true },
  { feature: "Priority email support", free: false, starter: false, pro: true },
];

function CellValue({ value }: { value: string | boolean }) {
  if (typeof value === "boolean") {
    return value ? (
      <span className="site-check-icon" aria-label="Included">
        <Check size={16} aria-hidden="true" />
      </span>
    ) : (
      <span className="site-muted-icon" aria-label="Not included">
        <Minus size={16} aria-hidden="true" />
      </span>
    );
  }
  return <>{value}</>;
}

export default function PricingPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <section className="site-hero" style={{ paddingBottom: 40 }}>
          <div className="site-container">
            <span className="site-eyebrow">Pricing</span>
            <h1>
              Honest plans that <span>grow with your studio.</span>
            </h1>
            <p className="site-hero-sub">
              Every core planning feature is included in Free. Upgrade to Starter
              or Pro for more private media storage, higher limits, workspace
              export, and priority support. Prices shown in INR.
            </p>
          </div>
        </section>

        <section className="site-section" style={{ paddingTop: 16 }}>
          <div className="site-container">
            <div className="site-pricing-grid">
              {/* FREE */}
              <div className="site-card site-pricing-card">
                <div className="site-pricing-head">
                  <span className="site-badge site-badge-soon">Free</span>
                </div>
                <div className="site-price-amount">
                  ₹0 <span>/ mo</span>
                </div>
                <p className="site-price-sub">₹0 / year · Forever free</p>
                <p>Everything a solo creator needs to plan and ship consistently.</p>
                <ul className="site-price-list">
                  <li><Check size={16} aria-hidden="true" /> 25 MB private media storage</li>
                  <li><Check size={16} aria-hidden="true" /> 25 content projects</li>
                  <li><Check size={16} aria-hidden="true" /> 3 script templates</li>
                  <li><Check size={16} aria-hidden="true" /> Content planner &amp; drag-and-drop calendar</li>
                  <li><Check size={16} aria-hidden="true" /> Hashtag collections &amp; one-click copy</li>
                  <li><Check size={16} aria-hidden="true" /> Manual performance tracker</li>
                  <li><Check size={16} aria-hidden="true" /> Installable PWA on Web &amp; Android</li>
                </ul>
                <Link
                  href="/signup"
                  className="site-btn site-btn-secondary"
                  style={{ width: "100%" }}
                >
                  Start free
                </Link>
              </div>

              {/* STARTER */}
              <div className="site-card site-card-highlight site-pricing-card">
                <div className="site-pricing-head">
                  <span className="site-badge site-badge-violet">Starter</span>
                  <span className="site-badge site-badge-live">Popular</span>
                </div>
                <div className="site-price-amount">
                  ₹49 <span>/ mo</span>
                </div>
                <p className="site-price-sub">₹499 / year</p>
                <p>Built for consistent creators managing a growing calendar.</p>
                <ul className="site-price-list">
                  <li><Check size={16} aria-hidden="true" /> 250 MB private media storage</li>
                  <li><Check size={16} aria-hidden="true" /> 200 content projects</li>
                  <li><Check size={16} aria-hidden="true" /> 25 script templates</li>
                  <li><Check size={16} aria-hidden="true" /> Workspace export (JSON / CSV)</li>
                  <li><Check size={16} aria-hidden="true" /> Everything in Free</li>
                  <li><Check size={16} aria-hidden="true" /> Cancel or change plan anytime</li>
                </ul>
                <Link
                  href="/app/settings"
                  className="site-btn site-btn-primary"
                  style={{ width: "100%" }}
                >
                  Choose Starter in Settings
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>

              {/* PRO */}
              <div className="site-card site-pricing-card">
                <div className="site-pricing-head">
                  <span className="site-badge site-badge-violet">Pro</span>
                </div>
                <div className="site-price-amount">
                  ₹299 <span>/ mo</span>
                </div>
                <p className="site-price-sub">₹2,999 / year</p>
                <p>For high-output creators who want maximum headroom and priority help.</p>
                <ul className="site-price-list">
                  <li><Check size={16} aria-hidden="true" /> 1 GB private media storage</li>
                  <li><Check size={16} aria-hidden="true" /> Unlimited content projects (fair use)</li>
                  <li><Check size={16} aria-hidden="true" /> Unlimited script templates (fair use)</li>
                  <li><Check size={16} aria-hidden="true" /> Workspace export (JSON / CSV)</li>
                  <li><Check size={16} aria-hidden="true" /> Priority email support</li>
                  <li><Check size={16} aria-hidden="true" /> Manage billing anytime in Settings</li>
                </ul>
                <Link
                  href="/app/settings"
                  className="site-btn site-btn-secondary"
                  style={{ width: "100%" }}
                >
                  Choose Pro in Settings
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <p style={{ fontSize: 12, marginTop: 16, color: "#9e9fb4", textAlign: "center" }}>
              Paid plans are processed via Razorpay once live billing keys are configured by the operator. All limits are enforced server-side.
            </p>

            {/* Feature comparison table */}
            <div className="site-compare-wrap" role="region" aria-label="Plan feature comparison">
              <table className="site-compare-table">
                <thead>
                  <tr>
                    <th scope="col">Feature</th>
                    <th scope="col">Free</th>
                    <th scope="col" className="is-popular">Starter</th>
                    <th scope="col">Pro</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td>{row.feature}</td>
                      <td><CellValue value={row.free} /></td>
                      <td className="is-popular"><CellValue value={row.starter} /></td>
                      <td><CellValue value={row.pro} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p style={{ fontSize: 12, marginTop: 12, color: "#8f90a6" }}>
              Fair use on Pro supports up to 5,000 content projects and 500 script templates per workspace to keep performance fast for everyone.
            </p>

            <div className="site-card site-split-card" style={{ marginTop: 28 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12, maxWidth: 620 }}>
                <ShieldCheck size={20} style={{ color: "#b496f2", flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Clear billing &amp; refund terms</h3>
                  <p>
                    Plan limits are enforced server-side. Review our{" "}
                    <Link href="/terms" className="site-inline-link">Terms</Link>,{" "}
                    <Link href="/privacy" className="site-inline-link">Privacy Policy</Link>, and{" "}
                    <Link href="/refund" className="site-inline-link">Refund Policy</Link>{" "}
                    before subscribing.
                  </p>
                </div>
              </div>
              <Link href="/contact" className="site-btn site-btn-secondary">
                Ask a question
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
