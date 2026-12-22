import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/Auth";

export const metadata: Metadata = {
  title: "Choose a new password · CreatorKit",
  description: "Set a new password for your CreatorKit account.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;
  const token = typeof rawToken === "string" ? rawToken.trim() : "";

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
        <ResetPasswordForm token={token} />
      </div>
    </div>
  );
}
