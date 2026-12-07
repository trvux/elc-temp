"use client"
// Tìm kiếm trên điện thoại: nút kính lúp luôn thấy trên thanh header, bấm mở tấm từ trên xuống có ô nhập (tự focus). Máy tính dùng ô tìm trực tiếp (HeaderSearch).
// BẢN XEM THỬ: chưa nối tìm kiếm phía máy chủ.
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

export function MobileSearch() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" size="icon-sm" aria-label="Tìm kiếm" className="md:hidden" />}><Search aria-hidden /></SheetTrigger>
      <SheetContent side="top" showCloseButton>
        <SheetHeader>
          <SheetTitle>Tìm kiếm</SheetTitle>
          <SheetDescription>Gõ mã model (ví dụ FCNQ18MV1) hoặc tên sản phẩm.</SheetDescription>
        </SheetHeader>
        <form role="search" action="#" className="px-4 pb-4">
          <label htmlFor="mobile-search" className="sr-only">Tìm theo mã model hoặc tên</label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
            <input id="mobile-search" name="q" type="search" autoFocus autoComplete="off" placeholder="Tìm mã model" className="h-12 w-full rounded-full bg-secondary pr-4 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
