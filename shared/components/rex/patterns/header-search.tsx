// Ô tìm theo mã model ở header (khách hay tìm bằng mã như FCNQ18MV1). Gửi tới danh sách sản phẩm (/san-pham?search=), nơi đã lọc theo tên và mã.
import { Search } from "lucide-react"

export function HeaderSearch() {
  return (
    <form role="search" action="/san-pham" className="hidden items-center lg:flex">
      <label htmlFor="header-search" className="sr-only">Tìm theo mã model hoặc tên</label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input id="header-search" name="search" type="search" autoComplete="off" placeholder="Tìm mã model" className="h-8 w-44 rounded-full bg-secondary pr-4 pl-8 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring lg:text-sm" />
      </div>
    </form>
  )
}
