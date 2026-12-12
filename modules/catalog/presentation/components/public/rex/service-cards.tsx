"use client"

import { ArrowRight } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

import { trackContactClick } from "@/modules/inquiry"
import { SERVICE_LINES } from "@/modules/service/domain/line"
import type { Service } from "@/modules/service/domain/types"
import { buttonVariants } from "@/shared/components/rex/ui/button"
import { useContacts } from "@/shared/providers/contact-provider"
import { buildZaloServiceMessage } from "@/shared/lib/zalo-message"
import { cn } from "@/shared/lib/utils"

export function ServiceCards({ services, product }: { services: Service[]; product: { name: string; slug: string } }) {
  const contacts = useContacts()
  const zalo = contacts.find((c) => c.type === "zalo" && c.isActive) ?? contacts.find((c) => c.type === "zalo")
  return (
    <ul className={cn("grid gap-6", services.length === 2 && "md:grid-cols-2", services.length >= 3 && "md:grid-cols-3")}>
      {services.map((s) => (
        <li key={s.id} className="flex min-w-0 flex-col items-start gap-2 py-2">
          <h3 className="text-sm"><Link href={`/dich-vu/${s.slug}`} className="hover:underline">{s.title}</Link></h3>
          {s.description && <p className="line-clamp-3 text-sm text-muted-foreground">{s.description}</p>}
          <a href={zalo?.href ?? "https://zalo.me/0789978898"} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "link" }), "mt-auto px-0")}
            onClick={() => {
              navigator.clipboard.writeText(buildZaloServiceMessage({ serviceName: s.title, serviceSlug: s.slug, opener: SERVICE_LINES[s.line].messageOpener, briefPrompts: s.briefPrompts, product })).catch(() => {})
              toast.success("Đã sao chép nội dung", { description: "Dán vào Zalo để gửi cho tư vấn viên." })
              trackContactClick({ channel: "zalo", leadType: "service", entityId: s.id, entityName: s.title, context: { serviceSlug: s.slug, serviceLine: s.line, ctaPlacement: "product-block" } })
            }}>
            {SERVICE_LINES[s.line].ctaLabel}
            <ArrowRight aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  )
}
