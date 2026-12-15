"use client"

// Nút Zalo của dịch vụ (giao diện mới): bản Rex của ServiceZaloButton cũ, giữ nguyên hành vi và sự kiện GA4.
// Zalo không mở được kèm nội dung, nên một cú bấm: chép nội dung, mở Zalo ở tab mới, nhắc dán.
import { toast } from "sonner"

import { trackContactClick } from "@/modules/inquiry"
import type { CtaPlacement, TrackingContext } from "@/modules/inquiry/domain"
import { SERVICE_LINES, type ServiceLine } from "@/modules/service/domain/line"
import { buttonVariants, type Button } from "@/shared/components/rex/ui/button"
import { buildZaloServiceMessage, isMobileDevice } from "@/shared/lib/zalo-message"
import { useContacts } from "@/shared/providers/contact-provider"

interface Props {
  id: string
  title: string
  slug: string
  line: ServiceLine
  briefPrompts: string[]
  placement: CtaPlacement
  answers?: Record<string, string>
  product?: { name: string; slug: string }
  label?: string
  variant?: React.ComponentProps<typeof Button>["variant"]
  size?: React.ComponentProps<typeof Button>["size"]
  className?: string
}

export function ServiceZaloButton({ id, title, slug, line, briefPrompts, placement, answers, product, label, variant = "default", size, className }: Props) {
  const contacts = useContacts()
  const zalo = contacts.find((c) => c.type === "zalo" && c.isActive) || contacts.find((c) => c.type === "zalo")
  const href = zalo?.href ?? "https://zalo.me/0789978898"
  const info = SERVICE_LINES[line]
  const context: TrackingContext = { serviceSlug: slug, serviceLine: line, ctaPlacement: placement }
  const message = buildZaloServiceMessage({ serviceName: title, serviceSlug: slug, opener: info.messageOpener, briefPrompts, answers, product })

  // Không preventDefault: liên kết phải mở từ chính cú bấm.
  const onClick = () => {
    navigator.clipboard.writeText(message).catch(() => {})
    toast.success("Đã sao chép nội dung", {
      description: isMobileDevice() ? "Dán vào Zalo để gửi cho tư vấn viên." : "Dán (Ctrl+V) vào cuộc trò chuyện Zalo rồi gửi.",
      duration: 5000,
    })
    trackContactClick({ channel: "zalo", leadType: "service", entityId: id, entityName: title, context })
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={buttonVariants({ variant, size, className })}>
      {label ?? info.ctaLabel}
    </a>
  )
}
