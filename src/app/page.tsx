import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Check,
  FileText,
  Hash,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  Monitor,
  Smartphone,
  Sparkles,
  Users,
  Video,
  Globe,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { PLATFORM_RELEASES } from "@/lib/releases";

export const metadata: Metadata = {
  title: "CreatorKit — Plan, script and track your content in one calm workspace",
  description:
    "CreatorKit brings your content calendar, scripts, hashtag sets, private media library, and manual performance tracker together in one focused workspace.",
};

const FEATURES = [
  {
    icon: LayoutGrid,
    title: "Content planner",
    description:
      "Capture ideas fast and move every post from Idea to Draft, Scheduled, and Published with filters, tags, and grid or list views.",
  },
  {
    icon: CalendarDays,
    title: "Publishing calendar",
    description:
      "See your whole month or week at a glance. Drag and drop scheduled items between dates or create posts right on a day.",
  },
  {
    icon: FileText,
    title: "Script manager",
    description:
      "Structure hooks, intros, body sections, and conclusions in organized folders. Turn any strong script into a reusable template.",
  },
  {
    icon: Hash,
    title: "Hashtag manager",
    description:
      "Group proven hashtag collections by topic or campaign, search in seconds, and copy full sets to your clipboard in one click.",
  },
  {
    icon: ImageIcon,
    title: "Private media library",
    description:
      "Upload JPEG, PNG, or WebP thumbnails and reference images. Every file is validated, re-encoded, and accessible only to your account.",
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: "Manual performance tracker",
    description:
      "Log views, likes, comments, and new followers yourself after publishing. Filter by platform or period and review engagement rate trends.",
  },
];

const AUDIENCE = [
  {
    icon: Video,
    title: "YouTubers",
    description:
      "Manage long-form ideas, structured video scripts, thumbnail uploads, and upload schedules without juggling spreadsheets.",
  },
  {
    icon: Smartphone,
    title: "Reels & Shorts creators",
    description:
      "Batch hooks, keep hashtag sets ready for one-click copy, and track daily posting consistency across Instagram and TikTok.",
  },
  {
    icon: Users,
    title: "Small content teams",
    description:
      "Keep drafts, scripts, covers, and manually logged results in one calm, clutter-free studio built for focused execution.",
  },
];

const FAQS = [
  {
    q: "Is my content and media private?",
    a: "Yes. Every workspace is isolated at the database level using PostgreSQL row-level security and a restricted database role. Uploaded images are re-encoded and served only through authenticated, owner-checked routes — never from a public bucket.",
  },
  {
    q: "Are the analytics connected to YouTube or Instagram?",
    a: "No. CreatorKit includes a manual performance tracker where you log views, likes, comments, and new followers yourself. That means no third-party account permissions or fragile API tokens are required.",
  },
  {
    q: "Can I install CreatorKit on my phone or computer?",
    a: "Yes. You can install the CreatorKit web app (PWA) directly from Chrome, Edge, or Safari on Android, Windows, and macOS. A Windows desktop installer (Electron NSIS x64, currently unsigned) is built and documented on the Download page; macOS desktop packaging is marked Coming soon.",
  },
  {
    q: "What happens when I click Try demo?",
    a: "Opening /app lets you explore an isolated, editable demo workspace filled with sample content ideas, scripts, and hashtags. Performance metrics start empty. Demo workspaces are never shared with other visitors, and registered accounts always start clean.",
  },
  {
    q: "Can I cancel my Starter or Pro plan anytime? Is there a refund?",
    a: "Yes, you can upgrade, switch, or cancel anytime from Settings → Billing. Please review our Refund Policy page for full cancellation and refund terms before upgrading.",
  },
];

