// Người đứng sau trang dịch vụ (giao diện mới): bản Rex của ServiceDirectorCard, giữ JSON-LD. Một người và một công ty, không nói gì thêm.
import { DIRECTOR, getDirectorSchema } from "@/modules/service/domain/director"
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/rex/ui/avatar"
import { toJsonLdHtml } from "@/shared/lib/seo-schema"

export function ServiceDirectorCard() {
  return (
    <aside aria-label="Người đại diện Điện máy ELC" className="flex items-center gap-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...getDirectorSchema() }) }} />
      <Avatar className="size-20">
        <AvatarImage src={DIRECTOR.photo} alt={`${DIRECTOR.name}, ${DIRECTOR.title}`} />
        <AvatarFallback>{DIRECTOR.initials}</AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">{DIRECTOR.name}</p>
        <p className="text-sm text-muted-foreground">{DIRECTOR.title}</p>
        <p className="text-xs text-muted-foreground">{DIRECTOR.note}</p>
      </div>
    </aside>
  )
}
