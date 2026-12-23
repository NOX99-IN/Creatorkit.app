import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Pricing · CreatorKit",
  description: "CreatorKit is currently free. Explore the complete creator workspace without a subscription.",
};

export default function PricingPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <section className="site-hero">
          <div className="site-container">
            <span className="site-eyebrow">Pricing</span>
            <h1>CreatorKit is <span>free to use.</span></h1>
            <p className="site-hero-sub">All workspace features are available without a paid subscription.</p>
          </div>
        </section>
        <section className="site-section">
          <div className="site-container">
            <div className="site-card site-pricing-card" style={{ maxWidth: 480 }}>
              <span className="site-badge site-badge-live">Free</span>
              <div className="site-price-amount">₹0 <span>/ mo</span></div>
              <ul className="site-price-list">
                {["1 GB private media storage", "Up to 5,000 content projects", "Up to 500 script templates", "Planner, calendar, scripts and hashtags", "Manual analytics and JSON/CSV export"].map(item => (
                  <li key={item}><Check size={16} aria-hidden="true" /> {item}</li>
                ))}
              </ul>
              <Link href="/signup" className="site-btn site-btn-primary">Start free</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
