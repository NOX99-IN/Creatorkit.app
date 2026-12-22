import type { Metadata } from "next";
import { Mail, Clock, ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import ContactForm from "@/components/site/ContactForm";

export const metadata: Metadata = {
  title: "Contact · CreatorKit",
  description:
    "Contact CreatorKit support for billing inquiries, account deletion requests, installation help, or bug reports.",
};

export default function ContactPage() {
  return (
    <div className="site-page">
      <SiteHeader />
      <main className="site-main">
        <div className="site-legal-wrap">
          <div className="site-legal-notice">
            <strong>TODO (Owner review required before launch):</strong> Add your
            business/operator legal address details required for Razorpay KYC and
            trust verification.
          </div>

          <h1>Contact us</h1>
          <span className="site-legal-updated">
            Questions about CreatorKit, billing, installation, or privacy?
          </span>

          <div className="site-grid-3" style={{ marginBottom: 28 }}>
            <div className="site-card">
              <span className="site-card-icon">
                <Mail size={18} />
              </span>
              <h3 style={{ fontSize: 15 }}>Support email</h3>
              <p>
                <a href="mailto:biswaranjanpradhanbiswa86@gmail.com">
                  biswaranjanpradhanbiswa86@gmail.com
                </a>
              </p>
            </div>
            <div className="site-card">
              <span className="site-card-icon">
                <Clock size={18} />
              </span>
              <h3 style={{ fontSize: 15 }}>Response time</h3>
              <p>Usually within 1–2 business days for email inquiries.</p>
            </div>
            <div className="site-card">
              <span className="site-card-icon">
                <ShieldCheck size={18} />
              </span>
              <h3 style={{ fontSize: 15 }}>Privacy &amp; deletions</h3>
              <p>Include your account email when requesting account deletion.</p>
            </div>
          </div>

          <ContactForm />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
