"use client"
// Bảng thông số có nhóm. Trên điện thoại mỗi nhóm là một mục gập (<details>, mặc định chỉ mở nhóm đầu) để trang không dài vô tận;
// từ md trở lên mở hết. Chữ luôn nằm trong HTML nên Google và AI vẫn đọc đủ. Cột nhãn : giá trị = 2 : 3, cả hai xuống dòng được,
// mã dài tự ngắt; hàng cao theo nội dung (quy tắc từ ca khó 320px, xem design-system/ia/briefs/chi-tiet-san-pham.md).
import { ChevronDown } from "lucide-react"
import { useEffect, useRef } from "react"

export type SpecRow = { label: string; value: string }
export type SpecGroup = { title?: string; rows: SpecRow[] }

function Rows({ title, rows }: { title: string; rows: SpecRow[] }) {
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{title}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-border">
            <th scope="row" className="w-2/5 py-3 pr-4 text-left align-top text-sm font-normal break-words text-muted-foreground">{r.label}</th>
            <td className="py-3 text-right align-top font-mono text-sm break-words wrap-anywhere">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function SpecTable({ groups, caption }: { groups: SpecGroup[]; caption: string }) {
  const refs = useRef<(HTMLDetailsElement | null)[]>([])
  useEffect(() => {
    const mq = matchMedia("(min-width: 56rem)")
    const apply = () => refs.current.forEach((d, i) => { if (d) d.open = mq.matches || i === 0 })
    apply(); mq.addEventListener("change", apply); return () => mq.removeEventListener("change", apply)
  }, [])
  if (!groups.length) return null
  let k = -1
  return (
    <div className="grid min-w-0 gap-2">
      {groups.map((g, gi) => {
        if (!g.title) return <Rows key={gi} title={caption} rows={g.rows} />
        const idx = ++k
        return (
          <details key={g.title} ref={(el) => { refs.current[idx] = el }} open={idx === 0} className="group min-w-0 rounded-md bg-secondary/50 px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 [&::-webkit-details-marker]:hidden">
              <span className="font-mono text-xs uppercase text-muted-foreground">{g.title}<span className="ml-2 tabular-nums">({g.rows.length})</span></span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <Rows title={`${caption}: ${g.title}`} rows={g.rows} />
          </details>
        )
      })}
    </div>
  )
}
