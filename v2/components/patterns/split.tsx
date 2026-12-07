// Lưới chia cột cho nội dung trong một khối (2 hoặc 3 cột từ md trở lên, một cột trên điện thoại). Trang không tự viết lưới.
import type { ReactNode } from "react"

const cols = { 2: "md:grid-cols-2", 3: "md:grid-cols-3" } as const

export function Split({ cols: n = 2, children }: { cols?: 2 | 3; children: ReactNode }) {
  return <div className={`mt-8 grid min-w-0 gap-12 ${cols[n]}`}>{children}</div>
}
