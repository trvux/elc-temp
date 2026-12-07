import type { Metadata } from "next"
import { Media } from "@/components/patterns/media"
import { Pane } from "@/components/patterns/pane"
import { Link } from "@/components/patterns/link"
import { Prose } from "@/components/patterns/prose"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Busy, EmptyState, ErrorState, FieldMessage, LoadingBlock, StatusDot } from "@/components/patterns/states"
import { Label, TwoTone } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export const metadata: Metadata = { title: "Mẫu thành phần", robots: { index: false, follow: false } }
const cols = Array.from({ length: 12 }, (_, n) => `Cột ${n + 1}`)

export default function Mau() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "#main"]]} current="Mẫu" />
      <main id="main" className="grid min-w-0 gap-2 p-2">
        <Pane aria-labelledby="t-mau">
          <Label>Thư viện sống</Label>
          <TwoTone as="h1" id="t-mau" size="d" className="mt-4" lead="Mẫu thành phần." rest="Mọi trạng thái nằm ở đây." />
        </Pane>
        <Pane aria-labelledby="t-tt">
          <TwoTone id="t-tt" lead="Trạng thái dữ liệu" rest="đang tải, rỗng, lỗi." size="h" />
          <div className="mt-8 grid min-w-0 gap-12 md:grid-cols-3">
            <section aria-label="Đang tải"><Label as="h3">Đang tải</Label><div className="mt-4"><LoadingBlock label="Đang tải danh sách yêu cầu" /></div></section>
            <section aria-label="Rỗng"><Label as="h3">Rỗng</Label><EmptyState title="Chưa có yêu cầu nào." hint="Yêu cầu mới sẽ hiện ở đây." action={<Button size="sm" variant="secondary">Gửi yêu cầu đầu tiên</Button>} /></section>
            <section aria-label="Lỗi"><Label as="h3">Lỗi</Label><ErrorState title="Chưa tải được danh sách." hint="Kiểm tra kết nối rồi thử lại." action={<Button size="sm" variant="secondary">Thử lại</Button>} /></section>
          </div>
        </Pane>
        <Pane aria-labelledby="t-form">
          <TwoTone id="t-form" lead="Form" rest="lỗi, gợi ý, đang gửi." size="h" />
          <form className="mt-8 grid max-w-md gap-6" action="#">
            <div><label htmlFor="sdt" className="mb-2 block text-sm">Số điện thoại</label><Input id="sdt" name="sdt" inputMode="tel" autoComplete="tel" aria-invalid="true" aria-describedby="sdt-loi" defaultValue="0912" /><FieldMessage id="sdt-loi" kind="error">Số điện thoại cần đủ 10 chữ số.</FieldMessage></div>
            <div><label htmlFor="dc" className="mb-2 block text-sm">Địa chỉ công trình</label><Input id="dc" name="dc" autoComplete="street-address" aria-describedby="dc-goi-y" /><FieldMessage id="dc-goi-y">Ghi tên dự án nếu chưa có số nhà.</FieldMessage></div>
            <Button type="submit" disabled aria-disabled="true"><Busy>Đang gửi bản vẽ</Busy></Button>
          </form>
        </Pane>
        <Pane aria-labelledby="t-lk">
          <TwoTone id="t-lk" lead="Liên kết" rest="gạch chân đổi màu khi hover." size="h" />
          <p className="mt-8 max-w-prose">Chữ giữ màu ink, rê chuột vào <Link href="#main">liên kết này</Link> thì gạch chân chuyển từ xám sang ink. <span className="text-muted-foreground">Dùng cho liên kết nằm trong câu chữ.</span></p>
        </Pane>
        <Pane aria-labelledby="t-tth">
          <TwoTone id="t-tth" lead="Trạng thái" rest="chấm màu cộng chữ." size="h" />
          <ul className="mt-8 flex flex-wrap gap-8"><li><StatusDot tone="new">Mới</StatusDot></li><li><StatusDot tone="ok">Đã liên hệ</StatusDot></li><li><StatusDot tone="warn">Chờ bản vẽ</StatusDot></li><li><StatusDot tone="bad">Từ chối</StatusDot></li><li><StatusDot>Đóng</StatusDot></li></ul>
        </Pane>
        <Pane aria-labelledby="t-prose">
          <TwoTone id="t-prose" lead="Nội dung rich-text" rest="kể cả nội dung xấu." size="h" />
          <div className="mt-8"><Prose>
            <h2>Cách chọn công suất máy lạnh cho văn phòng</h2>
            <p>Đoạn văn thường với <a href="#main">một liên kết</a> và một đường dẫn rất dài không có chỗ ngắt: https://example.com/duong-dan-rat-dai/khong-co-cho-ngat/dien-may-elc/may-lanh-am-tran-da-huong-thoi/thong-so-ky-thuat-chi-tiet-day-du-nhat</p>
            <h3>Ví dụ dấu chồng tiếng Việt</h3>
            <p>Ẫn ẩn ệ ặ ỗ ổ Ữ Ỳ Ỹ Ỵ: kiểm dấu chồng trong đoạn văn nhiều dòng để chắc dòng cách đủ rộng và không có dấu bị cắt.</p>
            <ul><li>Mục thứ nhất</li><li>Mục thứ hai, hơi dài một chút để kiểm ngắt dòng trong danh sách</li></ul>
            <blockquote>Một đoạn trích dẫn từ khách hàng.</blockquote>
            <table><caption>Bảng thông số 12 cột để thử cuộn ngang</caption><thead><tr>{cols.map((c) => (<th key={c} scope="col">{c}</th>))}</tr></thead><tbody><tr>{cols.map((c) => (<td key={c}>Giá trị {c}</td>))}</tr></tbody></table>
            <pre><code>{"const rat_dai = 'một dòng code rất dài không có chỗ ngắt để kiểm cuộn ngang bên trong khối thay vì làm cả trang cuộn ngang'"}</code></pre>
            <figure><Media src="/mau-anh.svg" alt="Ảnh minh họa màu xám" width={800} height={600} aspect="wide" /><figcaption>Ảnh có khung tỉ lệ cố định.</figcaption></figure>
          </Prose></div>
        </Pane>
      </main>
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
