// Hàng danh sách (tên + nhãn phụ + hành động), nhóm lựa chọn, danh sách bước, bảng báo giá.
import { cn } from "cn"
import NextLink from "next/link"
import type { ReactNode } from "react"
import { Label } from "@/components/patterns/typography"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

// role="list": Tailwind đưa list-style về none, và Safari/VoiceOver bỏ ngữ nghĩa danh sách nếu không có role này.
export function RowList({ children, label }: { children: ReactNode; label?: string }) {
  return <ul role="list" aria-label={label}>{children}</ul>
}

/** Hàng: dọc trên điện thoại (tiêu đề rồi phụ chú, khỏi tranh chỗ), ngang từ sm. */
const ROW = "flex min-w-0 flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"

export function Row({ title, meta, href, trailing }: { title: ReactNode; meta?: ReactNode; href?: string; trailing?: ReactNode }) {
  const inner = (<><span className="text-l break-words">{title}</span>{meta ? <Label as="span" className="break-words">{meta}</Label> : null}{trailing}</>)
  return (
    <li>
      {href ? <NextLink href={href} className={cn(ROW, "hover:text-muted-foreground")}>{inner}</NextLink> : <div className={ROW}>{inner}</div>}
      <Separator />
    </li>
  )
}

/** Nhóm lựa chọn (radio): BẮT BUỘC có legend (rules/html-semantic.md), nếu không người dùng đọc màn hình chỉ nghe tên từng lựa chọn mà không biết câu hỏi. */
export function ChoiceGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <ul role="list">{children}</ul>
    </fieldset>
  )
}

export function ChoiceRow({ name, value, title, meta, defaultChecked }: { name: string; value: string; title: ReactNode; meta?: ReactNode; defaultChecked?: boolean }) {
  return (
    <li>
      <label className="flex min-w-0 cursor-pointer flex-col gap-1 py-4 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="text-l break-words peer-checked:after:ml-2 peer-checked:after:inline-block peer-checked:after:size-2 peer-checked:after:rounded-full peer-checked:after:bg-foreground peer-checked:after:align-middle">{title}</span>
        {meta ? <Label as="span" className="break-words">{meta}</Label> : null}
      </label>
      <Separator />
    </li>
  )
}

/** Danh sách bước có thứ tự. Số bước tùy ý (cột tự chia đều); `as` chọn cấp tiêu đề để không nhảy cấp (h2 → h3, hoặc h3 → h4 tùy chỗ đặt). */
export function StepList({ steps, as: Heading = "h3" }: { steps: string[]; as?: "h2" | "h3" | "h4" }) {
  return (
    <ol role="list" className="grid gap-6 md:auto-cols-fr md:grid-flow-col">
      {steps.map((s, n) => (
        <li key={`${n}-${s}`} className="min-w-0 border-t pt-4">
          <Label as="span" className="block">{String(n + 1).padStart(2, "0")}</Label>
          <Heading className="break-words">{s}</Heading>
        </li>
      ))}
    </ol>
  )
}

/** Bảng báo giá tách phần. `amount` do nơi gọi cấp (đã có đơn vị đầy đủ, vd "12.000.000đ"); chưa có thì hiện "Sau khảo sát", KHÔNG bịa số. */
export function QuoteTable({ caption, rows }: { caption: ReactNode; rows: { name: string; detail: string; amount?: string }[] }) {
  return (
    <Table>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader><TableRow className="sr-only"><TableHead scope="col">Hạng mục</TableHead><TableHead scope="col">Thành tiền</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={`${i}-${r.name}`}>
            <TableHead scope="row" className="h-auto min-w-0 py-4 font-normal whitespace-normal"><span className="block text-foreground">{r.name}</span><Label as="span" className="block">{r.detail}</Label></TableHead>
            <TableCell className="text-right"><Label as="span">{r.amount ?? "Sau khảo sát"}</Label></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
