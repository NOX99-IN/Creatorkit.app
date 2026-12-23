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
  Keyboard,
  LayoutGrid,
  Lock,
  Settings2,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Features · CreatorKit",
  description:
    "Explore CreatorKit’s content planner, calendar, script manager, hashtag collections, private media library, and manual performance tracker.",
};

const DETAILS = [
  {
    icon: LayoutGrid,
    title: "Content planner",
    points: [
      "Track every piece through Idea, Draft, Scheduled, and Published.",
      "Switch between card grid and compact list views with live search and platform filters.",
      "Assign categories, tags, publish dates, times, and private cover images.",
    ],
  },
  {
    icon: CalendarDays,
    title: "Publishing calendar",
    points: [
      "Toggle between full monthly and focused weekly views.",
      "Drag and drop scheduled content directly onto a new date.",
      "Keyboard-accessible editing and quick date-based creation.",
    ],
  },
  {
    icon: FileText,
    title: "Script manager",
    points: [
      "Write structured scripts with dedicated Hook, Intro, Body, and Conclusion fields.",
      "Organize scripts into folders and save winning formats as reusable templates.",
      "Create new scripts from any template in one click.",
    ],
  },
  {
    icon: Hash,
    title: "Hashtag manager",
    points: [
      "Curate categorized hashtag collections for different series or platforms.",
      "Search tags instantly and edit collections without duplicates.",
      "Copy an entire collection to your clipboard with one click.",
    ],
  },
  {
    icon: ImageIcon,
    title: "Private media library",
    points: [
      "Upload JPEG, PNG, or WebP images up to 5 MB / 32 megapixels.",
      "Server-side Sharp validation strips metadata and re-encodes to WebP.",
      "Stored in owner-scoped PostgreSQL rows and served via authenticated routes — never public buckets.",
    ],
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: "Manual performance tracker",
    points: [
      "Log incremental views, likes, comments, and new followers after publishing.",
      "Automatically calculates engagement rate: (likes + comments) ÷ views × 100.",
      "Filter by time period and platform — no OAuth permissions or fake connected metrics.",
    ],
  },
  {
    icon: Keyboard,
    title: "Fast workspace controls",
    points: [
      "Press Ctrl/Cmd + K from anywhere to open global workspace search.",
      "Press N to quickly capture a new content idea.",
      "Built-in notifications for upcoming publishing deadlines and recent activity.",
    ],
  },
  {
    icon: Settings2,
    title: "Settings, export & security",
    points: [
      "Choose between Midnight (dark) and Daylight (light) themes saved to your profile.",
      "Export your workspace content, scripts, hashtags, and tracker entries as JSON or CSV on the free plan.",
      "Password reset, session revocation, rate limiting, and row-level security built in.",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <section className="site-hero" style={{ paddingBottom: 40 }}>
          <div className="site-container">
            <span className="site-eyebrow">Features</span>
            <h1>
              Built around how solo creators <span>actually work.</span>
            </h1>
            <p className="site-hero-sub">
              Every module in CreatorKit is already live inside the workspace. No
              placeholder promises or simulated connected analytics.
            </p>
            <div className="site-hero-ctas" style={{ marginBottom: 0 }}>
              <Link href="/signup" className="site-btn site-btn-primary">
                Start free
                <ArrowRight size={15} />
              </Link>
              <Link href="/app" className="site-btn site-btn-secondary">
                Try demo workspace
              </Link>
            </div>
          </div>
        </section>

        <section className="site-section" style={{ paddingTop: 24 }}>
          <div className="site-container">
            <div className="site-grid-2">
              {DETAILS.map((item) => (
                <div key={item.title} className="site-card">
                  <span className="site-card-icon">
                    <item.icon size={20} />
                  </span>
                  <h3>{item.title}</h3>
                  <ul className="site-price-list" style={{ marginBottom: 0 }}>
                    {item.points.map((pt) => (
                      <li key={pt}>
                        <Check size={15} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="site-section site-section-alt">
          <div className="site-container">
            <div className="site-card site-split-card">
              <div style={{ maxWidth: 640 }}>
                <span className="site-eyebrow" style={{ marginBottom: 10 }}>
                  <Lock size={12} aria-hidden="true" /> Security architecture
                </span>
                <h3 style={{ marginTop: 6 }}>Isolated down to the database row.</h3>
                <p>
                  All authenticated reads and mutations execute inside a restricted
                  database role (<code className="site-code">creatorkit_member</code>) scoped to your user ID via
                  PostgreSQL row-level security.
                </p>
              </div>
              <Link href="/pricing" className="site-btn site-btn-primary">
                Compare plans
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
