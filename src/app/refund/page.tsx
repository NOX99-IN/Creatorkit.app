import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy · CreatorKit",
  description: "Information about free access and questions about previous CreatorKit charges.",
};

export default function RefundPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <div className="site-legal-wrap">
          <h1>Refund &amp; Cancellation Policy</h1>
          <span className="site-legal-updated">Last updated: December 2026</span>
          <p>CreatorKit is currently free. New paid subscriptions are paused.</p>
          <h2>Free access</h2>
          <p>Free access requires no payment. You can stop using CreatorKit at any time or request account deletion through our contact page.</p>
          <h2>Previous charges</h2>
          <p>If you have a question about a previous charge or cancellation, contact us with your account email and payment reference, if available. We will review your request and respond with the next steps.</p>
          <h2>Contact</h2>
          <p>Email <a href="mailto:biswaranjanpradhanbiswa86@gmail.com">biswaranjanpradhanbiswa86@gmail.com</a> or visit the <Link href="/contact">Contact page</Link>.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
