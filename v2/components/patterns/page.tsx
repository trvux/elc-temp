// Khung <main> của mọi trang: một nơi duy nhất (id cho skip link, lề, khe giữa các khối).
import type { ReactNode } from "react"

export function PageMain({ children }: { children: ReactNode }) {
  return <main id="main" className="grid min-w-0 gap-2 p-2">{children}</main>
}
