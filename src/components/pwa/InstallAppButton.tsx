"use client";
import { useEffect, useState } from "react";
import { Download, CheckCircle2 } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallAppButton({
  className = "site-btn site-btn-secondary",
  label = "Install app",
}: {
  className?: string;
  label?: string;
}) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) {
    return (
      <span className="site-badge site-badge-live">
        <CheckCircle2 size={13} />
        Installed
      </span>
    );
  }

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", gap: 6, width: "100%" }}>
      <button
        type="button"
        className={className}
        style={{ width: "100%" }}
        onClick={async () => {
          if (deferred) {
            await deferred.prompt();
            const choice = await deferred.userChoice;
            if (choice.outcome === "accepted") setInstalled(true);
            setDeferred(null);
          } else {
            setShowHint((v) => !v);
          }
        }}
      >
        <Download size={15} />
        {label}
      </button>
      {showHint && (
        <p style={{ fontSize: 12, color: "#9e9fb4", margin: 0, lineHeight: 1.5 }}>
          Use your browser menu to install: in Chrome/Edge click the install icon
          in the address bar; on iPhone/iPad Safari tap Share → “Add to Home
          Screen”; on macOS Safari use File → “Add to Dock”.
        </p>
      )}
    </div>
  );
}
