import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/Auth";

export const metadata: Metadata = {
  title: "Reset password · CreatorKit",
  description: "Request a password reset link for your CreatorKit account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <div
      className="site-page"
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <div
        className="site-card"
        style={{
          width: "100%",
          maxWidth: 440,
          padding: 0,
          borderRadius: 17,
          background: "var(--panel)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow)",
        }}
      >
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
