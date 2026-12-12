"use client"

// Chia sẻ trang: danh sách dọc, logo thương hiệu như ô liên hệ trang chủ (elc-temp#115). Zalo không có đường chia sẻ từ web
// nếu không gắn SDK: trên điện thoại mở bảng chia sẻ của máy, máy tính thì chép liên kết rồi mở Zalo để dán.
import { ArrowUpRight, Link2 } from "lucide-react"
import Image from "next/image"
import type { ReactNode } from "react"
import { toast } from "sonner"

const row = "flex min-h-12 w-full items-center gap-3 text-left text-sm transition-colors hover:text-muted-foreground"

export function ShareList({ url, title }: { url: string; title: string }) {
  const copy = async (message: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast.success(message)
    } catch {
      toast.error("Không sao chép được, hãy chép liên kết trên thanh địa chỉ.")
    }
  }
  const zalo = async () => {
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => {})
      return
    }
    window.open("https://chat.zalo.me/", "_blank", "noopener,noreferrer")
    await copy("Đã chép liên kết, dán vào cuộc trò chuyện Zalo.")
  }
  const logo = (name: string) => <Image src={`/images/home/brand/${name}.png`} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 rounded-md" />
  const label = (icon: ReactNode, text: string) => (
    <>
      {icon}
      <span>{text}</span>
      <ArrowUpRight aria-hidden className="ml-auto size-4 shrink-0 text-muted-foreground" />
    </>
  )
  const u = encodeURIComponent(url)
  return (
    <ul className="divide-y border-t">
      <li><button type="button" className={row} onClick={zalo}>{label(logo("zalo"), "Zalo")}</button></li>
      <li><a className={row} target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}>{label(logo("facebook"), "Facebook")}</a></li>
      <li><button type="button" className={row} onClick={() => { window.open("https://www.messenger.com/", "_blank", "noopener,noreferrer"); void copy("Đã chép liên kết, dán vào Messenger.") }}>{label(logo("messenger"), "Messenger")}</button></li>
      <li><button type="button" className={row} onClick={() => copy("Đã sao chép liên kết.")}>{label(<span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md bg-muted"><Link2 className="size-3.5" /></span>, "Sao chép liên kết")}</button></li>
    </ul>
  )
}
