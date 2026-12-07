// Trạng thái dữ liệu: đang tải, rỗng, lỗi; thông báo dưới ô nhập; chấm trạng thái. Giọng văn theo rules/voice.md.
import { CircleAlert, CircleCheck, Info, Loader, SearchX, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "cn"

/** Khung xương PHẢI có kích thước gần bằng nội dung thật (không thì trang nhảy khi dữ liệu về, lỗi CLS). */
export function LoadingBlock({ label = "Đang tải", lines = 3, className }: { label?: string; lines?: number; className?: string }) {
  const w = ["w-full", "w-4/5", "w-3/5"]
  return (
    <div role="status" aria-live="polite" className={cn("grid gap-3", className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, n) => (<Skeleton key={n} className={cn("h-5", w[n % w.length])} />))}
    </div>
  )
}

/** Nút gửi: đang xử lý thì bị vô hiệu (không gửi hai lần) và có chỉ báo. Vùng thông báo `status` đặt NGOÀI nút: con của <button> bị coi là
 *  presentational nên máy đọc màn hình không đọc vùng live nằm trong nút. */
export function SubmitButton({ pending, pendingLabel, children }: { pending: boolean; pendingLabel: string; children: ReactNode }) {
  return (
    <>
      {/* Vùng trạng thái đặt TRƯỚC nút: sr-only là absolute, vị trí tĩnh nằm sau nút sẽ rơi ra ngoài khung khi nút rộng (chữ phóng 200%) và gây cuộn ngang. */}
      <span role="status" className="sr-only">{pending ? pendingLabel : ""}</span>
      <Button type="submit" disabled={pending}>{pending ? <Loader aria-hidden className="size-4 animate-spin" /> : null}{pending ? pendingLabel : children}</Button>
    </>
  )
}

function StateShell({ title, hint, action, alert, icon }: { title: ReactNode; hint?: ReactNode; action?: ReactNode; alert?: boolean; icon?: ReactNode }) {
  return (
    <div role={alert ? "alert" : undefined} className="flex flex-col items-start gap-2 py-8">
      {icon}
      <p className="text-l">{alert ? <CircleAlert aria-hidden className="mr-2 inline size-5 align-text-bottom text-destructive" /> : null}{title}</p>
      {hint ? <p className="max-w-prose text-muted-foreground">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}

export function EmptyState(props: { title: ReactNode; hint?: ReactNode; action?: ReactNode }) { return <StateShell {...props} /> }
export function ErrorState(props: { title: ReactNode; hint?: ReactNode; action?: ReactNode }) { return <StateShell {...props} alert /> }

/** Thông báo gắn với một ô nhập. Nối bằng aria-describedby={id}; aria-invalid khi lỗi. `ok` = đã hợp lệ/thành công (kèm chữ, không chỉ màu). */
export function FieldMessage({ id, kind = "help", children }: { id: string; kind?: "help" | "error" | "ok"; children: ReactNode }) {
  return <p id={id} role={kind === "error" ? "alert" : undefined} className={cn("mt-2 text-sm", kind === "error" ? "text-destructive" : "text-muted-foreground")}>{kind === "ok" ? <CircleCheck aria-hidden className="mr-1.5 inline size-4 align-text-bottom text-(--status-ok)" /> : null}{children}</p>
}

/** Không có kết quả tìm/lọc (khác với "rỗng": ở đây người dùng đã yêu cầu và không có gì khớp). Luôn kèm lối thoát (xóa bộ lọc). */
export function NoResults({ title = "Không có kết quả khớp.", hint, action }: { title?: ReactNode; hint?: ReactNode; action?: ReactNode }) {
  return <StateShell title={title} hint={hint} action={action} icon={<SearchX aria-hidden className="size-6 text-muted-foreground" />} />
}

const banner = {
  info: { icon: Info, wash: "bg-(--status-info-wash)", live: "status" },
  ok: { icon: CircleCheck, wash: "bg-(--status-ok-wash)", live: "status" },
  warn: { icon: TriangleAlert, wash: "bg-(--status-warn-wash)", live: "status" },
  bad: { icon: CircleAlert, wash: "bg-(--status-bad-wash)", live: "alert" },
} as const
/** Thông báo cấp trang/khối (thông tin, thành công, cảnh báo, lỗi). Nền nhạt + biểu tượng + chữ: màu không là kênh duy nhất.
 *  Lỗi dùng role="alert" (đọc ngay); còn lại role="status" (đọc lịch sự). Dữ liệu cũ, mất mạng, hết phiên đều dùng khối này. */
export function Banner({ tone: t = "info", title, children, action }: { tone?: keyof typeof banner; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const { icon: Icon, wash, live } = banner[t]
  return (
    <div role={live} className={cn("flex items-start gap-3 rounded-lg p-4", wash)}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <p className={cn("text-sm", title && "mt-1 text-muted-foreground")}>{children}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

const tone = { new: "bg-(--status-new)", info: "bg-(--status-info)", ok: "bg-(--status-ok)", warn: "bg-(--status-warn)", bad: "bg-(--status-bad)", neutral: "bg-muted-foreground" } as const
/** Trạng thái = chấm màu + chữ. Màu không là kênh duy nhất truyền thông tin. */
export function StatusDot({ tone: t = "neutral", children }: { tone?: keyof typeof tone; children: ReactNode }) {
  return <span className="inline-flex items-center gap-2 text-sm"><span aria-hidden className={cn("size-2 rounded-full", tone[t])} />{children}</span>
}
