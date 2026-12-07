// Ảnh: BẮT BUỘC alt, width, height (không thì nhảy bố cục) và khung tỉ lệ cố định. Không dùng <img> trần trong trang.
import Image from "next/image"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const frame = cva("relative block w-full overflow-hidden rounded-md bg-muted", { variants: { aspect: { photo: "aspect-4/3", wide: "aspect-video", square: "aspect-square" } }, defaultVariants: { aspect: "photo" } })

export function Media({ src, alt, width, height, aspect, priority, className }: { src: string; alt: string; width: number; height: number; priority?: boolean; className?: string } & VariantProps<typeof frame>) {
  return (
    <span className={cn(frame({ aspect }), className)}>
      <Image src={src} alt={alt} width={width} height={height} priority={priority} unoptimized={src.startsWith("data:") || /\.svg(\?|$)/.test(src)} className="size-full object-cover" sizes="(min-width: 56rem) 33vw, 100vw" />
    </span>
  )
}
