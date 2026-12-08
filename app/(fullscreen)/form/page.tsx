import type { Metadata } from "next";

import { Rebuilding } from "@/shared/components/rebuilding";

export const metadata: Metadata = {
  title: "Yêu cầu tư vấn / báo giá | Điện máy ELC",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LeadFormPage({ searchParams }: PageProps) {
  await searchParams;
  return <Rebuilding name="Yêu cầu tư vấn / báo giá" />;
}
