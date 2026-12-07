// Cột nội dung xếp dọc, khe 16px, không giãn đều theo cột bên cạnh, không tràn khung cha (min-w-0). Dùng trong Split.
import type { ReactNode } from "react"

export function Stack({ children, id }: { children: ReactNode; id?: string }) {
  return <div id={id} className="grid min-w-0 content-start gap-4">{children}</div>
}
