import { Pane } from "@/components/patterns/pane"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Label, TwoTone } from "@/components/patterns/typography"

// Trang tạm: bố cục trang vào thật làm ở #116 (cần IA brief được duyệt trước).
export default function Page() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu thành phần", "/mau"]]} />
      <main id="main" className="grid min-w-0 gap-2 p-2">
        <Pane aria-labelledby="t-v2">
          <Label>Đang dựng</Label>
          <TwoTone as="h1" id="t-v2" size="d" className="mt-4" lead="ELC v2." rest="Chưa chạy thật." />
        </Pane>
      </main>
      <SiteFooter>ELC v2, trang tạm. Nguồn luật: design-system/.</SiteFooter>
    </>
  )
}
