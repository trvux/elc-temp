"use client"
// Tóm tắt lỗi đầu form (WCAG 3.3.1, GOV.UK): khi gửi mà có nhiều ô sai, hiện danh sách lỗi ở ĐẦU form và chuyển focus vào đó;
// mỗi mục là liên kết nhảy tới đúng ô sai. `id` của mục phải là id của ô nhập (audit-env kiểm liên kết trỏ tới phần tử có thật).
import { CircleAlert } from "lucide-react"
import { useEffect, useRef } from "react"

export type FormError = { id: string; message: string }

export function ErrorSummary({ errors, title = "Có lỗi cần sửa trước khi gửi:", focusOnShow = true, focusKey }: { errors: FormError[]; title?: string; focusOnShow?: boolean; focusKey?: number | string }) {
  const ref = useRef<HTMLDivElement>(null)
  // Phụ thuộc vào KHOÁ nội dung (danh sách id lỗi), không phải tham chiếu mảng: form cha tạo mảng mới mỗi lần render sẽ kéo focus về đây khi người dùng đang gõ.
  // Gửi lại mà lỗi y hệt: truyền `focusKey` (vd số lần bấm gửi) để focus về tóm tắt lần nữa.
  const key = errors.map((e) => e.id).join(",")
  useEffect(() => { if (focusOnShow && key) ref.current?.focus() }, [key, focusOnShow, focusKey])
  if (!errors.length) return null
  return (
    <div ref={ref} tabIndex={-1} role="alert" data-error-summary className="rounded-lg bg-(--status-bad-wash) p-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2">
      <p className="flex items-center gap-2 font-medium"><CircleAlert aria-hidden className="size-5 shrink-0" />{title}</p>
      <ul className="mt-2 grid gap-1 pl-7 text-sm">
        {errors.map((e) => (<li key={e.id}><a href={`#${e.id}`} className="inline-flex min-h-6 items-center underline underline-offset-3">{e.message}</a></li>))}
      </ul>
    </div>
  )
}
