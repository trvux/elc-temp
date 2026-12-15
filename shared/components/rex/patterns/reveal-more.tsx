"use client"

// Khối dài gập lại, bấm mới mở hết. Nội dung LUÔN nằm trong HTML (chỉ cắt chiều cao bằng CSS) nên Google đọc được (elc-temp#115).
import { ChevronDown } from "lucide-react"
import { useId, useState, type ReactNode } from "react"

import { Button } from "@/shared/components/rex/ui/button"
import { cn } from "@/shared/lib/utils"

export function RevealMore({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col items-start gap-4">
      <div id={id} className={cn("relative w-full min-w-0", !open && "max-h-80 overflow-hidden")}>
        {children}
        {!open && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-card to-transparent" />}
      </div>
      <Button type="button" variant="link" className="px-0 has-data-[icon=inline-end]:pr-0" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? "Thu gọn" : "Xem thêm"}
        <ChevronDown aria-hidden data-icon="inline-end" className={cn("transition-transform duration-base motion-reduce:transition-none", open && "rotate-180")} />
      </Button>
    </div>
  )
}
