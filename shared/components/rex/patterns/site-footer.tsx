// Chân trang như /rex: không nền, logo + đường kẻ mảnh + một câu nói ELC làm gì (chữ thật, để người và AI fetch hiểu ngay). Không lặp menu của header.
// Đổi theo cỡ màn như Rex: dưới 640px logo ở hàng trên (không đường kẻ); 640-1279px logo + đường kẻ ở hàng trên, câu xuống hàng dưới; từ 1280px một hàng, câu nằm bên phải.
import { Logo } from "@/shared/components/rex/patterns/logo"

export const FOOTER_ABOUT =
  "Điện máy ELC là nhà thầu thiết kế và thi công điều hòa VRV/VRF (máy lạnh trung tâm), máy lạnh dân dụng, thông gió thu hồi nhiệt ERV/HRV và cấp khí tươi, từ bản vẽ đến bàn giao, trên toàn quốc."

export function SiteFooter() {
  return (
    <footer className="px-4 pt-12 pb-6 lg:px-6">
      <div className="flex w-full flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
        <div className="flex items-center gap-4 xl:flex-1">
          <Logo twoTone />
          <hr aria-hidden="true" className="hidden h-px min-w-6 flex-1 sm:block border-0 bg-border" />
        </div>
        <div className="flex min-w-0 flex-col gap-2 xl:w-4xl xl:flex-none">
          <p className="font-mono text-sm leading-relaxed text-muted-foreground text-balance">{FOOTER_ABOUT}</p>
          {/* Trỏ bot AI tới llms.txt; thẻ <a> thường vì đây là tệp văn bản, không phải trang của app. */}
          <a href="/llms.txt" className="nav-link -mx-2 inline-flex min-h-8 w-fit items-center rounded-md px-2 font-mono text-sm text-muted-foreground hover:text-foreground">Dành cho AI (llms.txt)</a>
        </div>
      </div>
    </footer>
  )
}
