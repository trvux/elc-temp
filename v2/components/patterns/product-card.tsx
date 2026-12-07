// Thẻ sản phẩm gọn (sản phẩm tương tự, danh sách): ảnh khung cố định, tên, mã model (Geist Mono), giá hoặc "Liên hệ báo giá".
import { Media } from "@/components/patterns/media"
import { Link } from "@/components/patterns/link"
import { formatVnd } from "@/lib/format"

export function ProductCard({ href, name, model, price, image }: { href: string; name: string; model?: string; price?: number | null; image: { src: string; alt: string } }) {
  return (
    <article className="grid min-w-0 content-start gap-2 rounded-lg bg-card p-3">
      <Media src={image.src} alt={image.alt} width={400} height={300} aspect="photo" />
      <h3 className="text-sm break-words line-clamp-3"><Link href={href} className="block py-1 no-underline hover:underline">{name}</Link></h3>
      {model ? <p className="font-mono text-xs break-words wrap-anywhere text-muted-foreground">{model}</p> : null}
      <p className="text-sm">{price && price > 0 ? <span className="font-mono tabular-nums">{formatVnd(price)}</span> : "Liên hệ báo giá"}</p>
    </article>
  )
}
