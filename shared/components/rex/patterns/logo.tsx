// Logo ELC: MỘT nơi duy nhất. Dùng file SVG gốc, GIỮ NGUYÊN MÀU (sếp chỉ đạo), đặt thẳng không tấm nền (chủ dự án chốt 2026-12-07).
// Chủ dự án có thể làm lại logo: chỉ thay file public/logo/elc-mark.svg (và bản kèm chữ nếu có), không sửa chỗ khác.
// Hiện chưa có bản kèm chữ nên chữ "Điện máy ELC" là text thật (SEO/trợ năng), không nằm trong ảnh. Ở nền tối mảng xanh gần như mất (đã biết; lý do nên làm logo mới).
import Image from "next/image"
import NextLink from "next/link"

export function Logo({ withText = true }: { withText?: boolean }) {
  return (
    <NextLink href="/" className="inline-flex min-h-10 min-w-0 items-center gap-2" aria-label="Điện máy ELC, về trang chủ">
      <Image src="/logo/elc-mark.svg" alt="" width={32} height={32} unoptimized priority className="size-8 shrink-0" />
      {withText ? <span className="truncate text-base font-medium md:text-2xl">Điện máy ELC</span> : null}
    </NextLink>
  )
}
