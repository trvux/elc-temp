import type { Metadata } from "next"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { Row, RowList } from "@/components/patterns/rows"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Label, TwoTone } from "@/components/patterns/typography"
import { products } from "@/lib/fixtures/san-pham"

export const metadata: Metadata = { title: "Mẫu trang chi tiết sản phẩm", robots: { index: false, follow: false } }

export default function DanhSach() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Sản phẩm", "/mau/san-pham"], ["Mẫu", "/mau"]]} current="Sản phẩm" />
      <PageMain>
        <Pane aria-labelledby="t-ds">
          <Label>Thí điểm R1</Label>
          <TwoTone as="h1" id="t-ds" size="d" className="mt-4" lead="Chi tiết sản phẩm." rest="Bốn ca khó, thông số thật." />
          <div className="mt-8">
            <RowList label="Sản phẩm mẫu">
              {products.map((p) => (<Row key={p.slug} title={p.name} meta={`${p.specGroups.reduce((n, g) => n + g.rows.length, 0)} thuộc tính · ${p.price ? "có giá" : "chưa có giá"}`} href={`/mau/san-pham/${p.slug}`} />))}
            </RowList>
          </div>
        </Pane>
      </PageMain>
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
