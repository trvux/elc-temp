// Trang trạng thái toàn trang: 404, 500, 403, hết phiên, mất mạng. Mỗi trang một <h1>, một lối đi tiếp. Giọng văn theo rules/voice.md.
import type { ReactNode } from "react"
import { Link } from "@/components/patterns/link"
import { PageMain } from "@/components/patterns/page"
import { Pane } from "@/components/patterns/pane"
import { Label, TwoTone } from "@/components/patterns/typography"

const copy = {
  "404": { label: "Lỗi 404", lead: "Không tìm thấy trang.", rest: "Đường dẫn có thể đã đổi hoặc nhập thiếu." },
  "500": { label: "Lỗi hệ thống", lead: "Có lỗi ở phía chúng tôi.", rest: "Bạn thử lại sau ít phút." },
  "403": { label: "Không có quyền", lead: "Bạn chưa có quyền xem trang này.", rest: "Đăng nhập bằng tài khoản phù hợp hoặc liên hệ quản trị." },
  session: { label: "Hết phiên", lead: "Phiên đăng nhập đã hết.", rest: "Đăng nhập lại để tiếp tục, thay đổi chưa lưu có thể cần nhập lại." },
  "503": { label: "Bảo trì", lead: "Hệ thống đang bảo trì.", rest: "Chúng tôi sẽ quay lại sớm. Bạn có thể nhắn Zalo nếu cần gấp." },
  "429": { label: "Quá nhanh", lead: "Bạn gửi quá nhanh.", rest: "Đợi một phút rồi thử lại." },
  expired: { label: "Liên kết hết hạn", lead: "Liên kết này đã hết hạn.", rest: "Yêu cầu một liên kết mới hoặc quay về trang chủ." },
  offline: { label: "Mất kết nối", lead: "Không có kết nối mạng.", rest: "Kiểm tra mạng rồi thử lại, trang sẽ tự cập nhật khi có mạng." },
} as const
export type StatusKind = keyof typeof copy

export function StatusPage({ kind, action, href = "/", homeLabel = "Về trang chủ" }: { kind: StatusKind; action?: ReactNode; href?: string; homeLabel?: string }) {
  const c = copy[kind]
  return (
    <PageMain>
      <Pane aria-labelledby={`sp-${kind}`}>
        <Label>{c.label}</Label>
        <TwoTone as="h1" id={`sp-${kind}`} size="d" className="mt-4" lead={c.lead} rest={c.rest} />
        <div className="mt-8 flex flex-wrap items-center gap-4">{action}<Link href={href} className="inline-flex min-h-10 items-center">{homeLabel}</Link></div>
      </Pane>
    </PageMain>
  )
}
