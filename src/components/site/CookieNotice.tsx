"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function CookieNotice() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try { setVisible(localStorage.getItem("creatorkit-cookie-notice") !== "dismissed"); }
      catch { setVisible(true); }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function dismiss() {
    try { localStorage.setItem("creatorkit-cookie-notice", "dismissed"); } catch {}
    setVisible(false);
  }
  if (!visible) return null;
  return (
    <aside className="cookie-notice" aria-label="Cookie notice">
      <p>CreatorKit uses essential cookies to keep you signed in. Read our <Link href="/privacy">Privacy Policy</Link> for details.</p>
      <button type="button" onClick={dismiss}>Got it</button>
    </aside>
  );
}
