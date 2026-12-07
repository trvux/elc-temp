import type { Metadata } from "next"
import { Field } from "@/components/patterns/field"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { ChoiceGroup, ChoiceRow } from "@/components/patterns/rows"
import { SiteFooter, SiteHeader, SkipLink } from "@/components/patterns/site-chrome"
import { Split } from "@/components/patterns/split"
import { Surface } from "@/components/patterns/surface"
import { EmptyState, ErrorState, LoadingBlock, SubmitButton } from "@/components/patterns/states"
import { Label, TwoTone } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Mẫu thành phần", robots: { index: false, follow: false } }

const longName = "Hệ thống điều hòa trung tâm VRV và cấp khí tươi thu hồi nhiệt cho tòa nhà văn phòng hỗn hợp nhiều tầng có khu vực công cộng"

export default function Mau() {
  return (
    <>
      <SkipLink />
      <SiteHeader nav={[["Mẫu", "/mau"], ["Dữ liệu", "/mau/du-lieu"]]} current="Mẫu" />
      <PageMain>
        <Pane aria-labelledby="t-mau">
          <Label>Thư viện sống</Label>
          <TwoTone as="h1" id="t-mau" size="d" className="mt-4" lead="Mẫu thành phần." rest="Mọi trạng thái nằm ở đây." />
        </Pane>

        <Pane aria-labelledby="t-tt">
          <TwoTone id="t-tt" lead="Trạng thái dữ liệu" rest="đang tải, rỗng, lỗi." size="h" />
          <Split cols={3}>
            <section aria-labelledby="l-tai"><Label as="h3" id="l-tai">Đang tải</Label><div className="mt-4"><LoadingBlock label="Đang tải danh sách yêu cầu" /></div></section>
            <section aria-labelledby="l-rong"><Label as="h3" id="l-rong">Rỗng</Label><EmptyState title="Chưa có yêu cầu nào." hint="Yêu cầu mới sẽ hiện ở đây." action={<Button size="sm" variant="secondary">Gửi yêu cầu đầu tiên</Button>} /></section>
            <section aria-labelledby="l-loi"><Label as="h3" id="l-loi">Lỗi</Label><ErrorState title="Chưa tải được danh sách." hint="Kiểm tra kết nối rồi thử lại." action={<Button size="sm" variant="secondary">Thử lại</Button>} /></section>
          </Split>
        </Pane>

        <Pane aria-labelledby="t-noi">
          <TwoTone id="t-noi" lead="Độ nổi" rest="ba bậc bóng, viền có hướng sáng." size="h" />
          <Split cols={3}>
            <section aria-labelledby="l-surface"><Label as="h3" id="l-surface">surface</Label><div className="mt-4"><Surface level="surface">Ô nhập, khối mã nổi nhẹ.</Surface></div></section>
            <section aria-labelledby="l-lift"><Label as="h3" id="l-lift">lift</Label><div className="mt-4"><Surface level="lift">Nút, biểu tượng nổi.</Surface></div></section>
            <section aria-labelledby="l-float"><Label as="h3" id="l-float">float</Label><div className="mt-4"><Surface level="float" edge={false}>Menu, hộp thoại, hộp tìm.</Surface></div></section>
          </Split>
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

      </PageMain>
      <SiteFooter>Trang mẫu, không lập chỉ mục.</SiteFooter>
    </>
  )
}
