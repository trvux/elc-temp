// Logo ELC: MỘT nơi duy nhất. Dùng file SVG gốc, đặt thẳng không tấm nền (chủ dự án chốt 2026-12-07). Từ 2026-12-13 (chủ dự án chốt) mark hiển thị MỘT MÀU ĐEN như logo Rex: sáng = đen, tối = trắng (file SVG vẫn nguyên màu).
// Chủ dự án có thể làm lại logo: chỉ thay file public/logo/elc-mark.svg (và bản kèm chữ nếu có), không sửa chỗ khác.
// Hiện chưa có bản kèm chữ nên chữ "ELC" (như "Rex" ở header Rex: Rex ghi 300 nhưng chỉ nạp Regular 400 và Medium 500, nên thực tế vẽ 400) là text thật (SEO/trợ năng), không nằm trong ảnh.
import Image from "next/image"
import NextLink from "next/link"

/** `twoTone`: chữ hai tông như tiêu đề Rex ("Điện máy" xám, "ELC" đậm), cỡ vừa; dùng ở chân trang. */
export function Logo({ withText = true, twoTone = false }: { withText?: boolean; twoTone?: boolean }) {
  return (
    <NextLink href="/" className="inline-flex min-h-10 min-w-0 items-center gap-2.5" aria-label="Điện máy ELC, về trang chủ">
      <Image src="/logo/elc-mark.svg" alt="" width={32} height={32} unoptimized priority className="size-8 shrink-0 brightness-0 dark:invert" />
      {withText && twoTone ? (
        <span className="truncate text-lg tracking-tight"><span className="text-muted-foreground">Điện máy</span> <span className="font-semibold">ELC</span></span>
      ) : withText ? <span className="truncate text-xl font-normal md:text-2xl">ELC</span> : null}
    </NextLink>
  )
}
