import type { Metadata } from "next"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { ChoiceGroup, ChoiceRow } from "@/components/patterns/rows"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Split } from "@/components/patterns/split"
import { Label, TwoTone } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"
import { branches, menuFlat, menuFull, menuSlim } from "@/lib/menu"
import { FOOTER, QUOTE, ZALO } from "@/lib/site"

export const metadata: Metadata = { title: "Xem thử khung site", robots: { index: false, follow: false } }

type Sp = Promise<Record<string, string | string[] | undefined>>
const one = (v: string | string[] | undefined, d: string) => (Array.isArray(v) ? v[0] : v) ?? d

export default async function XemThuKhung({ searchParams }: { searchParams: Sp }) {
  const sp = await searchParams
  const menuKey = one(sp.menu, "slim"), cta = one(sp.cta, "1"), search = one(sp.search, "0"), chiNhanh = one(sp.cn, "2")
  const menu = menuKey === "full" ? menuFull : menuKey === "flat" ? menuFlat : menuSlim
  const bs = chiNhanh === "0" ? undefined : chiNhanh === "4" ? branches : branches.slice(0, 2)
  return (
    <>
      <SkipLink />
      <SiteHeader menu={menu} current="Sản phẩm" cta={cta === "1" ? { label: "Gửi bản vẽ / nhờ báo giá", href: QUOTE } : undefined} search={search === "1"} />
      <PageMain>
        <Pane aria-labelledby="t-kh">
          <Label>Bản xem thử, chưa phải thiết kế chốt</Label>
          <TwoTone as="h1" id="t-kh" size="d" className="mt-4" lead="Xem thử khung site." rest="Chọn phương án, bấm Xem." />
          <form method="get" className="mt-8 grid gap-8">
            <Split cols={2}>
              <ChoiceGroup legend="Menu chính">
                <ChoiceRow name="menu" value="slim" title="Gọn" meta="Menu lớn chỉ cho Sản phẩm" defaultChecked={menuKey === "slim"} />
                <ChoiceRow name="menu" value="full" title="Đầy đủ như app cũ" meta="Menu lớn cho Sản phẩm, Dịch vụ, Dự án" defaultChecked={menuKey === "full"} />
                <ChoiceRow name="menu" value="flat" title="Phẳng" meta="Mọi mục là liên kết thẳng" defaultChecked={menuKey === "flat"} />
              </ChoiceGroup>
              <ChoiceGroup legend="Nút Gửi bản vẽ trong header (máy tính)">
                <ChoiceRow name="cta" value="1" title="Có" meta="Một nút chính" defaultChecked={cta === "1"} />
                <ChoiceRow name="cta" value="0" title="Không" meta="Header sạch như app cũ" defaultChecked={cta === "0"} />
              </ChoiceGroup>
              <ChoiceGroup legend="Ô tìm theo mã model (máy tính)">
                <ChoiceRow name="search" value="1" title="Có" meta="Chưa nối tìm kiếm, chỉ xem chỗ đặt" defaultChecked={search === "1"} />
                <ChoiceRow name="search" value="0" title="Không" defaultChecked={search === "0"} />
              </ChoiceGroup>
              <ChoiceGroup legend="Địa chỉ chi nhánh ở chân trang">
                <ChoiceRow name="cn" value="2" title="Showroom và Trụ sở" meta="Ẩn kho" defaultChecked={chiNhanh === "2"} />
                <ChoiceRow name="cn" value="4" title="Cả 4 địa điểm" defaultChecked={chiNhanh === "4"} />
                <ChoiceRow name="cn" value="0" title="Không hiện" defaultChecked={chiNhanh === "0"} />
              </ChoiceGroup>
            </Split>
            <div><Button type="submit" size="lg">Xem phương án này</Button></div>
          </form>
        </Pane>
        <Pane aria-labelledby="t-nd">
          <TwoTone id="t-nd" lead="Nội dung trang" rest="nằm ở đây." size="h" />
          <p className="mt-4 max-w-prose text-muted-foreground">Trên máy tính: rê hoặc bấm vào Sản phẩm trên header để thấy menu lớn. Trên điện thoại: bấm nút Menu, rồi bấm Sản phẩm để đi sâu một cấp. Kéo xuống cuối trang để xem chân trang.</p>
        </Pane>
      </PageMain>
      <SiteFooter columns={FOOTER} contact={[{ label: "Nhắn Zalo", href: ZALO }]} branches={bs} tagline="Thầu thi công điều hòa và thông gió cho công trình.">Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
