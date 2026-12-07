import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { StatusPage, type StatusKind } from "@/components/patterns/status-page"

export const metadata: Metadata = { title: "Mẫu trang lỗi", robots: { index: false, follow: false } }
const kinds: StatusKind[] = ["404", "500", "403", "session", "503", "429", "expired", "offline"]
export const dynamicParams = false
export function generateStaticParams() { return kinds.map((kind) => ({ kind })) }

export default async function MauLoi({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params
  if (!kinds.includes(kind as StatusKind)) notFound()
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "/mau"]]} />
      <StatusPage kind={kind as StatusKind} />
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
