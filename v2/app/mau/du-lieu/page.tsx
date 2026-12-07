import type { Metadata } from "next"
import { InView } from "@/components/patterns/in-view"
import { Link } from "@/components/patterns/link"
import { Media } from "@/components/patterns/media"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { Prose } from "@/components/patterns/prose"
import { QuoteTable, Row, RowList, StepList } from "@/components/patterns/rows"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Split } from "@/components/patterns/split"
import { StatusDot } from "@/components/patterns/states"
import { Label, TwoTone } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Mẫu dữ liệu", robots: { index: false, follow: false } }

const cols = Array.from({ length: 12 }, (_, n) => `Cột ${n + 1}`)
const longName = "Hệ thống điều hòa trung tâm VRV và cấp khí tươi thu hồi nhiệt cho tòa nhà văn phòng hỗn hợp nhiều tầng có khu vực công cộng"
const steps = Array.from({ length: 9 }, (_, n) => (n === 4 ? "Chạy thử và nghiệm thu hệ thống theo từng giai đoạn bằng biên bản" : `Bước số ${n + 1}`))

export default function MauDuLieu() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "/mau"], ["Dữ liệu", "/mau/du-lieu"]]} current="Dữ liệu" />
      <PageMain>
        <Pane aria-labelledby="t-mau">
          <Label>Thư viện sống</Label>
          <TwoTone as="h1" id="t-mau" size="d" className="mt-4" lead="Mẫu dữ liệu." rest="Danh sách, hình, liên kết, văn bản dài." />
        </Pane>

        <Pane aria-labelledby="t-ds">
          <TwoTone id="t-ds" lead="Danh sách, bước, báo giá" rest="với dữ liệu dài." size="h" />
          <Split>
            <RowList label="Nhóm hạng mục"><Row title="Điều hòa trung tâm" meta="VRV · VRF" href="/mau" /><Row title={longName} meta="Rất dài" href="/mau" /><Row title="Không có liên kết" /></RowList>
            <QuoteTable caption="Báo giá mẫu tách ba phần" rows={[{ name: "Thiết bị", detail: "Dàn nóng · dàn lạnh · ERV" }, { name: longName, detail: "Tên hạng mục rất dài để thử ngắt dòng", amount: "Theo hợp đồng" }, { name: "Nhân công", detail: "Lắp đặt · chạy thử · nghiệm thu" }]} />
          </Split>
          <div className="mt-12"><StepList steps={steps} as="h3" /></div>
        </Pane>

        <Pane aria-labelledby="t-av" tone="inverse">
          <TwoTone id="t-av" lead="Khối đảo màu" rest="thẻ, nút và chữ phụ phải đọc được." size="h" />
          <p className="mt-4 text-muted-foreground">Chữ phụ trong khối đảo màu.</p>
          <div className="mt-8"><Button>Nút trong khối đảo màu</Button></div>
        </Pane>

        <Pane aria-labelledby="t-hinh">
          <TwoTone id="t-hinh" lead="Ảnh và hoạt ảnh vào khung nhìn" rest="kể cả khối rất cao." size="h" />
          <Split>
            <figure><Media src="/mau-anh.svg" alt="Ảnh minh họa màu xám" width={800} height={600} aspect="wide" /><figcaption className="mt-2 text-sm text-muted-foreground">Ảnh có khung tỉ lệ cố định.</figcaption></figure>
            <figure><Media src="/khong-co-anh.jpg" alt="Ảnh công trình không tải được" width={800} height={600} aspect="wide" /><figcaption className="mt-2 text-sm text-muted-foreground">Ảnh lỗi: khung giữ nguyên, hiện chữ thay thế.</figcaption></figure>
            <InView><div className="min-h-svh rounded-md border border-dashed p-6"><Label>Khối cao hơn một màn hình: InView vẫn phải bật</Label></div></InView>
          </Split>
        </Pane>

        <Pane aria-labelledby="t-lk">
          <TwoTone id="t-lk" lead="Liên kết" rest="gạch chân đổi màu khi hover." size="h" />
          <p className="mt-8 max-w-prose">Chữ giữ màu ink, rê chuột vào <Link href="/mau">liên kết này</Link> thì gạch chân chuyển từ xám sang ink. <span className="text-muted-foreground">Dùng cho liên kết nằm trong câu chữ.</span></p>
          <ul className="mt-8 flex flex-wrap gap-8" role="list"><li><StatusDot tone="new">Mới</StatusDot></li><li><StatusDot tone="ok">Đã liên hệ</StatusDot></li><li><StatusDot tone="warn">Chờ bản vẽ</StatusDot></li><li><StatusDot tone="bad">Từ chối</StatusDot></li><li><StatusDot>Đóng</StatusDot></li></ul>
        </Pane>

        <Pane aria-labelledby="t-prose">
          <TwoTone id="t-prose" lead="Nội dung rich-text" rest="kể cả nội dung xấu." size="h" />
          <div className="mt-8"><Prose>
            <h3>Cách chọn công suất máy lạnh cho văn phòng</h3>
            <p>Đoạn văn thường với <a href="#main">một liên kết</a> và một đường dẫn rất dài không có chỗ ngắt: https://example.com/duong-dan-rat-dai/khong-co-cho-ngat/dien-may-elc/may-lanh-am-tran-da-huong-thoi/thong-so-ky-thuat-chi-tiet-day-du-nhat</p>
            <p>Ẫn ẩn ệ ặ ỗ ổ Ữ Ỳ Ỹ Ỵ: kiểm dấu chồng trong đoạn văn nhiều dòng để chắc dòng cách đủ rộng và không có dấu bị cắt.</p>
            <ul><li>Mục thứ nhất</li><li>Mục thứ hai, hơi dài một chút để kiểm ngắt dòng trong danh sách</li></ul>
            <blockquote>Một đoạn trích dẫn từ khách hàng.</blockquote>
            <table><caption>Bảng thông số 12 cột để thử cuộn ngang</caption><thead><tr>{cols.map((c) => (<th key={c} scope="col">{c}</th>))}</tr></thead><tbody><tr>{cols.map((c) => (<td key={c}>Giá trị {c}</td>))}</tr></tbody></table>
            <pre><code>{"const rat_dai = 'một dòng code rất dài không có chỗ ngắt để kiểm cuộn ngang bên trong khối thay vì làm cả trang cuộn ngang'"}</code></pre>
          </Prose></div>
        </Pane>
      </PageMain>
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
