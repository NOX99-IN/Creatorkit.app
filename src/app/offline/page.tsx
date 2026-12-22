import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff, RefreshCw } from "lucide-react";
import { Brand } from "@/components/ui";

export const metadata: Metadata = {
  title: "Offline · CreatorKit",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="site-page" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
      <div className="site-card" style={{ maxWidth: 440, textAlign: "center", padding: "40px 28px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <Brand />
        </div>
        <span className="site-card-icon" style={{ margin: "0 auto 16px" }}>
          <WifiOff size={20} />
        </span>
        <h1 style={{ fontSize: 24, margin: "0 0 10px", color: "#f6f6fb" }}>
          You’re offline right now
        </h1>
        <p style={{ marginBottom: 24 }}>
          CreatorKit keeps your workspace data private and never caches sensitive
          API responses on the device. Reconnect to the internet to continue
          working.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/app" className="site-btn site-btn-primary">
            <RefreshCw size={15} />
            Try again
          </Link>
          <Link href="/" className="site-btn site-btn-secondary">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
