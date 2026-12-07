"use client"
// Ảnh: BẮT BUỘC alt, width, height (không thì nhảy bố cục) và khung tỉ lệ cố định. Không dùng <img> trần trong trang.
// Ảnh không tải được (404, mất mạng, bị chặn) thì khung GIỮ NGUYÊN kích thước và hiện chữ thay thế: không có biểu tượng ảnh vỡ, không nhảy bố cục.
import { ImageOff } from "lucide-react"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const frame = cva("relative block w-full overflow-hidden rounded-md bg-muted", { variants: { aspect: { photo: "aspect-4/3", wide: "aspect-video", square: "aspect-square" } }, defaultVariants: { aspect: "photo" } })

export function Media({ src, alt, width, height, aspect, priority, className }: { src: string; alt: string; width: number; height: number; priority?: boolean; className?: string } & VariantProps<typeof frame>) {
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLImageElement>(null)
  // Ảnh có thể hỏng TRƯỚC khi React gắn sự kiện (tải xong trước lúc hydrate): kiểm lại khi gắn.
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setFailed(true) }, [])
  return (
    <span className={cn(frame({ aspect }), className)}>
      {failed ? (
        <span role="img" aria-label={alt} className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted-foreground">
          <ImageOff aria-hidden className="size-6" />
          <span aria-hidden>Không tải được ảnh</span>
        </span>
      ) : (
        <Image ref={ref} src={src} alt={alt} width={width} height={height} priority={priority} onError={() => setFailed(true)} unoptimized={src.startsWith("data:") || /\.svg(\?|$)/.test(src)} className="size-full object-cover" sizes="(min-width: 56rem) 33vw, 100vw" />
      )}
    </span>
  )
}

/** Ảnh kèm chú thích: MỘT hình dáng cho mọi chỗ ảnh có chữ chú thích (tránh trang tự ghép figure/figcaption). */
export function MediaFigure({ caption, ...media }: { caption: string } & Parameters<typeof Media>[0]) {
  return (
    <figure>
      <Media {...media} />
      <figcaption className="mt-2 text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  )
}
