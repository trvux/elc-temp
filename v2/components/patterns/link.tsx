// Liên kết nội tuyến trong câu chữ. Chữ giữ màu ink; gạch chân đổi từ xám sang ink khi hover (globals.css, .link).
import NextLink from "next/link"
import type { ComponentProps } from "react"
import { cn } from "cn"

export function Link({ className, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink className={cn("link", className)} {...props} />
}
