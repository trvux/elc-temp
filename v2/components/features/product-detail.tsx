// Trang chi tiết sản phẩm (R1, thí điểm). Thứ tự khối theo IA brief và quyết định của chủ dự án (design-system/ia/briefs/chi-tiet-san-pham.md):
// nhận diện → thông số chính → hành động → bảng thông số → thiết bị đi kèm → dịch vụ → mô tả (gập) → sản phẩm tương tự → câu hỏi thường gặp (ẩn khi chưa có).
// Chỉ ghép patterns; khối nào chưa có dữ liệu thì ẩn (không hiện "—").
import { ActionBar } from "@/components/patterns/action-bar"
import { Breadcrumb } from "@/components/patterns/breadcrumb"
import { Gallery } from "@/components/patterns/gallery"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { PriceLine } from "@/components/patterns/price"
import { ProductCard } from "@/components/patterns/product-card"
import { Prose } from "@/components/patterns/prose"
import { Row, RowList } from "@/components/patterns/rows"
import { SectionNav } from "@/components/patterns/section-nav"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Split } from "@/components/patterns/split"
import { Stack } from "@/components/patterns/stack"
import { SpecTable } from "@/components/patterns/spec-table"
import { Label, TwoTone } from "@/components/patterns/typography"
import { buttonVariants } from "@/components/ui/button"
import { products, type Product } from "@/lib/fixtures/san-pham"
import { cn } from "cn"
import NextLink from "next/link"

const NAV: [string, string][] = [["Sản phẩm", "/mau/san-pham"], ["Dịch vụ", "/mau"], ["Dự án", "/mau"], ["Tin tức", "/mau"]]
const FOOTER = [{ title: "Sản phẩm", links: [["Máy lạnh", "/mau/san-pham"], ["Cấp khí tươi", "/mau/san-pham"]] }, { title: "Công ty", links: [["Giới thiệu", "/mau"], ["Dự án", "/mau"]] }] as { title: string; links: [string, string][] }[]
const ZALO = "https://zalo.me/0789978898"  // số công khai của ELC (lấy từ cấu hình app cũ); khi nối dữ liệu thì đọc từ bảng liên hệ
const QUOTE = "/form"                       // trang nhận hồ sơ; chưa có trong v2 (R1b)

export function ProductDetail({ product: p }: { product: Product }) {
  const similar = products.filter((x) => x.slug !== p.slug)
  const nav = [
    { id: "thong-so", label: "Thông số" },
    ...(p.accessories.length ? [{ id: "thiet-bi", label: "Thiết bị đi kèm" }] : []),
    ...(p.services.length ? [{ id: "dich-vu", label: "Dịch vụ" }] : []),
    ...(p.description.length ? [{ id: "mo-ta", label: "Mô tả" }] : []),
    ...(similar.length ? [{ id: "tuong-tu", label: "Tương tự" }] : []),
  ]
  return (
    <>
      <SkipLink />
      <SiteHeader nav={NAV} current="Sản phẩm" cta={{ label: "Gửi bản vẽ / nhờ báo giá", href: QUOTE }} />
      <SectionNav items={nav} />
      <PageMain>
        <Pane pad="compact" aria-labelledby="t-sp">
          <Breadcrumb items={[{ label: "Trang chủ", href: "/" }, { label: "Sản phẩm", href: "/mau/san-pham" }, { label: p.category }, { label: p.brand }]} />
          <div className="mt-4">
            <Split cols={2}>
              <Gallery images={p.images} />
              <Stack>
                <Label>{p.brand} · {p.category}</Label>
                <h1 id="t-sp" className="text-l md:text-h break-words">{p.name}</h1>
                {p.model ? <p className="font-mono text-base break-words wrap-anywhere">{p.model}</p> : null}
                <SpecTable caption="Thông số chính" groups={[{ rows: p.keySpecs }]} />
                <div className="grid min-w-0 gap-3">
                  <PriceLine amount={p.price} />
                  <NextLink href={QUOTE} prefetch={false} className={cn(buttonVariants({ size: "lg" }), "h-auto min-h-14 py-3 text-center whitespace-normal")}>Gửi bản vẽ / nhờ báo giá</NextLink>
                  <a href={ZALO} className={cn(buttonVariants({ size: "lg", variant: "secondary" }), "h-auto min-h-14 py-3 text-center whitespace-normal")}>Nhắn Zalo (soạn sẵn tên và mã model)</a>
                </div>
              </Stack>
            </Split>
          </div>
        </Pane>

        <Pane pad="compact" aria-labelledby="t-thong-so" id="thong-so">
          <Split cols={2}>
            <Stack>
              <TwoTone id="t-thong-so" lead="Bảng thông số" rest="đầy đủ." size="h" />
              <SpecTable caption="Bảng thông số đầy đủ" groups={p.specGroups} />
            </Stack>
            {p.accessories.length ? (
              <Stack id="thiet-bi">
                <TwoTone lead="Thiết bị" rest="đi kèm." size="h" />
                <RowList label="Thiết bị đi kèm">
                  {p.accessories.map((a) => (<Row key={a.code} title={a.label} meta={a.code} href={a.href} />))}
                </RowList>
              </Stack>
            ) : <div />}
          </Split>
        </Pane>

        {p.description.length ? (
          <Pane pad="compact" aria-labelledby="t-mo-ta" id="mo-ta">
            <TwoTone id="t-mo-ta" lead="Mô tả" rest="chi tiết." size="h" />
            <details className="mt-4 max-w-prose">
              <summary className="min-h-10 cursor-pointer py-2 text-sm text-muted-foreground">Xem thêm</summary>
              <Prose>{p.description.map((t) => (<p key={t}>{t}</p>))}</Prose>
            </details>
          </Pane>
        ) : null}

        {similar.length ? (
          <Pane pad="compact" aria-labelledby="t-tuong-tu" id="tuong-tu">
            <TwoTone id="t-tuong-tu" lead="Sản phẩm" rest="tương tự." size="h" />
            <div className="mt-4"><Split cols={3}>
              {similar.map((x) => (<ProductCard key={x.slug} href={`/mau/san-pham/${x.slug}`} name={x.name} model={x.model} price={x.price} image={x.images[0]} />))}
            </Split></div>
          </Pane>
        ) : null}

        {p.faq?.length ? (
          <Pane pad="compact" aria-labelledby="t-faq">
            <TwoTone id="t-faq" lead="Câu hỏi" rest="thường gặp." size="h" />
          </Pane>
        ) : null}
      </PageMain>
      <SiteFooter columns={FOOTER} contact={[{ label: "Nhắn Zalo", href: ZALO }]}>Trang mẫu, không lập chỉ mục.</SiteFooter>
      <ActionBar quoteHref={QUOTE} zaloHref={ZALO} />
    </>
  )
}
