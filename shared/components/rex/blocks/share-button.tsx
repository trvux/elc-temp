"use client"

// Nút chia sẻ (giao diện mới): bản Rex của ShareButton cũ. Điện thoại mở bảng chia sẻ của máy (navigator.share); không có thì mở danh sách ShareList.
import { Share2 } from "lucide-react"
import { useState } from "react"

import { ShareList } from "@/shared/components/rex/patterns/share-list"
import { Button } from "@/shared/components/rex/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/rex/ui/popover"

export function ShareButton({ url, title, className }: { url: string; title: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const onClick = async (e: React.MouseEvent) => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      e.preventDefault()
      await navigator.share({ title, url }).catch(() => {})
      return
    }
  }
  return (
    <Popover open={open} onOpenChange={(o, ev) => { if (typeof navigator !== "undefined" && typeof navigator.share === "function") return; setOpen(o); void ev }}>
      <PopoverTrigger render={<Button type="button" variant="outline" size="icon" aria-label="Chia sẻ" className={className} onClick={onClick} />}>
        <Share2 aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3">
        <ShareList url={url} title={title} />
      </PopoverContent>
    </Popover>
  )
}
