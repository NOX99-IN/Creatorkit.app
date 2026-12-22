import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Studio from "@/components/Studio";
import { PAGE_NAMES, type Page } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ section: string }>;
}): Promise<Metadata> {
  const { section } = await params;
  if (section === "signin" || section === "signup") {
    return {
      title: section === "signin" ? "Sign in · CreatorKit" : "Create account · CreatorKit",
      robots: { index: false, follow: false },
    };
  }
  return { robots: { index: false, follow: false } };
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (section === "signin" || section === "signup") {
    return <Studio initialPage={section} />;
  }
  if (section in PAGE_NAMES) {
    redirect(section === "overview" ? "/app" : `/app/${section as Page}`);
  }
  notFound();
}
