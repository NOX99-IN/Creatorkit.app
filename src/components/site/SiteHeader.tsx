"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight } from "lucide-react";
import { Brand } from "@/components/ui";

const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/download", label: "Download" },
  { href: "/contact", label: "Contact" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="site-header">
      <div className="site-container site-header-inner">
        <Link
          href="/"
          className="site-brand-link"
          aria-label="CreatorKit home"
          onClick={() => setOpen(false)}
        >
          <Brand />
        </Link>

        <nav className="site-nav" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`site-nav-link ${active ? "active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="site-header-actions">
          <Link href="/signin" className="site-nav-link site-signin-link">
            Sign in
          </Link>
          <Link href="/signup" className="site-btn site-btn-primary site-btn-sm">
            Start free
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="site-mobile-toggle"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="site-mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="site-mobile-menu"
          className="site-mobile-nav"
          aria-label="Mobile navigation"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`site-mobile-link ${active ? "active" : ""}`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/app"
            className="site-mobile-link"
            onClick={() => setOpen(false)}
          >
            Try demo
          </Link>
          <Link
            href="/signin"
            className="site-mobile-link"
            onClick={() => setOpen(false)}
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="site-btn site-btn-primary site-mobile-cta"
            onClick={() => setOpen(false)}
          >
            Start free
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </nav>
      )}
    </header>
  );
}
