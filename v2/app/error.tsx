"use client"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { StatusPage } from "@/components/patterns/status-page"
import { Button } from "@/components/ui/button"

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Trang chủ", "/"]]} />
      <StatusPage kind="500" action={<Button onClick={reset}>Thử lại</Button>} />
      <SiteFooter>Trang đang xây dựng, không lập chỉ mục.</SiteFooter>
    </>
  )
}
