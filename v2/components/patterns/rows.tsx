// Hàng danh sách (tên + nhãn phụ + hành động), danh sách bước, bảng báo giá, hình có chú thích.
import type { ReactNode } from "react"
import { Label } from "@/components/patterns/typography"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function RowList({ children, label }: { children: ReactNode; label?: string }) {
  return <ul aria-label={label}>{children}</ul>
}

export function Row({ title, meta, href, trailing }: { title: ReactNode; meta?: ReactNode; href?: string; trailing?: ReactNode }) {
  const inner = (<><span className="text-l break-words">{title}</span>{meta ? <Label as="span" className="shrink-0">{meta}</Label> : null}{trailing}</>)
  return (
    <li>
      {href ? <a href={href} className="flex items-baseline justify-between gap-4 py-4 hover:text-muted-foreground">{inner}</a> : <div className="flex items-baseline justify-between gap-4 py-4">{inner}</div>}
      <Separator />
    </li>
  )
}

export function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="grid gap-6 md:grid-cols-5">
      {steps.map((s, n) => (<li key={s} className="min-w-0 border-t pt-4"><Label>0{n + 1}</Label><h3 className="break-words">{s}</h3></li>))}
    </ol>
  )
}

export function QuoteTable({ caption, rows }: { caption: ReactNode; rows: [string, string][] }) {
  return (
    <Table>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader className="sr-only"><TableRow><TableHead scope="col">Hạng mục</TableHead><TableHead scope="col">Thành tiền</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.map(([t, d]) => (
          <TableRow key={t}>
            <TableHead scope="row" className="h-auto min-w-0 py-4 font-normal whitespace-normal"><span className="block text-foreground">{t}</span><Label as="span" className="block">{d}</Label></TableHead>
            <TableCell className="text-right"><Label as="span">— tr</Label></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function ChoiceRow({ name, value, title, meta, defaultChecked }: { name: string; value: string; title: ReactNode; meta?: ReactNode; defaultChecked?: boolean }) {
  return (
    <li>
      <label className="flex cursor-pointer items-baseline justify-between gap-4 py-4 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
        <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="peer sr-only" />
        <span className="text-l break-words peer-checked:after:ml-2 peer-checked:after:inline-block peer-checked:after:size-2 peer-checked:after:rounded-full peer-checked:after:bg-foreground peer-checked:after:align-middle">{title}</span>
        {meta ? <Label as="span" className="shrink-0">{meta}</Label> : null}
      </label>
      <Separator />
    </li>
  )
}
