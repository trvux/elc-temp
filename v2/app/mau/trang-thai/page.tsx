import type { Metadata } from "next"
import { ErrorSummary } from "@/components/patterns/error-summary"
import { Field } from "@/components/patterns/field"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { ProgressBar } from "@/components/patterns/progress"
import { SaveStatus } from "@/components/patterns/save-status"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Split } from "@/components/patterns/split"
import { Banner, EmptyState, ErrorState, FieldMessage, LoadingBlock, NoResults, StatusDot } from "@/components/patterns/states"
import { Label, TwoTone } from "@/components/patterns/typography"
import { UploadRow } from "@/components/patterns/upload-row"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Mẫu trạng thái", robots: { index: false, follow: false } }

export default function MauTrangThai() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "/mau"], ["Dữ liệu", "/mau/du-lieu"], ["Trạng thái", "/mau/trang-thai"]]} current="Trạng thái" />
      <PageMain>
        <Pane aria-labelledby="t-tt">
          <Label>Thư viện sống</Label>
          <TwoTone as="h1" id="t-tt" size="d" className="mt-4" lead="Mẫu trạng thái." rest="Mọi trạng thái của một khối dữ liệu." />
        </Pane>

        <Pane aria-labelledby="t-bn">
          <TwoTone id="t-bn" lead="Thông báo" rest="thông tin, thành công, cảnh báo, lỗi." size="h" />
          <div className="mt-8 grid gap-4">
            <Banner tone="info" title="Giá cập nhật theo ngày.">Giá có thể thay đổi sau khi khảo sát công trình.</Banner>
            <Banner tone="ok" title="Đã gửi hồ sơ.">Chúng tôi sẽ gọi lại trong giờ làm việc.</Banner>
            <Banner tone="warn" title="Đang hiển thị dữ liệu đã lưu." action={<Button size="sm" variant="secondary">Tải lại</Button>}>Cập nhật lần cuối lúc 09:30, không tải được bản mới.</Banner>
            <Banner tone="bad" title="Chưa gửi được hồ sơ.">Kiểm tra kết nối rồi thử lại.</Banner>
          </div>
        </Pane>

        <Pane aria-labelledby="t-bi" tone="inverse">
          <TwoTone id="t-bi" lead="Thông báo" rest="trên nền đảo màu." size="h" />
          <div className="mt-8 grid gap-4">
            <Banner tone="info" title="Giá cập nhật theo ngày.">Giá có thể thay đổi sau khi khảo sát công trình.</Banner>
            <Banner tone="bad" title="Chưa gửi được hồ sơ.">Kiểm tra kết nối rồi thử lại.</Banner>
          </div>
        </Pane>

        <Pane aria-labelledby="t-kh">
          <TwoTone id="t-kh" lead="Khối dữ liệu" rest="tải, rỗng, không kết quả, lỗi." size="h" />
          <Split cols={2}>
            <section aria-labelledby="l-tai"><Label as="h3" id="l-tai">Đang tải</Label><LoadingBlock /></section>
            <section aria-labelledby="l-rong"><Label as="h3" id="l-rong">Rỗng</Label><EmptyState title="Chưa có dự án nào." hint="Dự án đầu tiên sẽ hiện ở đây." /></section>
            <section aria-labelledby="l-nr"><Label as="h3" id="l-nr">Không kết quả</Label><NoResults hint="Thử bỏ bớt bộ lọc hoặc đổi từ khóa." action={<Button size="sm" variant="secondary">Xóa bộ lọc</Button>} /></section>
            <section aria-labelledby="l-loi"><Label as="h3" id="l-loi">Lỗi</Label><ErrorState title="Chưa tải được danh sách." hint="Kiểm tra kết nối rồi thử lại." action={<Button size="sm" variant="secondary">Thử lại</Button>} /></section>
          </Split>
        </Pane>

        <Pane aria-labelledby="t-tg">
          <TwoTone id="t-tg" lead="Tiến trình" rest="biết trước và chưa biết." size="h" />
          <div className="mt-8 grid max-w-md gap-6">
            <ProgressBar label="Đang tải bản vẽ lên" value={64} />
            <ProgressBar label="Đang xử lý hồ sơ" />
          </div>
        </Pane>

        <Pane aria-labelledby="t-o">
          <TwoTone id="t-o" lead="Ô nhập" rest="hợp lệ, chỉ đọc, vô hiệu." size="h" />
          <form className="mt-8 grid max-w-md gap-6" action="#">
            <div>
              <Field id="mst" name="mst" label="Mã số thuế" defaultValue="0312345678" />
              <FieldMessage id="mst-ok" kind="ok">Mã số thuế hợp lệ.</FieldMessage>
            </div>
            <Field id="ma" name="ma" label="Mã hồ sơ" defaultValue="HS-2026-0142" readOnly hint="Mã do hệ thống cấp, không sửa được." />
            <Field id="cn" name="cn" label="Chi nhánh" defaultValue="Hồ Chí Minh" disabled hint="Chỉ quản trị viên đổi được." />
          </form>
        </Pane>


        <Pane aria-labelledby="t-tm">
          <TwoTone id="t-tm" lead="Tóm tắt lỗi" rest="đầu form, nhảy tới ô sai." size="h" />
          <form className="mt-8 grid max-w-md gap-6" action="#">
            <ErrorSummary focusOnShow={false} errors={[{ id: "sdt2", message: "Số điện thoại cần đủ 10 chữ số." }, { id: "dc2", message: "Địa chỉ công trình đang để trống." }]} />
            <Field id="sdt2" name="sdt2" label="Số điện thoại" inputMode="tel" autoComplete="tel" defaultValue="0912" error="Số điện thoại cần đủ 10 chữ số." />
            <Field id="dc2" name="dc2" label="Địa chỉ công trình" autoComplete="street-address" error="Địa chỉ công trình đang để trống." />
          </form>
        </Pane>

        <Pane aria-labelledby="t-lu">
          <TwoTone id="t-lu" lead="Lưu và tải lên" rest="tự lưu, tệp lỗi." size="h" />
          <ul className="mt-8 grid max-w-md gap-4">
            <li><SaveStatus state="saving" /></li>
            <li><SaveStatus state="saved" at="2026-12-07T02:30:00Z" /></li>
            <li><SaveStatus state="error" /></li>
          </ul>
          <ul className="mt-8 grid max-w-md gap-4">
            <UploadRow name="ban-ve-tang-3.pdf" size="2,4 MB" state="uploading" progress={64} />
            <UploadRow name="mat-bang-tang-tret-phien-ban-cuoi-cung-da-chinh-sua-lan-5.dwg" size="48 MB" state="error" message="Tệp lớn hơn 25 MB. Nén lại hoặc gửi qua Zalo." action={<Button size="sm" variant="secondary">Chọn tệp khác</Button>} />
            <UploadRow name="hinh-hien-trang.jpg" size="1,1 MB" state="done" />
          </ul>
        </Pane>

        <Pane aria-labelledby="t-ch">
          <TwoTone id="t-ch" lead="Chấm trạng thái" rest="luôn kèm chữ." size="h" />
          <ul className="mt-8 flex flex-wrap gap-6">
            <li><StatusDot tone="new">Mới</StatusDot></li>
            <li><StatusDot tone="info">Đã liên hệ</StatusDot></li>
            <li><StatusDot tone="ok">Hoàn thành</StatusDot></li>
            <li><StatusDot tone="warn">Chờ bản vẽ</StatusDot></li>
            <li><StatusDot tone="bad">Từ chối</StatusDot></li>
            <li><StatusDot>Đóng</StatusDot></li>
          </ul>
        </Pane>
      </PageMain>
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
