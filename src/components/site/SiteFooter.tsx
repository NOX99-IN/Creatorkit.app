import Link from "next/link";
import { Brand } from "@/components/ui";
import { APP_VERSION } from "@/lib/releases";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-grid">
        <div className="site-footer-brand">
          <Link href="/" className="site-brand-link" aria-label="CreatorKit home">
            <Brand />
          </Link>
          <p className="site-footer-tagline">
            One calm, private workspace to plan content, write scripts, organize
            hashtag sets, store media, and track performance manually.
          </p>
          <span className="site-footer-meta">
            v{APP_VERSION} · Private by default
          </span>
        </div>

        <nav className="site-footer-col" aria-label="Product links">
          <h3>Product</h3>
          <Link href="/features">Features</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/download">Download</Link>
          <Link href="/app">Try demo</Link>
        </nav>

        <nav className="site-footer-col" aria-label="Account links">
          <h3>Account</h3>
          <Link href="/signup">Start free</Link>
          <Link href="/signin">Sign in</Link>
          <Link href="/app/settings">Settings</Link>
        </nav>

        <nav className="site-footer-col" aria-label="Legal and support links">
          <h3>Legal &amp; Support</h3>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms &amp; Conditions</Link>
          <Link href="/refund">Refund Policy</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>

      <div className="site-container site-footer-bottom">
        <span>© {new Date().getFullYear()} CreatorKit. All rights reserved.</span>
        <div className="site-footer-bottom-links">
          <Link href="/api/health">System status</Link>
          <Link href="/download">Release notes</Link>
        </div>
      </div>
    </footer>
  );
}
