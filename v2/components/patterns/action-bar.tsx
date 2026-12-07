// Thanh hành động dính ở đáy điện thoại: luôn có một hành động liên hệ trong màn đầu, dù tên sản phẩm dài mấy dòng (AC1).
// Kèm khoảng đệm cuối trang để thanh không che nội dung. Ẩn từ md trở lên (khối hành động đã nằm cạnh thông tin).
import NextLink from "next/link"
import { buttonVariants } from "@/components/ui/button"

export function ActionBar({ quoteHref, zaloHref, quoteLabel = "Gửi bản vẽ" }: { quoteHref: string; zaloHref: string; quoteLabel?: string }) {
  return (
    <>
      <div className="h-20 md:hidden" aria-hidden />
      <div data-action-bar className="safe-bottom fixed inset-x-0 bottom-0 z-header flex gap-2 bg-background px-4 pt-2 border-t border-border md:hidden">
        <a href={zaloHref} className={buttonVariants({ variant: "secondary" })}>Zalo</a>
        <NextLink href={quoteHref} prefetch={false} className={`${buttonVariants()} flex-1`}>{quoteLabel}</NextLink>
      </div>
    </>
  )
}
