import { notFound } from "next/navigation";
import Studio from "@/components/Studio";
import { PAGE_NAMES, type Page } from "@/lib/types";

export default async function AppSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!(section in PAGE_NAMES) && section !== "signin" && section !== "signup")
    notFound();
  return <Studio initialPage={section as Page | "signin" | "signup"} />;
}
