import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Globe,
  Monitor,
  ShieldCheck,
  Smartphone,
  Clock,
  Check,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { PLATFORM_RELEASES } from "@/lib/releases";

export const metadata: Metadata = {
  title: "Download · CreatorKit",
  description:
    "Install CreatorKit on Web and Android via PWA. Check truthful availability, release notes, and system requirements for Windows and macOS desktop apps.",
};

export default function DownloadPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <section className="site-hero" style={{ paddingBottom: 36 }}>
          <div className="site-container">
            <span className="site-eyebrow">Download Centre</span>
            <h1>
              CreatorKit on <span>every screen you create from.</span>
            </h1>
            <p className="site-hero-sub">
              Install CreatorKit in your browser on Web and Android today. Native
              desktop installers for Windows and macOS will only be marked
              Available once signed, tested binaries are published.
            </p>
          </div>
        </section>

        <section className="site-section" style={{ paddingTop: 12 }}>
          <div className="site-container">
            <div className="site-grid-2">
              {PLATFORM_RELEASES.map((rel) => {
                const Icon =
                  rel.platform === "web"
                    ? Globe
                    : rel.platform === "android"
                      ? Smartphone
                      : Monitor;
                const isLive = rel.status !== "Coming soon";

                return (
                  <article key={rel.platform} className="site-card">
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        marginBottom: 14,
                      }}
                    >
                      <span className="site-card-icon" style={{ marginBottom: 0 }}>
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span
                        className={`site-badge ${isLive ? "site-badge-live" : "site-badge-soon"}`}
                      >
                        {isLive ? <Check size={12} aria-hidden="true" /> : <Clock size={12} aria-hidden="true" />}
                        {rel.status}
                      </span>
                    </div>

                    <h3>{rel.name}</h3>
                    <p>{rel.tagline}</p>

                    <div className="site-meta-list">
                      <div className="site-meta-row">
                        <span>Version</span>
                        <strong>{rel.version ?? "Not yet released"}</strong>
                      </div>
                      <div className="site-meta-row">
                        <span>Release date</span>
                        <strong>{rel.releaseDate ?? "Pending build"}</strong>
                      </div>
                      <div className="site-meta-row">
                        <span>Package type</span>
                        <strong>{rel.fileType}</strong>
                      </div>
                      <div className="site-meta-row">
                        <span>File size</span>
                        <strong>{rel.fileSize ?? "Pending build"}</strong>
                      </div>
                      <div className="site-meta-row">
                        <span>Supported OS</span>
                        <strong>{rel.supportedOs}</strong>
                      </div>
                      <div className="site-meta-row">
                        <span>SHA-256</span>
                        <strong>{rel.sha256 ?? "Not applicable / pending"}</strong>
                      </div>
                    </div>

                    <h4 style={{ fontSize: 13, color: "#e4e5f0", margin: "14px 0 8px" }}>
                      Install steps
                    </h4>
                    <ol style={{ paddingLeft: 18, margin: "0 0 18px", color: "#9e9fb4", fontSize: 13, lineHeight: 1.6 }}>
                      {rel.installSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>

                    <h4 style={{ fontSize: 13, color: "#e4e5f0", margin: "0 0 8px" }}>
                      Release notes
                    </h4>
                    <ul style={{ paddingLeft: 18, margin: "0 0 20px", color: "#9e9fb4", fontSize: 13, lineHeight: 1.6 }}>
                      {rel.notes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>

                    {rel.downloadUrl ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <Link
                          href={rel.downloadUrl}
                          className="site-btn site-btn-primary"
                          style={{ width: "100%" }}
                        >
                          {rel.platform === "windows" ? "Download Windows Installer" : `Open ${rel.name}`}
                          <ArrowRight size={15} />
                        </Link>
                        {(rel.platform === "web" || rel.platform === "android") && (
                          <InstallAppButton
                            className="site-btn site-btn-secondary"
                            label={`Install ${rel.name} (PWA)`}
                          />
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="site-btn site-btn-disabled"
                        style={{ width: "100%" }}
                      >
                        {rel.status === "Available"
                          ? "Built locally — upload installer to publish URL"
                          : "Coming soon — build not yet published"}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="site-card site-split-card" style={{ marginTop: 28 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12, maxWidth: 680 }}>
                <ShieldCheck size={20} style={{ color: "#8ce4be", flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                <div>
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>Official download security note</h3>
                  <p>
                    Only install CreatorKit from the official CreatorKit domain.
                    Desktop installers will include a published SHA-256 checksum
                    so you can verify file integrity before launching.
                  </p>
                </div>
              </div>
              <Link href="/contact" className="site-btn site-btn-secondary">
                Installation help
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
