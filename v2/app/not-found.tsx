import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { StatusPage } from "@/components/patterns/status-page"

export default function NotFound() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Trang chủ", "/"]]} />
      <StatusPage kind="404" />
      <SiteFooter>Trang đang xây dựng, không lập chỉ mục.</SiteFooter>
    </>
  )
}