export default function LandingPage() {
  return (
    <div className="site-page">
      <SiteHeader />

      <main className="site-main">
        {/* Hero */}
        <section className="site-hero">
          <div className="site-container">
            <span className="site-eyebrow">
              <Sparkles size={13} />
              CreatorKit 1.0 · Private by default
            </span>
            <h1>
              Plan, script and track all your content in{" "}
              <span>one calm workspace.</span>
            </h1>
            <p className="site-hero-sub">
              CreatorKit brings your content calendar, scripts, hashtag sets,
              private media, and manual performance tracker together — so you
              spend less time organizing and more time creating.
            </p>
            <div className="site-hero-ctas">
              <Link href="/signup" className="site-btn site-btn-primary site-btn-lg">
                Start free
                <ArrowRight size={16} />
              </Link>
              <Link href="/app" className="site-btn site-btn-secondary site-btn-lg">
                Try demo
              </Link>
            </div>
            <p className="site-hero-note">
              Free plan available · No credit card required · Demo opens in an
              isolated workspace
            </p>

            {/* Product preview frame mirroring real workspace layout */}
            <div
              className="site-preview-frame"
              role="img"
              aria-label="Preview of the CreatorKit workspace layout showing sidebar navigation, pipeline counts, and scheduled content cards"
            >
              <div className="site-preview-bar">
                <span className="site-preview-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="site-preview-url">creatorkit.app/app</span>
              </div>
              <div className="site-preview-body">
                <div className="site-preview-sidebar" aria-hidden="true">
                  <div className="site-preview-nav-item active">Overview</div>
                  <div className="site-preview-nav-item">Content planner</div>
                  <div className="site-preview-nav-item">Calendar</div>
                  <div className="site-preview-nav-item">Performance tracker</div>
                  <div className="site-preview-nav-item">Script manager</div>
                  <div className="site-preview-nav-item">Hashtag manager</div>
                  <div className="site-preview-nav-item">Media library</div>
                </div>
                <div className="site-preview-main">
                  <div className="site-preview-stats">
                    <div className="site-preview-stat">
                      <small>Ideas</small>
                      <strong>Capture &amp; sort</strong>
                    </div>
                    <div className="site-preview-stat">
                      <small>Drafts</small>
                      <strong>Write scripts</strong>
                    </div>
                    <div className="site-preview-stat">
                      <small>Scheduled</small>
                      <strong>Drag on calendar</strong>
                    </div>
                    <div className="site-preview-stat">
                      <small>Published</small>
                      <strong>Log results</strong>
                    </div>
                  </div>
                  <div className="site-preview-cards">
                    <div className="site-preview-row">
                      <div>
                        <strong>Studio desk setup tour</strong>
                        <small>YouTube · Scheduled · Script &amp; cover attached</small>
                      </div>
                      <span className="site-badge site-badge-violet">Scheduled</span>
                    </div>
                    <div className="site-preview-row">
                      <div>
                        <strong>Three lighting tricks for reels</strong>
                        <small>Instagram · Draft · Hashtag collection linked</small>
                      </div>
                      <span className="site-badge site-badge-soon">Draft</span>
                    </div>
                    <div className="site-preview-row">
                      <div>
                        <strong>Everyday camera bag breakdown</strong>
                        <small>YouTube · Idea · Ready for outline</small>
                      </div>
                      <span className="site-badge site-badge-live">Private</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Platform strip */}
        <section className="site-platform-strip" aria-label="Platform availability">
          {PLATFORM_RELEASES.map((rel) => {
            const Icon =
              rel.platform === "web"
                ? Globe
                : rel.platform === "android"
                  ? Smartphone
                  : Monitor;
            return (
              <Link
                key={rel.platform}
                href="/download"
                className="site-platform-pill"
                style={{ textDecoration: "none" }}
              >
                <Icon size={15} />
                <strong>{rel.name}</strong>
                <small>· {rel.status}</small>
              </Link>
            );
          })}
        </section>

        {/* Who it is for */}
        <section className="site-section">
          <div className="site-container">
            <div className="site-section-header">
              <span className="site-eyebrow">Who it is for</span>
              <h2>Built for creators who value focus over clutter.</h2>
              <p>
                Whether you publish weekly long-form videos or daily short clips,
                CreatorKit keeps your production workflow calm and structured.
              </p>
            </div>
            <div className="site-grid-3">
              {AUDIENCE.map((item) => (
                <div key={item.title} className="site-card">
                  <span className="site-card-icon">
                    <item.icon size={20} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6-feature grid */}
        <section className="site-section site-section-alt" id="features">
          <div className="site-container">
            <div className="site-section-header">
              <span className="site-eyebrow">Core workspace</span>
              <h2>Everything you need to take an idea to published.</h2>
              <p>
                Six focused tools working together in one private studio — no
                bloated dashboards or noisy social feeds.
              </p>
            </div>
            <div className="site-grid-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="site-card">
                  <span className="site-card-icon">
                    <f.icon size={20} />
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.description}</p>
                </div>
              ))}
            </div>
            <div style={{ textAlign: "center", marginTop: 32 }}>
              <Link href="/features" className="site-btn site-btn-secondary">
                Explore all features
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="site-section">
          <div className="site-container">
            <div className="site-section-header">
              <span className="site-eyebrow">How it works</span>
              <h2>Three simple steps for every post.</h2>
            </div>
            <div className="site-grid-3">
              <div className="site-card">
                <span className="site-step-num">STEP 01</span>
                <h3>Capture the idea</h3>
                <p>
                  Press N anywhere in the workspace to save a fresh concept, pick
                  its platform, and drop in reference notes or tags.
                </p>
              </div>
              <div className="site-card">
                <span className="site-step-num">STEP 02</span>
                <h3>Plan and schedule</h3>
                <p>
                  Draft your script from a template, attach a private thumbnail,
                  copy your hashtag set, and drag the post onto your calendar.
                </p>
              </div>
              <div className="site-card">
                <span className="site-step-num">STEP 03</span>
                <h3>Track results manually</h3>
                <p>
                  After publishing, log views, likes, comments, and new followers
                  in the manual performance tracker to spot what resonates.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing preview */}
        <section className="site-section site-section-alt" id="pricing">
          <div className="site-container">
            <div className="site-section-header">
              <span className="site-eyebrow">Simple pricing</span>
              <h2>Start free. Upgrade as your content library grows.</h2>
              <p>
                Every core planning tool is included in Free. Starter and Pro add
                more private media storage, higher project and template limits,
                and JSON/CSV export.
              </p>
            </div>
            <div className="site-pricing-grid">
              <div className="site-card site-pricing-card">
                <div className="site-pricing-head">
                  <span className="site-badge site-badge-soon">Free</span>
                </div>
                <div className="site-price-amount">
                  ₹0 <span>/ mo</span>
                </div>
                <p className="site-price-sub">₹0 / year · No card required</p>
                <p>For solo creators getting organized.</p>
                <ul className="site-price-list">
                  <li><Check size={16} aria-hidden="true" /> 25 MB private media storage</li>
                  <li><Check size={16} aria-hidden="true" /> Up to 25 content projects</li>
                  <li><Check size={16} aria-hidden="true" /> Up to 3 script templates</li>
                  <li><Check size={16} aria-hidden="true" /> Manual performance tracker</li>
                  <li><Check size={16} aria-hidden="true" /> Installable web app (PWA)</li>
                </ul>
                <Link href="/signup" className="site-btn site-btn-secondary" style={{ width: "100%" }}>
                  Start free
                </Link>
              </div>

              <div className="site-card site-card-highlight site-pricing-card">
                <div className="site-pricing-head">
                  <span className="site-badge site-badge-violet">Starter</span>
                  <span className="site-badge site-badge-live">Popular</span>
                </div>
                <div className="site-price-amount">
                  ₹49 <span>/ mo</span>
                </div>
                <p className="site-price-sub">₹499 / year</p>
                <p>For consistent creators growing a weekly schedule.</p>
                <ul className="site-price-list">
                  <li><Check size={16} aria-hidden="true" /> 250 MB private media storage</li>
                  <li><Check size={16} aria-hidden="true" /> Up to 200 content projects</li>
                  <li><Check size={16} aria-hidden="true" /> Up to 25 script templates</li>
                  <li><Check size={16} aria-hidden="true" /> Workspace export (JSON / CSV)</li>
                  <li><Check size={16} aria-hidden="true" /> Everything in Free</li>
                </ul>
                <Link href="/pricing" className="site-btn site-btn-primary" style={{ width: "100%" }}>
                  View Starter details
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>

              <div className="site-card site-pricing-card">
                <div className="site-pricing-head">
                  <span className="site-badge site-badge-violet">Pro</span>
                </div>
                <div className="site-price-amount">
                  ₹299 <span>/ mo</span>
                </div>
                <p className="site-price-sub">₹2,999 / year</p>
                <p>For high-output creators and small content teams.</p>
                <ul className="site-price-list">
                  <li><Check size={16} aria-hidden="true" /> 1 GB private media storage</li>
                  <li><Check size={16} aria-hidden="true" /> Unlimited content projects (fair use)</li>
                  <li><Check size={16} aria-hidden="true" /> Unlimited script templates (fair use)</li>
                  <li><Check size={16} aria-hidden="true" /> Workspace export (JSON / CSV)</li>
                  <li><Check size={16} aria-hidden="true" /> Priority email support</li>
                </ul>
                <Link href="/pricing" className="site-btn site-btn-secondary" style={{ width: "100%" }}>
                  Compare all plans
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy promise strip */}
        <section className="site-section">
          <div className="site-container">
            <div className="site-card" style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ maxWidth: 640 }}>
                <span className="site-eyebrow" style={{ marginBottom: 12 }}>
                  <Lock size={12} />
                  Privacy as a feature
                </span>
                <h3 style={{ fontSize: 22, marginTop: 8 }}>
                  Your scripts, drafts, and thumbnails stay private to your account.
                </h3>
                <p>
                  CreatorKit isolates every workspace with PostgreSQL row-level
                  security and a restricted database role. Images are validated,
                  stripped of metadata, and never stored in public buckets.
                </p>
              </div>
              <Link href="/privacy" className="site-btn site-btn-secondary">
                Read Privacy Policy
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="site-section site-section-alt">
          <div className="site-container">
            <div className="site-section-header">
              <span className="site-eyebrow">FAQ</span>
              <h2>Common questions</h2>
            </div>
            <div className="site-faq-list">
              {FAQS.map((item) => (
                <details key={item.q} className="site-faq-item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="site-section">
          <div className="site-container">
            <div className="site-cta-box">
              <h2>Ready for a calmer creator workflow?</h2>
              <p>
                Create your private workspace for free, or explore the isolated
                demo before signing up.
              </p>
              <div className="site-hero-ctas" style={{ marginBottom: 0 }}>
                <Link href="/signup" className="site-btn site-btn-primary site-btn-lg">
                  Start free
                  <ArrowRight size={16} />
                </Link>
                <Link href="/app" className="site-btn site-btn-secondary site-btn-lg">
                  Try demo
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
