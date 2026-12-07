import type { Metadata } from "next"
import { Field } from "@/components/patterns/field"
import { InView } from "@/components/patterns/in-view"
import { Link } from "@/components/patterns/link"
import { Media } from "@/components/patterns/media"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { Prose } from "@/components/patterns/prose"
import { ChoiceGroup, ChoiceRow, QuoteTable, Row, RowList, StepList } from "@/components/patterns/rows"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { EmptyState, ErrorState, LoadingBlock, StatusDot, SubmitButton } from "@/components/patterns/states"
import { Label, TwoTone } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Mẫu thành phần", robots: { index: false, follow: false } }

const cols = Array.from({ length: 12 }, (_, n) => `Cột ${n + 1}`)
const longName = "Hệ thống điều hòa trung tâm VRV và cấp khí tươi thu hồi nhiệt cho tòa nhà văn phòng hỗn hợp nhiều tầng có khu vực công cộng"
const steps = Array.from({ length: 9 }, (_, n) => (n === 4 ? "Chạy thử và nghiệm thu hệ thống theo từng giai đoạn bằng biên bản" : `Bước số ${n + 1}`))

export default function Mau() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "/mau"]]} current="Mẫu" />
      <PageMain>
        <Pane aria-labelledby="t-mau">
          <Label>Thư viện sống</Label>
          <TwoTone as="h1" id="t-mau" size="d" className="mt-4" lead="Mẫu thành phần." rest="Mọi trạng thái nằm ở đây." />
        </Pane>

        <Pane aria-labelledby="t-tt">
          <TwoTone id="t-tt" lead="Trạng thái dữ liệu" rest="đang tải, rỗng, lỗi." size="h" />
          <div className="mt-8 grid min-w-0 gap-12 md:grid-cols-3">
            <section aria-labelledby="l-tai"><Label as="h3" id="l-tai">Đang tải</Label><div className="mt-4"><LoadingBlock label="Đang tải danh sách yêu cầu" /></div></section>
            <section aria-labelledby="l-rong"><Label as="h3" id="l-rong">Rỗng</Label><EmptyState title="Chưa có yêu cầu nào." hint="Yêu cầu mới sẽ hiện ở đây." action={<Button size="sm" variant="secondary">Gửi yêu cầu đầu tiên</Button>} /></section>
            <section aria-labelledby="l-loi"><Label as="h3" id="l-loi">Lỗi</Label><ErrorState title="Chưa tải được danh sách." hint="Kiểm tra kết nối rồi thử lại." action={<Button size="sm" variant="secondary">Thử lại</Button>} /></section>
          </div>
        </Pane>

        <Pane aria-labelledby="t-form">
          <TwoTone id="t-form" lead="Form" rest="lỗi, gợi ý, nhóm lựa chọn, đang gửi." size="h" />
          <form className="mt-8 grid max-w-md gap-6" action="#">
            <Field id="sdt" name="sdt" label="Số điện thoại" inputMode="tel" autoComplete="tel" defaultValue="0912" error="Số điện thoại cần đủ 10 chữ số." />
            <Field id="dc" name="dc" label="Địa chỉ công trình" autoComplete="street-address" hint="Ghi tên dự án nếu chưa có số nhà." />
            <ChoiceGroup legend="Hạng mục công trình">
              <ChoiceRow name="hm" value="vrv" title="Điều hòa trung tâm" meta="VRV · VRF" defaultChecked />
              <ChoiceRow name="hm" value="erv" title={longName} meta="ERV · HRV" />
              <ChoiceRow name="hm" value="mul" title="Máy lạnh multi" meta="Split" />
            </ChoiceGroup>
            <div><SubmitButton pending pendingLabel="Đang gửi bản vẽ">Gửi bản vẽ</SubmitButton></div>
          </form>
        </Pane>

        <Pane aria-labelledby="t-ds">
          <TwoTone id="t-ds" lead="Danh sách, bước, báo giá" rest="với dữ liệu dài." size="h" />
          <div className="mt-8 grid min-w-0 gap-12 md:grid-cols-2">
            <RowList label="Nhóm hạng mục"><Row title="Điều hòa trung tâm" meta="VRV · VRF" href="/mau" /><Row title={longName} meta="Rất dài" href="/mau" /><Row title="Không có liên kết" /></RowList>
            <QuoteTable caption="Báo giá mẫu tách ba phần" rows={[{ name: "Thiết bị", detail: "Dàn nóng · dàn lạnh · ERV" }, { name: longName, detail: "Tên hạng mục rất dài để thử ngắt dòng", amount: "Theo hợp đồng" }, { name: "Nhân công", detail: "Lắp đặt · chạy thử · nghiệm thu" }]} />
          </div>
          <div className="mt-12"><StepList steps={steps} as="h3" /></div>
        </Pane>

        <Pane aria-labelledby="t-av" tone="inverse">
          <TwoTone id="t-av" lead="Khối đảo màu" rest="thẻ, nút và chữ phụ phải đọc được." size="h" />
          <p className="mt-4 text-muted-foreground">Chữ phụ trong khối đảo màu.</p>
          <div className="mt-8"><Button>Nút trong khối đảo màu</Button></div>
        </Pane>

        <Pane aria-labelledby="t-hinh">
          <TwoTone id="t-hinh" lead="Ảnh và hoạt ảnh vào khung nhìn" rest="kể cả khối rất cao." size="h" />
          <div className="mt-8 grid min-w-0 gap-12 md:grid-cols-2">
            <figure><Media src="/mau-anh.svg" alt="Ảnh minh họa màu xám" width={800} height={600} aspect="wide" /><figcaption className="mt-2 text-sm text-muted-foreground">Ảnh có khung tỉ lệ cố định.</figcaption></figure>
            <InView><div className="min-h-svh rounded-md border border-dashed p-6"><Label>Khối cao hơn một màn hình: InView vẫn phải bật</Label></div></InView>
          </div>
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
